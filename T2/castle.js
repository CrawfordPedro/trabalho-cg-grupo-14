import * as THREE from 'three';
import { CSG } from './vendor/CSGMesh.js';
import { createGroundPlaneXZ } from './util.js';
import { createTorches } from './torches.js';
import { playDoorCloseSound, playDoorOpenSound, playLevelUpSound } from './soundEffects.js';
import { applyWorldTextureCoordinates, createTerrainMaterials } from './environment.js';

export const CASTLE_GROUND_HEIGHT = 10;

export function createCastle(scene) {
    const walls = [];
    const ramps = [];
    const externalGroundedStructures = [];

    function extendDownToGround(mesh) {
        mesh.geometry = mesh.geometry.clone();
        mesh.geometry.computeBoundingBox();

        const geometryHeight = mesh.geometry.boundingBox.max.y - mesh.geometry.boundingBox.min.y;
        mesh.geometry.scale(1, (geometryHeight + CASTLE_GROUND_HEIGHT + 0.1) / geometryHeight, 1);
        mesh.geometry.translate(0, -(CASTLE_GROUND_HEIGHT + 0.1) / 2, 0);
    }

    // create the ground plane
    const plane = createGroundPlaneXZ(400, 600);
    scene.add(plane);

    const castleRoot = new THREE.Group();
    scene.add(castleRoot);

    //castle materials
    var castleMaterial = new THREE.MeshLambertMaterial({ color: "gray" });
    var castleMaterial2 = new THREE.MeshLambertMaterial({ color: "rgb(177, 174, 174)" });
    const { grassMaterial: externalGrassMaterial, pathMaterial: externalPathMaterial } = createTerrainMaterials();
    const slitLowerHeight = 10;
    const towerRadius = 25;
    const towerInteriorRadius = 20;
    const wallTop = 60;

    function createArchedSlit(centerX, centerZ, rotationY, wallDepth, springY = 24) {
        const cutterDepth = wallDepth + 2;

        const lowerOpening = new THREE.Mesh(new THREE.BoxGeometry(7, slitLowerHeight, cutterDepth));
        lowerOpening.position.set(centerX, springY - slitLowerHeight / 2, centerZ);
        lowerOpening.rotation.y = rotationY;
        lowerOpening.updateMatrix();

        const roundedTop = new THREE.Mesh(new THREE.CylinderGeometry(3.5, 3.5, cutterDepth, 32));
        roundedTop.position.set(centerX, springY, centerZ);
        const depthRotation = new THREE.Quaternion()
            .setFromAxisAngle(new THREE.Vector3(0, 1, 0), rotationY)
            .multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), Math.PI / 2));
        roundedTop.quaternion.copy(depthRotation);
        roundedTop.updateMatrix();

        return CSG.fromMesh(lowerOpening).union(CSG.fromMesh(roundedTop));
    }

    function createArchedOpening(centerX, centerZ, width, bottomY, springY, wallDepth) {
        const cutterDepth = wallDepth + 2;
        const radius = width / 2;
        const lowerHeight = springY - bottomY;

        const lowerOpening = new THREE.Mesh(
            new THREE.BoxGeometry(width, lowerHeight, cutterDepth)
        );
        lowerOpening.position.set(centerX, bottomY + lowerHeight / 2, centerZ);
        lowerOpening.updateMatrix();

        const roundedTop = new THREE.Mesh(
            new THREE.CylinderGeometry(radius, radius, cutterDepth, 32)
        );
        roundedTop.position.set(centerX, springY, centerZ);
        roundedTop.quaternion
            .setFromAxisAngle(new THREE.Vector3(1, 0, 0), Math.PI / 2);
        roundedTop.updateMatrix();

        return CSG.fromMesh(lowerOpening).union(CSG.fromMesh(roundedTop));
    }

    function createMeshWithArchedSlit(mesh, centerX, centerZ, springY) {
        mesh.updateMatrix();
        const slit = createArchedSlit(centerX, centerZ, 0, mesh.geometry.parameters.depth, springY);
        const result = CSG.toMesh(CSG.fromMesh(mesh).subtract(slit), new THREE.Matrix4());
        result.material = mesh.material;
        return result;
    }

    function createMeshWithArchedSlitAndDoorway(mesh, centerX, centerZ, springY, wallDepth) {
        mesh.updateMatrix();
        const slit = createArchedSlit(centerX, centerZ, 0, wallDepth, springY);
        const doorway = createArchedOpening(
            centerX,
            centerZ,
            20,
            -10.1,
            20,
            wallDepth
        );
        const openings = slit.union(doorway);
        const result = CSG.toMesh(CSG.fromMesh(mesh).subtract(openings), new THREE.Matrix4());
        result.material = mesh.material;
        return result;
    }

    function createWallWithSlits(geometry, slitPositions) {
        const base = new THREE.Mesh(geometry);
        base.updateMatrix();
        let wallCSG = CSG.fromMesh(base);
        if (slitPositions.length === 0) {
            return CSG.toMesh(wallCSG, new THREE.Matrix4()).geometry;
        }

        const slitCSG = slitPositions
            .map(slitX => createArchedSlit(slitX, 0, 0, geometry.parameters.depth))
            .reduce((union, slit) => union.union(slit));
        wallCSG = wallCSG.subtract(slitCSG);
        return CSG.toMesh(wallCSG, new THREE.Matrix4()).geometry;
    }

    function createTowerSlits() {
        return createArchedSlit(22, 0, Math.PI / 2, towerRadius * 2, 30)
            .union(createArchedSlit(0, 22, 0, towerRadius * 2, 30));
    }

    function createWallMerlons(position, length, wallDepth, wallTop, rotationY = 0, merlonQuantity = null, depthSide = 1, innerMerlonsToRemove = 0, innerMerlonAtPositiveEnd = true, longitudinalOffset = 0, excludedOffsets = [], strictExcludedOffsets = []) {
        const quantity = merlonQuantity ?? Math.max(1, Math.floor(length / (8 + 8)));
        const merlonGeometry = new THREE.BoxGeometry(8, 8, wallDepth / 2);

        for (let i = 0; i < quantity; i++) {
            const isInnerMerlon = innerMerlonAtPositiveEnd
                ? i >= quantity - innerMerlonsToRemove
                : i < innerMerlonsToRemove;
            if (isInnerMerlon) continue;

            const offset = (i - (quantity - 1) / 2) * (length / quantity) + longitudinalOffset;
            const merlonOffset = offset - longitudinalOffset;
            const overlapsOpening = excludedOffsets.some(([start, end]) => {
                const extraMerlonClearance = end - start > 8 * 2
                    ? 8
                    : 0;
                const openingStart = start + extraMerlonClearance;
                const openingEnd = end - extraMerlonClearance;
                return merlonOffset + 8 / 2 >= openingStart &&
                    merlonOffset - 8 / 2 <= openingEnd;
            }) || strictExcludedOffsets.some(([start, end]) =>
                merlonOffset + 8 / 2 >= start &&
                merlonOffset - 8 / 2 <= end
            );
            if (overlapsOpening) continue;
            const merlon = new THREE.Mesh(merlonGeometry, castleMaterial2);
            merlon.position.set(position.x + Math.cos(rotationY) * offset + Math.sin(rotationY) * wallDepth / 4 * depthSide, wallTop + 8 / 2, position.z - Math.sin(rotationY) * offset + Math.cos(rotationY) * wallDepth / 4 * depthSide);
            merlon.rotation.y = rotationY;
            castleRoot.add(merlon);
            walls.push(merlon);
        }
    }

    function createTowerMerlons(tower, radius, towerTop, merlonQuantity = 12) {
        for (let i = 0; i < merlonQuantity; i++) {
            const angle = (i / merlonQuantity) * Math.PI * 2 + tower.rotation.y;
            const merlon = new THREE.Mesh(new THREE.BoxGeometry(7, 8, 8), castleMaterial);
            merlon.position.set(tower.position.x + Math.cos(angle) * radius, towerTop + 8 / 2, tower.position.z + Math.sin(angle) * radius);
            merlon.rotation.y = Math.PI / 2 - angle;
            castleRoot.add(merlon);
            walls.push(merlon);
        }
    }

    function createTower(position, xPassageThickness, zPassageThickness, rotationY = 0) {
        const extensionScale = (90 + CASTLE_GROUND_HEIGHT + 0.1) / 90;
        const openingBottom = (wallTop + 0.1 - position.y + (CASTLE_GROUND_HEIGHT + 0.1) / 2) / extensionScale;
        const towerGeometry = new THREE.CylinderGeometry(towerRadius, towerRadius, 90, 32);
        const towerBase = new THREE.Mesh(towerGeometry, castleMaterial);
        towerBase.updateMatrix();

        let towerCSG = CSG.fromMesh(towerBase);
        const towerTop = towerGeometry.parameters.height / 2;
        const interiorOpeningHeight = towerTop - openingBottom + 0.2;
        const towerInterior = new THREE.Mesh(new THREE.CylinderGeometry(towerInteriorRadius, towerInteriorRadius, interiorOpeningHeight, 32));
        towerInterior.position.y = (openingBottom + towerTop) / 2 + 0.1;
        towerInterior.updateMatrix();
        towerCSG = towerCSG.subtract(CSG.fromMesh(towerInterior));

        const xOpeningLength = 25.2 + zPassageThickness / 2;
        const zOpeningLength = 25.2 + xPassageThickness / 2;

        const xOpening = new THREE.Mesh(new THREE.BoxGeometry(xOpeningLength, 20, xPassageThickness + 0.2));
        xOpening.position.set(-25.2 + xOpeningLength / 2, openingBottom + 20 / 2, 0);
        xOpening.updateMatrix();
        let openingCSG = CSG.fromMesh(xOpening);

        const zOpening = new THREE.Mesh(new THREE.BoxGeometry(zPassageThickness + 0.2, 20, zOpeningLength));
        zOpening.position.set(0, openingBottom + 20 / 2, -25.2 + zOpeningLength / 2);
        zOpening.updateMatrix();
        openingCSG = openingCSG.union(CSG.fromMesh(zOpening));

        openingCSG = openingCSG.union(createTowerSlits());
        towerCSG = towerCSG.subtract(openingCSG);
        const tower = CSG.toMesh(towerCSG, new THREE.Matrix4());
        tower.material = castleMaterial;
        tower.position.copy(position);
        tower.rotation.y = rotationY;
        return tower;
    }

    function createWallPassageBlock(geometry, position, passageAxis, wallThickness, passageOffset, slit) {
        const extensionScale = (geometry.parameters.height + CASTLE_GROUND_HEIGHT + 0.1) / geometry.parameters.height;
        const openingBottom = (59.5 - position.y + (CASTLE_GROUND_HEIGHT + 0.1) / 2) / extensionScale;
        const openingGeometry = passageAxis === 'x'
            ? new THREE.BoxGeometry(geometry.parameters.width + 0.2, 20, wallThickness + 0.2)
            : new THREE.BoxGeometry(wallThickness + 0.2, 20, geometry.parameters.depth + 0.2);
        const opening = new THREE.Mesh(openingGeometry);
        if (passageAxis === 'x') opening.position.z = passageOffset;
        else opening.position.x = passageOffset;
        opening.position.y = openingBottom + 20 / 2;
        opening.updateMatrix();

        let openingCSG = CSG.fromMesh(opening);
        if (slit) {
            openingCSG = openingCSG.union(createArchedSlit(
                slit.x,
                slit.z,
                slit.rotationY,
                slit.wallDepth,
                slit.springY
            ));
        }

        const base = new THREE.Mesh(geometry, castleMaterial);
        base.updateMatrix();
        const block = CSG.toMesh(CSG.fromMesh(base).subtract(openingCSG), new THREE.Matrix4());
        block.material = castleMaterial;
        block.position.copy(position);
        return block;
    }

    // create towers
    //
    let tower = createTower(new THREE.Vector3(100.0, 45, 100.0), 15, 15);
    externalGroundedStructures.push(tower);
    castleRoot.add(tower);
    walls.push(tower);
    createTowerMerlons(tower, 25, 90);

    tower = createTower(new THREE.Vector3(-100.0, 45, 100.0), 15, 15, -Math.PI / 2);
    externalGroundedStructures.push(tower);
    castleRoot.add(tower);
    walls.push(tower);
    createTowerMerlons(tower, 25, 90);

    tower = createTower(new THREE.Vector3(100.0, 45, -100.0), 10, 25, Math.PI / 2);
    externalGroundedStructures.push(tower);
    castleRoot.add(tower);
    walls.push(tower);
    createTowerMerlons(tower, 25, 90);

    tower = createTower(new THREE.Vector3(-100.0, 45, -100.0), 25, 15, Math.PI);
    externalGroundedStructures.push(tower);
    castleRoot.add(tower);
    walls.push(tower);
    createTowerMerlons(tower, 25, 90);
    //
    //end towers

    // create walls
    //
    var wallGeometry = new THREE.BoxGeometry(215, 60, 15);
    var rightWallGeometry = new THREE.BoxGeometry(127.5, 60, 15);
    var rightWallGeometry2 = new THREE.BoxGeometry(50, 60, 10);
    var rightWallGeometry3 = new THREE.BoxGeometry(45, 60, 10);

    let backWall = new THREE.Mesh(createWallWithSlits(wallGeometry, [-70, -27, 27, 70]), castleMaterial2);
    backWall.position.set(0.0, wallGeometry.parameters.height / 2, 100.0);
    externalGroundedStructures.push(backWall);
    castleRoot.add(backWall);
    walls.push(backWall);
    createWallMerlons(backWall.position, wallGeometry.parameters.width, wallGeometry.parameters.depth, wallGeometry.parameters.height, 0, null, 1, 0, true, 0, [[-25, 25]], [[-107.5, -75], [75, 107.5]]);

    let frontWallGeometry = new THREE.BoxGeometry(97.5, 60, 25);
    let frontWallLeft = new THREE.Mesh(createWallWithSlits(frontWallGeometry, [-8, 15]), castleMaterial2);
    frontWallLeft.position.set(-58.75, frontWallGeometry.parameters.height / 2, -100.0);
    externalGroundedStructures.push(frontWallLeft);
    castleRoot.add(frontWallLeft);
    walls.push(frontWallLeft);
    createWallMerlons(frontWallLeft.position, frontWallGeometry.parameters.width, frontWallGeometry.parameters.depth, frontWallGeometry.parameters.height, 0, null, -1, 2, true, 6, [], [[-48.75, -20]]);

    let frontWallRight = new THREE.Mesh(createWallWithSlits(frontWallGeometry, [-15, 8]), castleMaterial2);
    frontWallRight.position.set(58.75, frontWallGeometry.parameters.height / 2, -100.0);
    externalGroundedStructures.push(frontWallRight);
    castleRoot.add(frontWallRight);
    walls.push(frontWallRight);
    createWallMerlons(frontWallRight.position, frontWallGeometry.parameters.width, frontWallGeometry.parameters.depth, frontWallGeometry.parameters.height, 0, null, -1, 2, false, -6, [], [[20, 48.75]]);

    let leftWalls = new THREE.Mesh(createWallWithSlits(wallGeometry, [-45, 45]), castleMaterial2);
    leftWalls.rotation.y = Math.PI / 2;
    leftWalls.position.set(-100.0, wallGeometry.parameters.height / 2, 0.0);
    externalGroundedStructures.push(leftWalls);
    castleRoot.add(leftWalls);
    walls.push(leftWalls);
    createWallMerlons(leftWalls.position, wallGeometry.parameters.width, wallGeometry.parameters.depth, wallGeometry.parameters.height, leftWalls.rotation.y, null, -1, 0, true, 0, [[-25, 25]], [[-107.5, -75], [75, 107.5]]);

    let rightWall = new THREE.Mesh(createWallWithSlits(rightWallGeometry, [0]), castleMaterial2);
    rightWall.rotation.y = Math.PI / 2;
    rightWall.position.set(100.0, wallGeometry.parameters.height / 2, 43.75);
    externalGroundedStructures.push(rightWall);
    castleRoot.add(rightWall);
    walls.push(rightWall);
    createWallMerlons(rightWall.position, rightWallGeometry.parameters.width, rightWallGeometry.parameters.depth, rightWallGeometry.parameters.height, rightWall.rotation.y, null, 1, 0, true, 0, [[23.75, 63.75]], [[-63.75, -38.75]]);

    let rightWall2 = new THREE.Mesh(createWallWithSlits(rightWallGeometry2, [0]), castleMaterial2);
    rightWall2.rotation.y = Math.PI / 2;
    rightWall2.position.set(110.0, wallGeometry.parameters.height / 2, -40.0);
    externalGroundedStructures.push(rightWall2);
    castleRoot.add(rightWall2);
    walls.push(rightWall2);
    createWallMerlons(rightWall2.position, rightWallGeometry2.parameters.width, rightWallGeometry2.parameters.depth, rightWallGeometry2.parameters.height, rightWall2.rotation.y, null, 1, 0, true, 0, [], [[-25, -15]]);

    let rightWall3 = new THREE.Mesh(rightWallGeometry3, castleMaterial2);
    rightWall3.rotation.y = Math.PI / 2;
    rightWall3.position.set(100.2, wallGeometry.parameters.height / 2, -77.5);
    externalGroundedStructures.push(rightWall3);
    castleRoot.add(rightWall3);
    walls.push(rightWall3);
    createWallMerlons(rightWall3.position, rightWallGeometry3.parameters.width, rightWallGeometry3.parameters.depth, rightWallGeometry3.parameters.height, rightWall3.rotation.y, null, 1, 0, true, 0, [], [[12.5, 22.5]]);

    const connectingWallGeometry = new THREE.BoxGeometry(17.25, 60, 5);
    const connectingWall = new THREE.Mesh(connectingWallGeometry, castleMaterial2);
    connectingWall.position.set(96.375, connectingWallGeometry.parameters.height / 2, -22.5);
    externalGroundedStructures.push(connectingWall);
    castleRoot.add(connectingWall);
    walls.push(connectingWall);

    //create side structures
    //
    var sideStructureGeometry = new THREE.BoxGeometry(39.5, 90, 40);
    let sideStructure = createWallPassageBlock(sideStructureGeometry, new THREE.Vector3(107.5, sideStructureGeometry.parameters.height / 2, 0), 'z', 15, -7.5, { x: 0, z: 0, rotationY: Math.PI / 2, wallDepth: sideStructureGeometry.parameters.width, springY: 32 });
    externalGroundedStructures.push(sideStructure);
    castleRoot.add(sideStructure);
    walls.push(sideStructure);

    sideStructure = createWallPassageBlock(sideStructureGeometry, new THREE.Vector3(-107.5, sideStructureGeometry.parameters.height / 2, 0), 'z', 15, 7.5, { x: 0, z: 0, rotationY: Math.PI / 2, wallDepth: sideStructureGeometry.parameters.width, springY: 32 });
    externalGroundedStructures.push(sideStructure);
    castleRoot.add(sideStructure);
    walls.push(sideStructure);

    sideStructure = createWallPassageBlock(sideStructureGeometry, new THREE.Vector3(0, sideStructureGeometry.parameters.height / 2, 107.5), 'x', 15, -7.5, { x: 0, z: 0, rotationY: 0, wallDepth: sideStructureGeometry.parameters.depth, springY: 32 });
    externalGroundedStructures.push(sideStructure);
    castleRoot.add(sideStructure);
    walls.push(sideStructure);
    //
    //end side structures

    //create front structure above door
    //
    var frontStructureGeometry = new THREE.BoxGeometry(20, wallGeometry.parameters.height - 20, 25);
    var frontStructure = new THREE.Mesh(frontStructureGeometry, castleMaterial2);
    frontStructure.position.set(0, (wallGeometry.parameters.height - 20) / 2 + 20, -100);
    frontStructure.updateMatrix();
    //
    //end front structure

    //create entrance structures
    //
    const entrancePieces = [];
    for (const side of [-1, 1]) {
        const outerSupport = new THREE.Mesh(new THREE.BoxGeometry(15, 90, 15), castleMaterial2);
        outerSupport.position.set(side * 17.5, 45, -120);
        extendDownToGround(outerSupport);
        outerSupport.updateMatrix();
        entrancePieces.push(outerSupport);

        const innerSupport = new THREE.Mesh(new THREE.BoxGeometry(20, 90, 10), castleMaterial2);
        innerSupport.position.set(side * 20, 45, -117.5);
        extendDownToGround(innerSupport);
        innerSupport.updateMatrix();
        entrancePieces.push(innerSupport);
    }

    const entranceHeader = new THREE.Mesh(new THREE.BoxGeometry(40, 70, 15), castleMaterial2);
    entranceHeader.position.set(0, 55, -120);
    entranceHeader.updateMatrix();
    entrancePieces.push(entranceHeader);

    const entranceRoof = new THREE.Mesh(new THREE.BoxGeometry(70, 30, 25), castleMaterial2);
    entranceRoof.position.set(0, 75, -100);
    entranceRoof.updateMatrix();
    entrancePieces.push(entranceRoof);

    const entranceUnion = entrancePieces
        .map(piece => CSG.fromMesh(piece))
        .reduce((union, piece) => union.union(piece));
    const entranceSlit = createArchedSlit(0, -105, 0, 65, 56.5);
    const entranceDoorway = createArchedOpening(0, -105, 20, -10.1, 20, 65);
    const entranceStructureCSG = entranceUnion
        .subtract(entranceSlit)
        .subtract(entranceDoorway);
    const entranceStructure = CSG.toMesh(entranceStructureCSG, new THREE.Matrix4());
    entranceStructure.material = castleMaterial2;
    castleRoot.add(entranceStructure);
    walls.push(entranceStructure);

    const frontStructureWithSlit = createMeshWithArchedSlitAndDoorway(
        frontStructure,
        0,
        frontStructure.position.z,
        56.5,
        frontStructure.geometry.parameters.depth
    );
    castleRoot.add(frontStructureWithSlit);
    walls.push(frontStructureWithSlit);
    //
    //end entrance structures

    //Doors

    const doorMaterial = new THREE.MeshLambertMaterial({ color: "rgba(217, 66, 6, 0.78)" });

    const doorSets = [];

    function createArchedDoorHalf(side, width, bottomY, springY, depth) {
        const shape = new THREE.Shape();
        const radius = width / 2;

        if (side < 0) {
            shape.moveTo(0, bottomY);
            shape.lineTo(radius, bottomY);
            shape.lineTo(radius, springY);
            shape.lineTo(radius, springY + radius);
            shape.absarc(radius, springY, radius, Math.PI / 2, Math.PI, false);
            shape.closePath();
        } else {
            shape.moveTo(-radius, bottomY);
            shape.lineTo(0, bottomY);
            shape.lineTo(0, springY);
            shape.absarc(-radius, springY, radius, 0, Math.PI / 2, false);
            shape.closePath();
        }

        const geometry = new THREE.ExtrudeGeometry(shape, {
            depth,
            bevelEnabled: false,
            curveSegments: 16
        });
        geometry.translate(0, 0, -depth);
        return new THREE.Mesh(geometry, doorMaterial);
    }

    function createDoorSet(position, rotationY = 0, extendDown = false, options = {}) {
        const {
            width = 20,
            lowerHeight = 20,
            springY = 20,
            arched = false,
            opensOutward = false
        } = options;
        const doorSet = new THREE.Group();
        doorSet.position.copy(position);
        doorSet.rotation.y = rotationY;

        const leftHinge = new THREE.Group();
        leftHinge.position.set(
            arched ? -width / 2 : width / 2,
            arched ? 0 : lowerHeight / 2,
            0
        );
        const leftDoor = arched
            ? createArchedDoorHalf(-1, width, -10.1, springY, 2)
            : new THREE.Mesh(new THREE.BoxGeometry(width / 2, lowerHeight, 2), doorMaterial);
        if (!arched) leftDoor.position.set(-width / 4, 0, -1);
        if (extendDown && !arched) extendDownToGround(leftDoor);
        leftHinge.add(leftDoor);

        const rightHinge = new THREE.Group();
        rightHinge.position.set(
            arched ? width / 2 : -width / 2,
            arched ? 0 : lowerHeight / 2,
            0
        );
        const rightDoor = arched
            ? createArchedDoorHalf(1, width, -10.1, springY, 2)
            : new THREE.Mesh(new THREE.BoxGeometry(width / 2, lowerHeight, 2), doorMaterial);
        if (!arched) rightDoor.position.set(width / 4, 0, -1);
        if (extendDown && !arched) extendDownToGround(rightDoor);
        rightHinge.add(rightDoor);

        doorSet.add(leftHinge, rightHinge);
        castleRoot.add(doorSet);
        walls.push(doorSet);

        const result = { doorSet, leftHinge, rightHinge, target: 0, opensOutward };
        doorSets.push(result);
        return result;
    }

    createDoorSet(
        new THREE.Vector3(0, 0, -100),
        0,
        true,
        { width: 20, lowerHeight: 20, springY: 20, arched: true, opensOutward: true }
    );

    function checkDoorDistance(camera, cameraMode) {
        if (cameraMode !== "firstPerson") return;

        for (const doorSet of doorSets) {
            const doorPosition = new THREE.Vector3();
            doorSet.doorSet.getWorldPosition(doorPosition);
            const distance = camera.position.distanceTo(doorPosition);
            const shouldOpen = distance < 30;
            const isOpen = doorSet.target > 0;
            if (shouldOpen !== isOpen) {
                if (shouldOpen) playDoorOpenSound();
                else playDoorCloseSound();
            }
            doorSet.target = shouldOpen ? THREE.MathUtils.degToRad(85) : 0;
        }
    }


    function animateDoors(cameraMode) {
        if (cameraMode !== "firstPerson") return;

        for (const doorSet of doorSets) {
            const leftTarget = doorSet.opensOutward ? doorSet.target : -doorSet.target;
            const rightTarget = -leftTarget;
            doorSet.leftHinge.rotation.y +=
                (leftTarget - doorSet.leftHinge.rotation.y) * 0.1;

            doorSet.rightHinge.rotation.y +=
                (rightTarget - doorSet.rightHinge.rotation.y) * 0.1;
        }
    }

    //
    //end doors

    //create exit structure
    //
    var exitStructureGeometry = new THREE.BoxGeometry(39.5, 70, 10);
    var exitStructure = new THREE.Mesh(exitStructureGeometry, castleMaterial2);
    exitStructure.position.set(0.0, exitStructureGeometry.parameters.height / 2 + 20, -82.5);
    exitStructure = createMeshWithArchedSlitAndDoorway(
        exitStructure,
        0,
        -82.5,
        56.5,
        exitStructureGeometry.parameters.depth
    );
    castleRoot.add(exitStructure);
    walls.push(exitStructure);

    var pilarStructureGeometry = new THREE.BoxGeometry(10, 20, 10);
    var pilarStructure = new THREE.Mesh(pilarStructureGeometry, castleMaterial2);
    pilarStructure.position.set(-15, pilarStructureGeometry.parameters.height / 2, -82.5);
    externalGroundedStructures.push(pilarStructure);
    castleRoot.add(pilarStructure);
    walls.push(pilarStructure);

    pilarStructureGeometry = new THREE.BoxGeometry(10, 20, 10);
    pilarStructure = new THREE.Mesh(pilarStructureGeometry, castleMaterial2);
    pilarStructure.position.set(15, pilarStructureGeometry.parameters.height / 2, -82.5);
    externalGroundedStructures.push(pilarStructure);
    castleRoot.add(pilarStructure);
    walls.push(pilarStructure);
    //
    //end exit structure

    //create stair steps
    //
    function createStair(width, height, depth, positionX, positionY, positionZ, angle, stepsQuantity) {

        var stairStepGeometry, stairsStep;
        for (var i = 1; i <= stepsQuantity; i++) {
            if (angle == 0 || angle == 360) {
                stairStepGeometry = new THREE.BoxGeometry(width, height / stepsQuantity, depth / stepsQuantity * (stepsQuantity - i + 1));
                stairsStep = new THREE.Mesh(stairStepGeometry, castleMaterial);
                stairsStep.position.set(positionX, (positionY + (height * (i - 1) / stepsQuantity)) + (stairStepGeometry.parameters.height / 2), positionZ + (depth / stepsQuantity * (i - 1) / 2));
            } else if (angle == 90) {
                stairStepGeometry = new THREE.BoxGeometry(width / stepsQuantity * (stepsQuantity - i + 1), height / stepsQuantity, depth);
                stairsStep = new THREE.Mesh(stairStepGeometry, castleMaterial);
                stairsStep.position.set(positionX + (width / stepsQuantity * (i - 1) / 2), (positionY + (height * (i - 1) / stepsQuantity)) + (stairStepGeometry.parameters.height / 2), positionZ);
            } else if (angle == 180) {
                stairStepGeometry = new THREE.BoxGeometry(width, height / stepsQuantity, depth / stepsQuantity * (stepsQuantity - i + 1));
                stairsStep = new THREE.Mesh(stairStepGeometry, castleMaterial);
                stairsStep.position.set(positionX, (positionY + (height * (i - 1) / stepsQuantity)) + (stairStepGeometry.parameters.height / 2), positionZ - (depth / stepsQuantity * (i - 1) / 2));
            } else if (angle == 270) {
                stairStepGeometry = new THREE.BoxGeometry(width / stepsQuantity * (stepsQuantity - i + 1), height / stepsQuantity, depth);
                stairsStep = new THREE.Mesh(stairStepGeometry, castleMaterial);
                stairsStep.position.set(positionX - (width / stepsQuantity * (i - 1) / 2), (positionY + (height * (i - 1) / stepsQuantity)) + (stairStepGeometry.parameters.height / 2), positionZ);
            }
            castleRoot.add(stairsStep);
            walls.push(stairsStep);
        }

        const rampWidth = angle == 90 || angle == 270 ? depth : width;
        const rampDepth = angle == 90 || angle == 270 ? width + width / stepsQuantity : depth;
        const rampNormalLength = Math.sqrt(rampDepth * rampDepth + height * height);
        const thicknessOffsetY = 0.5 * rampDepth / rampNormalLength;
        const thicknessOffsetZ = 0.5 * height / rampNormalLength;
        const rampVertices = new Float32Array([
            -rampWidth / 2, 0, 0,
            rampWidth / 2, 0, 0,
            -rampWidth / 2, height, rampDepth,
            rampWidth / 2, height, rampDepth,
            -rampWidth / 2, thicknessOffsetY, -thicknessOffsetZ,
            rampWidth / 2, thicknessOffsetY, -thicknessOffsetZ,
            -rampWidth / 2, height + thicknessOffsetY, rampDepth - thicknessOffsetZ,
            rampWidth / 2, height + thicknessOffsetY, rampDepth - thicknessOffsetZ
        ]);
        const rampGeometry = new THREE.BufferGeometry();
        rampGeometry.setAttribute('position', new THREE.BufferAttribute(rampVertices, 3));
        rampGeometry.setIndex([
            0, 1, 2,
            1, 3, 2,
            4, 6, 5,
            5, 6, 7,
            0, 4, 1,
            1, 4, 5,
            1, 5, 3,
            3, 5, 7,
            3, 7, 2,
            2, 7, 6,
            2, 6, 0,
            0, 6, 4
        ]);
        rampGeometry.computeVertexNormals();

        const ramp = new THREE.Mesh(rampGeometry, castleMaterial);
        ramp.visible = false;
        ramp.rotation.y = THREE.MathUtils.degToRad(angle);
        ramp.rotation.x = Math.PI;

        if (angle == 0 || angle == 360) {
            ramp.position.set(positionX, positionY + height + 0.25, positionZ + depth / 2 - depth / stepsQuantity);
        } else if (angle == 90) {
            ramp.position.set(positionX + width / 2 - width / stepsQuantity, positionY + height + 0.25, positionZ);
        } else if (angle == 180) {
            ramp.position.set(positionX, positionY + height + 0.25, positionZ - depth / 2 + depth / stepsQuantity);
        } else if (angle == 270) {
            ramp.position.set(positionX - width / 2 + width / stepsQuantity, positionY + height + 0.25, positionZ);
        }

        castleRoot.add(ramp);
        ramps.push(ramp);
    }

    createStair(39.5, 40, 40, 0, 0, 67.5, 0, 24);
    //
    //end stair steps

    //create rooms
    //
    var roomSideWallGeometry = new THREE.BoxGeometry(15, 40, 90);
    var roomSideWallRight1 = new THREE.Mesh(roomSideWallGeometry, castleMaterial2);
    roomSideWallRight1.position.set(27.25, roomSideWallGeometry.parameters.height / 2, -55);
    castleRoot.add(roomSideWallRight1);
    walls.push(roomSideWallRight1);

    var roomSideWallRight2 = new THREE.Mesh(roomSideWallGeometry, castleMaterial2);
    roomSideWallRight2.position.set(27.25, roomSideWallGeometry.parameters.height / 2, 55);
    castleRoot.add(roomSideWallRight2);
    walls.push(roomSideWallRight2);

    var roomSideWallRightTop = new THREE.Mesh(new THREE.BoxGeometry(15, 20, 20), castleMaterial2);
    roomSideWallRightTop.position.set(27.25, roomSideWallGeometry.parameters.height - 10, 0);
    castleRoot.add(roomSideWallRightTop);
    walls.push(roomSideWallRightTop);

    var roomSideWallLeft1 = new THREE.Mesh(roomSideWallGeometry, castleMaterial2);
    roomSideWallLeft1.position.set(-27.25, roomSideWallGeometry.parameters.height / 2, -55);
    castleRoot.add(roomSideWallLeft1);
    walls.push(roomSideWallLeft1);

    var roomSideWallLeft2 = new THREE.Mesh(roomSideWallGeometry, castleMaterial2);
    roomSideWallLeft2.position.set(-27.25, roomSideWallGeometry.parameters.height / 2, 55);
    castleRoot.add(roomSideWallLeft2);
    walls.push(roomSideWallLeft2);

    var roomSideWallLeftTop = new THREE.Mesh(new THREE.BoxGeometry(15, 20, 20), castleMaterial2);
    roomSideWallLeftTop.position.set(-27.25, roomSideWallGeometry.parameters.height - 10, 0);
    castleRoot.add(roomSideWallLeftTop);
    walls.push(roomSideWallLeftTop);

    createDoorSet(new THREE.Vector3(27.25, 0, 0), -Math.PI / 2);
    createDoorSet(new THREE.Vector3(-27.25, 0, 0), Math.PI / 2);

    const circularFloorRadius = 14;
    const circularFloorHeight = 0.4;
    const circularFloor = new THREE.Mesh(new THREE.CylinderGeometry(circularFloorRadius, circularFloorRadius, circularFloorHeight, 48), new THREE.MeshLambertMaterial({ color: "rgb(120, 116, 110)" }));
    circularFloor.position.set(67.5, 0.2 + circularFloorHeight / 2, 0);
    castleRoot.add(circularFloor);

    const pillarDistance = 17;
    const pillarBaseHeight = 0.8;
    const pillarShaftHeight = 1.5;
    const pillarCapitalHeight = 0.8;
    const pillarBaseGeometry = new THREE.CylinderGeometry(2.5, 2.5, 0.8, 16);
    const pillarShaftGeometry = new THREE.CylinderGeometry(1.5, 1.5, pillarShaftHeight, 16);
    const pillarCapitalGeometry = new THREE.CylinderGeometry(2.2, 1.5, pillarCapitalHeight, 16);
    const pillarBaseY = 0.2 + circularFloorHeight + pillarBaseHeight / 2;
    const pillarShaftY = 0.2 + circularFloorHeight + pillarBaseHeight + pillarShaftHeight / 2;
    const pillarCapitalY = 0.2 + circularFloorHeight + pillarBaseHeight + pillarShaftHeight + pillarCapitalHeight / 2;
    const pillarActivationRadius = 6;
    const pillarStates = [];
    const pillarCollisionObjects = [];
    const circularFloorStartY = circularFloor.position.y;
    const circularFloorRiseHeight = 12;
    const circularFloorRiseSpeed = 4;
    // distância vertical máxima entre o olho do player e o topo do piso para ele contar como "em cima"
    // (folgada para que um pulo durante a subida não faça o piso descer)
    const circularFloorStandHeight = 12;
    const orbMaterial = new THREE.MeshStandardMaterial({
        color: 0xfff2aa,
        emissive: 0xffa500,
        emissiveIntensity: 3,
        roughness: 0.25
    });
    const orbGeometry = new THREE.SphereGeometry(0.65, 24, 16);

    for (let i = 0; i < 4; i++) {
        const angle = i * Math.PI / 2;
        const x = 67.5 + Math.cos(angle) * pillarDistance;
        const z = Math.sin(angle) * pillarDistance;
        const pillarParts = [
            new THREE.Mesh(pillarBaseGeometry, castleMaterial),
            new THREE.Mesh(pillarShaftGeometry, castleMaterial),
            new THREE.Mesh(pillarCapitalGeometry, castleMaterial)
        ];
        pillarParts[0].position.set(x, pillarBaseY, z);
        pillarParts[1].position.set(x, pillarShaftY, z);
        pillarParts[2].position.set(x, pillarCapitalY, z);

        for (const pillarPart of pillarParts) {
            castleRoot.add(pillarPart);
            walls.push(pillarPart);
        }

        const pillarCollision = new THREE.Mesh(new THREE.CylinderGeometry(2.5, 2.5, 8, 16), new THREE.MeshBasicMaterial());
        pillarCollision.position.set(x, 4, z);
        pillarCollision.visible = false;
        castleRoot.add(pillarCollision);
        pillarCollisionObjects.push(pillarCollision);

        const orb = new THREE.Group();
        orb.add(new THREE.Mesh(orbGeometry, orbMaterial));
        orb.add(new THREE.PointLight(0xffb52e, 3, 12));
        orb.position.set(x, 0.2 + circularFloorHeight + pillarBaseHeight + pillarShaftHeight + pillarCapitalHeight + 0.7, z);
        orb.visible = false;
        castleRoot.add(orb);
        pillarStates.push({
            x,
            z,
            orb,
            activated: false
        });
    }

    function updatePillars(playerPosition, consumeKeys, delta) {
        const activationRadiusSquared = pillarActivationRadius * pillarActivationRadius;
        for (const pillar of pillarStates) {
            if (pillar.activated) continue;

            const dx = playerPosition.x - pillar.x;
            const dz = playerPosition.z - pillar.z;
            if (dx * dx + dz * dz > activationRadiusSquared || !consumeKeys(1)) continue;

            pillar.activated = true;
            pillar.orb.visible = true;
            playLevelUpSound();
        }

        // com os 4 pilares ativos, o piso sobe enquanto o player está em cima dele;
        // se o player sair, o piso volta a descer, para que ele sempre consiga subir de novo
        const allPillarsActivated = pillarStates.every(pillar => pillar.activated);
        const targetY = allPillarsActivated && isPlayerOnCentralPlatform(playerPosition)
            ? circularFloorStartY + circularFloorRiseHeight
            : circularFloorStartY;
        const step = circularFloorRiseSpeed * delta;
        circularFloor.position.y += THREE.MathUtils.clamp(targetY - circularFloor.position.y, -step, step);
    }

    // Diz se o player está de pé sobre o piso central (dentro do círculo e logo acima do topo dele)
    function isPlayerOnCentralPlatform(playerPosition) {
        const dx = playerPosition.x - circularFloor.position.x;
        const dz = playerPosition.z - circularFloor.position.z;
        const platformTop = castleRoot.position.y + circularFloor.position.y + circularFloorHeight / 2;
        const heightAboveTop = playerPosition.y - platformTop;
        return dx * dx + dz * dz < circularFloorRadius * circularFloorRadius &&
            heightAboveTop > 0 && heightAboveTop < circularFloorStandHeight;
    }

    // Diz se o piso central já terminou de subir (é quando o portal pode abrir)
    function isCentralPlatformRaised() {
        return circularFloor.position.y >= circularFloorStartY + circularFloorRiseHeight;
    }

    var roomCeilingGeometry = new THREE.BoxGeometry(75, 10, 200);
    var roomCeilingRight = new THREE.Mesh(roomCeilingGeometry, castleMaterial2);
    roomCeilingRight.position.set(67.5, roomSideWallGeometry.parameters.height - roomCeilingGeometry.parameters.height / 2, 0);
    castleRoot.add(roomCeilingRight);
    walls.push(roomCeilingRight);

    createStair(30, 20, 20, 50, roomSideWallGeometry.parameters.height, 82.5, 0, 15);

    var roomCeilingLeft = new THREE.Mesh(roomCeilingGeometry, castleMaterial2);
    roomCeilingLeft.position.set(-67.5, roomSideWallGeometry.parameters.height - roomCeilingGeometry.parameters.height / 2, 0);
    castleRoot.add(roomCeilingLeft);
    walls.push(roomCeilingLeft);

    createStair(30, 20, 20, -50, roomSideWallGeometry.parameters.height, 82.5, 0, 15);
    //
    //end rooms

    //create grounds
    //
    var castleGroundGeometry = new THREE.BoxGeometry(210, CASTLE_GROUND_HEIGHT, 200);
    var castleGroundMaterial = new THREE.MeshLambertMaterial({ color: "rgb(177, 174, 174)" });
    const castleGroundBase = new THREE.Mesh(castleGroundGeometry);
    castleGroundBase.updateMatrix();
    const centralOpening = new THREE.Mesh(new THREE.CylinderGeometry(12.5, 12.5, CASTLE_GROUND_HEIGHT + 2, 48));
    centralOpening.position.x = 67.5;
    centralOpening.updateMatrix();
    const castleGroundGeometryWithOpening = CSG.toMesh(CSG.fromMesh(castleGroundBase).subtract(CSG.fromMesh(centralOpening)), new THREE.Matrix4()).geometry;
    var castleGround = new THREE.Mesh(castleGroundGeometryWithOpening, castleGroundMaterial);
    castleGround.position.set(0.0, 0.2 - CASTLE_GROUND_HEIGHT / 2, 0.0);
    castleRoot.add(castleGround);

    const centralOpeningWall = new THREE.Mesh(
        new THREE.CylinderGeometry(12.5, 12.5, CASTLE_GROUND_HEIGHT + 0.4, 48, 1, true),
        new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false, side: THREE.DoubleSide })
    );
    centralOpeningWall.position.set(67.5, -CASTLE_GROUND_HEIGHT / 2, 0);
    centralOpeningWall.userData.collisionOnly = true;
    castleRoot.add(centralOpeningWall);
    walls.push(centralOpeningWall);

    const originalExternalGroundHeight = 8;
    const externalGroundHeight = 12.6;
    const externalGroundY = -CASTLE_GROUND_HEIGHT - 0.1 + originalExternalGroundHeight / 2;
    var externalGroundGeometry = new THREE.BoxGeometry(30, externalGroundHeight, 115);
    var externalGround = new THREE.Mesh(externalGroundGeometry, externalGrassMaterial);
    externalGround.position.set(0.0, externalGroundY, -100 - 115 / 2);
    applyWorldTextureCoordinates(
        externalGroundGeometry,
        externalGround.position.clone().add(new THREE.Vector3(0, CASTLE_GROUND_HEIGHT, 0)),
        12
    );
    castleRoot.add(externalGround);
    walls.push(externalGround);

    var externalGroundGeometry2 = new THREE.CylinderGeometry(35, 35, externalGroundHeight, 8, 1, false, Math.PI / 8);
    var externalGround2 = new THREE.Mesh(externalGroundGeometry2, externalGrassMaterial);
    const externalGrassEdgeZ = -300;
    const externalGround2ZRadius = 35 * Math.cos(Math.PI / 8);
    externalGround2.position.set(0.0, externalGroundY, externalGrassEdgeZ + externalGround2ZRadius);
    applyWorldTextureCoordinates(
        externalGroundGeometry2,
        externalGround2.position.clone().add(new THREE.Vector3(0, CASTLE_GROUND_HEIGHT, 0)),
        12
    );
    castleRoot.add(externalGround2);
    walls.push(externalGround2);

    const yellowBridgeHeight = 2.3;
    const yellowBridgeLength = 135 + 70 * Math.cos(Math.PI / 8) + 0.5;
    const yellowBridgeGeometry = new THREE.BoxGeometry(20, yellowBridgeHeight, yellowBridgeLength);
    const yellowBridge = new THREE.Mesh(yellowBridgeGeometry, externalPathMaterial);
    yellowBridge.position.set(0, 0.35 - yellowBridgeHeight / 2, -100 - yellowBridgeLength / 2);
    applyWorldTextureCoordinates(
        yellowBridgeGeometry,
        yellowBridge.position.clone().add(new THREE.Vector3(0, CASTLE_GROUND_HEIGHT, 0)),
        8
    );
    castleRoot.add(yellowBridge);

    const bridgeSideWall = new THREE.Mesh(new THREE.BoxGeometry(5, 30, 30), castleMaterial);
    bridgeSideWall.position.set(-12.5, -CASTLE_GROUND_HEIGHT - 0.1 + 8 + 30 / 2, -180);
    castleRoot.add(bridgeSideWall);
    walls.push(bridgeSideWall);
    //
    //end grounds


    function updateDoors(camera, cameraMode) {
        checkDoorDistance(camera, cameraMode);
        animateDoors(cameraMode);
    }

    for (const structure of externalGroundedStructures) {
        extendDownToGround(structure);
    }

    castleRoot.position.y = CASTLE_GROUND_HEIGHT;
    const torchPlacements = [
        { x: -8, y: 0.2, z: -120, flameScale: { x: 0.72, y: 2.2, z: 0.72 } },
        { x: 8, y: 0.2, z: -120, flameScale: { x: 0.72, y: 2.2, z: 0.72 } },
        { x: -55, y: 0.2, z: -45, flameScale: { x: 0.62, y: 1.8, z: 0.62 } },
        { x: -55, y: 0.2, z: 45, flameScale: { x: 0.62, y: 1.8, z: 0.62 } },
        { x: 55, y: 0.2, z: -45, flameScale: { x: 0.62, y: 1.8, z: 0.62 } },
        { x: 55, y: 0.2, z: 45, flameScale: { x: 0.62, y: 1.8, z: 0.62 } }
    ];

    for (const towerX of [-100, 100]) {
        for (const towerZ of [-100, 100]) {
            torchPlacements.push({
                x: towerX - Math.sign(towerX) * 12,
                y: 0.2,
                z: towerZ - Math.sign(towerZ) * 12,
                flameScale: { x: 0.58, y: 1.6, z: 0.58 }
            });
        }
    }

    for (let i = 0; i < 4; i++) {
        const angle = i * Math.PI / 2;
        torchPlacements.push({
            x: 67.5 + Math.cos(angle) * 23.5,
            y: 0.2,
            z: Math.sin(angle) * 23.5,
            flameScale: { x: 0.52, y: 1.4, z: 0.52 }
        });
    }

    const torches = createTorches(castleRoot, torchPlacements);

    return {
        walls,
        ramps,
        plane,
        castleGround,
        bridge: yellowBridge,
        centralPlatform: circularFloor,
        pillarCollisionObjects,
        updateDoors,
        updatePillars,
        updateTorches: torches.update,
        isCentralPlatformRaised
    };
}
