import * as THREE from 'three';
import { createGroundPlaneXZ, setDefaultMaterial } from '../libs/util/util.js';

export const CASTLE_GROUND_HEIGHT = 3;

export function createCastle(scene) {
    const walls = [];
    const ramps = [];

    // Show axes (parameter is size of each axis)
    var axesHelper = new THREE.AxesHelper(12);
    scene.add(axesHelper);

    // create the ground plane
    let plane = createGroundPlaneXZ(400, 600)
    scene.add(plane);

    const castleRoot = new THREE.Group();
    scene.add(castleRoot);

    //castle materials
    var castleMaterial = setDefaultMaterial("gray");
    var castleMaterial2 = setDefaultMaterial("lightgray");

    function createWallTeeth(position, length, wallDepth, wallTop, rotationY = 0, teethQuantity = null, depthSide = 1, innerTeethToRemove = 0, innerToothAtPositiveEnd = true, longitudinalOffset = 0) {
        const toothWidth = 8;
        const toothHeight = 8;
        const toothDepth = wallDepth / 2;
        const depthOffset = wallDepth / 4;
        const gap = 8;
        const quantity = teethQuantity ?? Math.max(1, Math.floor(length / (toothWidth + gap)));
        const toothGeometry = new THREE.BoxGeometry(toothWidth, toothHeight, toothDepth);

        for (let i = 0; i < quantity; i++) {
            const isInnerTooth = innerToothAtPositiveEnd
                ? i >= quantity - innerTeethToRemove
                : i < innerTeethToRemove;
            if (isInnerTooth) continue;

            const offset = (i - (quantity - 1) / 2) * (length / quantity) + longitudinalOffset;
            const tooth = new THREE.Mesh(toothGeometry, castleMaterial2);
            tooth.position.set(
                position.x + Math.cos(rotationY) * offset + Math.sin(rotationY) * depthOffset * depthSide,
                wallTop + toothHeight / 2,
                position.z - Math.sin(rotationY) * offset + Math.cos(rotationY) * depthOffset * depthSide
            );
            tooth.rotation.y = rotationY;
            castleRoot.add(tooth);
            walls.push(tooth);
        }
    }

    function createTowerTeeth(position, radius, towerTop, teethQuantity = 12) {
        const toothWidth = 7;
        const toothHeight = 8;
        const toothDepth = 8;
        const toothGeometry = new THREE.BoxGeometry(toothWidth, toothHeight, toothDepth);

        for (let i = 0; i < teethQuantity; i++) {
            const angle = (i / teethQuantity) * Math.PI * 2;
            const tooth = new THREE.Mesh(toothGeometry, castleMaterial);
            tooth.position.set(
                position.x + Math.cos(angle) * radius,
                towerTop + toothHeight / 2,
                position.z + Math.sin(angle) * radius
            );
            tooth.rotation.y = Math.PI / 2 - angle;
            castleRoot.add(tooth);
            walls.push(tooth);
        }
    }

    // create towers
    //
    var towerGeometry = new THREE.CylinderGeometry(25, 25, 90, 32);
    var tower = new THREE.Mesh(towerGeometry, castleMaterial);
    tower.position.set(100.0, towerGeometry.parameters.height / 2, 100.0);
    castleRoot.add(tower);
    walls.push(tower);
    createTowerTeeth(tower.position, towerGeometry.parameters.radiusTop, towerGeometry.parameters.height);

    tower = new THREE.Mesh(towerGeometry, castleMaterial);
    tower.position.set(-100.0, towerGeometry.parameters.height / 2, 100.0);
    castleRoot.add(tower);
    walls.push(tower);
    createTowerTeeth(tower.position, towerGeometry.parameters.radiusTop, towerGeometry.parameters.height);

    tower = new THREE.Mesh(towerGeometry, castleMaterial);
    tower.position.set(100.0, towerGeometry.parameters.height / 2, -100.0);
    castleRoot.add(tower);
    walls.push(tower);
    createTowerTeeth(tower.position, towerGeometry.parameters.radiusTop, towerGeometry.parameters.height);

    tower = new THREE.Mesh(towerGeometry, castleMaterial);
    tower.position.set(-100.0, towerGeometry.parameters.height / 2, -100.0);
    castleRoot.add(tower);
    walls.push(tower);
    createTowerTeeth(tower.position, towerGeometry.parameters.radiusTop, towerGeometry.parameters.height);
    //
    //end towers

    // create walls
    //
    var wallGeometry = new THREE.BoxGeometry(200, 60, 15);
    var rightWallGeometry = new THREE.BoxGeometry(100, 60, 15);
    var rightWallGeometry2 = new THREE.BoxGeometry(50, 60, 10);
    var rightWallGeometry3 = new THREE.BoxGeometry(25, 60, 10);

    let backWall = new THREE.Mesh(wallGeometry, castleMaterial2);
    backWall.position.set(0.0, wallGeometry.parameters.height / 2, 100.0);
    castleRoot.add(backWall);
    walls.push(backWall);
    createWallTeeth(backWall.position, wallGeometry.parameters.width, wallGeometry.parameters.depth, wallGeometry.parameters.height);

    let frontWallGeometry = new THREE.BoxGeometry(80, 60, 25);
    let frontWallLeft = new THREE.Mesh(frontWallGeometry, castleMaterial2);
    frontWallLeft.position.set(-50.0, frontWallGeometry.parameters.height / 2, -100.0);
    castleRoot.add(frontWallLeft);
    walls.push(frontWallLeft);
    createWallTeeth(frontWallLeft.position, frontWallGeometry.parameters.width, frontWallGeometry.parameters.depth, frontWallGeometry.parameters.height, 0, null, -1, 2, true, 6);

    let frontWallRight = new THREE.Mesh(frontWallGeometry, castleMaterial2);
    frontWallRight.position.set(50.0, frontWallGeometry.parameters.height / 2, -100.0);
    castleRoot.add(frontWallRight);
    walls.push(frontWallRight);
    createWallTeeth(frontWallRight.position, frontWallGeometry.parameters.width, frontWallGeometry.parameters.depth, frontWallGeometry.parameters.height, 0, null, -1, 2, false, -6);

    let leftWalls = new THREE.Mesh(wallGeometry, castleMaterial2);
    leftWalls.rotation.y = Math.PI / 2;
    leftWalls.position.set(-100.0, wallGeometry.parameters.height / 2, 0.0);
    castleRoot.add(leftWalls);
    walls.push(leftWalls);
    createWallTeeth(leftWalls.position, wallGeometry.parameters.width, wallGeometry.parameters.depth, wallGeometry.parameters.height, leftWalls.rotation.y, null, -1);

    let rightWall = new THREE.Mesh(rightWallGeometry, castleMaterial2);
    rightWall.rotation.y = Math.PI / 2;
    rightWall.position.set(100.0, wallGeometry.parameters.height / 2, 50.0);
    castleRoot.add(rightWall);
    walls.push(rightWall);
    createWallTeeth(rightWall.position, rightWallGeometry.parameters.width, rightWallGeometry.parameters.depth, rightWallGeometry.parameters.height, rightWall.rotation.y);

    let rightWall2 = new THREE.Mesh(rightWallGeometry2, castleMaterial2);
    rightWall2.rotation.y = Math.PI / 2;
    rightWall2.position.set(110.0, wallGeometry.parameters.height / 2, -40.0);
    castleRoot.add(rightWall2);
    walls.push(rightWall2);
    createWallTeeth(rightWall2.position, rightWallGeometry2.parameters.width, rightWallGeometry2.parameters.depth, rightWallGeometry2.parameters.height, rightWall2.rotation.y);

    let rightWall3 = new THREE.Mesh(rightWallGeometry3, castleMaterial2);
    rightWall3.rotation.y = Math.PI / 2;
    rightWall3.position.set(100.0, wallGeometry.parameters.height / 2, -65.0);
    castleRoot.add(rightWall3);
    walls.push(rightWall3);
    createWallTeeth(rightWall3.position, rightWallGeometry3.parameters.width, rightWallGeometry3.parameters.depth, rightWallGeometry3.parameters.height, rightWall3.rotation.y);

    //create side structures
    //
    var sideStructureGeometry = new THREE.BoxGeometry(39.5, 90, 40);
    var sideStructure = new THREE.Mesh(sideStructureGeometry, castleMaterial);
    sideStructure.position.set(107.5, sideStructureGeometry.parameters.height / 2, 0.0);
    castleRoot.add(sideStructure);
    walls.push(sideStructure);

    sideStructure = new THREE.Mesh(sideStructureGeometry, castleMaterial);
    sideStructure.position.set(-107.5, sideStructureGeometry.parameters.height / 2, 0.0);
    castleRoot.add(sideStructure);
    walls.push(sideStructure);

    sideStructure = new THREE.Mesh(sideStructureGeometry, castleMaterial);
    sideStructure.position.set(0.0, sideStructureGeometry.parameters.height / 2, 107.5);
    castleRoot.add(sideStructure);
    walls.push(sideStructure);
    //
    //end side structures

    //create front structure above door
    //
    var frontStructureGeometry = new THREE.BoxGeometry(20, wallGeometry.parameters.height - 20, 25);
    var frontStructure = new THREE.Mesh(frontStructureGeometry, castleMaterial2);
    frontStructure.position.set(0, (wallGeometry.parameters.height - 20) / 2 + 20, -100);
    castleRoot.add(frontStructure);
    walls.push(frontStructure);
    //
    //end front structure

    //create entrance structures
    //
    var entranceStructureGeometry = new THREE.BoxGeometry(15, 90, 15);
    let entranceStructure = new THREE.Mesh(entranceStructureGeometry, castleMaterial);
    entranceStructure.position.set(17.5, entranceStructureGeometry.parameters.height / 2, -120);
    castleRoot.add(entranceStructure);
    walls.push(entranceStructure);

    let entranceStructureGeometry2 = new THREE.BoxGeometry(20, 90, 10);
    entranceStructure = new THREE.Mesh(entranceStructureGeometry2, castleMaterial);
    entranceStructure.position.set(20, entranceStructureGeometry2.parameters.height / 2, -117.5);
    castleRoot.add(entranceStructure);
    walls.push(entranceStructure);

    entranceStructureGeometry = new THREE.BoxGeometry(15, 90, 15);
    entranceStructure = new THREE.Mesh(entranceStructureGeometry, castleMaterial);
    entranceStructure.position.set(-17.5, entranceStructureGeometry.parameters.height / 2, -120);
    castleRoot.add(entranceStructure);
    walls.push(entranceStructure);

    entranceStructureGeometry2 = new THREE.BoxGeometry(20, 90, 10);
    entranceStructure = new THREE.Mesh(entranceStructureGeometry2, castleMaterial);
    entranceStructure.position.set(-20, entranceStructureGeometry2.parameters.height / 2, -117.5);
    castleRoot.add(entranceStructure);
    walls.push(entranceStructure);

    entranceStructureGeometry = new THREE.BoxGeometry(40, 70, 15);
    entranceStructure = new THREE.Mesh(entranceStructureGeometry, castleMaterial);
    entranceStructure.position.set(0, entranceStructureGeometry.parameters.height / 2 + 20, -120);
    castleRoot.add(entranceStructure);
    walls.push(entranceStructure);

    entranceStructureGeometry2 = new THREE.BoxGeometry(70, 30, 25);
    entranceStructure = new THREE.Mesh(entranceStructureGeometry2, castleMaterial);
    entranceStructure.position.set(0, entranceStructureGeometry2.parameters.height / 2 + 60, -100);
    castleRoot.add(entranceStructure);
    walls.push(entranceStructure);
    //
    //end entrance structures

    //Doors

    const doorHeight = 20;
    const doorWidth = 10;
    const doorDepth = 2;

    var doorGeometry = new THREE.BoxGeometry(doorWidth, doorHeight, doorDepth);

    const doorMaterial = setDefaultMaterial("brown");

    const doorSets = [];

    function createDoorSet(position, rotationY = 0) {
        const doorSet = new THREE.Group();
        doorSet.position.copy(position);
        doorSet.rotation.y = rotationY;

        const leftHinge = new THREE.Group();
        leftHinge.position.set(doorWidth, doorHeight / 2, 0);

        const leftDoor = new THREE.Mesh(doorGeometry, doorMaterial);
        leftDoor.position.set(-doorWidth / 2, 0, -doorDepth / 2);
        leftHinge.add(leftDoor);

        const rightHinge = new THREE.Group();
        rightHinge.position.set(-doorWidth, doorHeight / 2, 0);

        const rightDoor = new THREE.Mesh(doorGeometry, doorMaterial);
        rightDoor.position.set(doorWidth / 2, 0, -doorDepth / 2);
        rightHinge.add(rightDoor);

        doorSet.add(leftHinge, rightHinge);
        castleRoot.add(doorSet);
        walls.push(doorSet);

        const result = { doorSet, leftHinge, rightHinge, target: 0 };
        doorSets.push(result);
        return result;
    }

    createDoorSet(new THREE.Vector3(0, 0, -100));

    const doorDetectionDistance = 30;

    function checkDoorDistance(camera, cameraMode) {
        if (cameraMode !== "firstPerson") return;

        for (const doorSet of doorSets) {
            const doorPosition = new THREE.Vector3();
            doorSet.doorSet.getWorldPosition(doorPosition);
            const distance = camera.position.distanceTo(doorPosition);
            doorSet.target = distance < doorDetectionDistance ? THREE.MathUtils.degToRad(85) : 0;
        }
    }


    function animateDoors(cameraMode) {
        if (cameraMode !== "firstPerson") return;

        for (const doorSet of doorSets) {
            doorSet.leftHinge.rotation.y +=
                (-doorSet.target - doorSet.leftHinge.rotation.y) * 0.1;

            doorSet.rightHinge.rotation.y +=
                (doorSet.target - doorSet.rightHinge.rotation.y) * 0.1;
        }
    }

    //
    //end doors

    //create exit structure
    //
    var exitStructureGeometry = new THREE.BoxGeometry(39.5, 70, 10);
    var exitStructure = new THREE.Mesh(exitStructureGeometry, castleMaterial);
    exitStructure.position.set(0.0, exitStructureGeometry.parameters.height / 2 + 20, -82.5);
    castleRoot.add(exitStructure);

    var pilarStructureGeometry = new THREE.BoxGeometry(10, 20, 10);
    var pilarStructure = new THREE.Mesh(pilarStructureGeometry, castleMaterial);
    pilarStructure.position.set(-15, pilarStructureGeometry.parameters.height / 2, -82.5);
    castleRoot.add(pilarStructure);
    walls.push(pilarStructure);

    pilarStructureGeometry = new THREE.BoxGeometry(10, 20, 10);
    pilarStructure = new THREE.Mesh(pilarStructureGeometry, castleMaterial);
    pilarStructure.position.set(15, pilarStructureGeometry.parameters.height / 2, -82.5);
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
        const rampThickness = 0.5;
        const rampNormalLength = Math.sqrt(rampDepth * rampDepth + height * height);
        const thicknessOffsetY = rampThickness * rampDepth / rampNormalLength;
        const thicknessOffsetZ = rampThickness * height / rampNormalLength;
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
        rampGeometry.setAttribute(
            'position',
            new THREE.BufferAttribute(rampVertices, 3)
        );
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

    var roomCeilingGeometry = new THREE.BoxGeometry(75, 10, 200);
    var roomCeilingRight = new THREE.Mesh(roomCeilingGeometry, castleMaterial2);
    roomCeilingRight.position.set(67.5, roomSideWallGeometry.parameters.height - roomCeilingGeometry.parameters.height / 2, 0);
    castleRoot.add(roomCeilingRight);
    walls.push(roomCeilingRight);

    createStair(30, 20, 20, 50, roomSideWallGeometry.parameters.height, 82.5, 0, 15);
    createStair(30, 20, 20, 50, roomSideWallGeometry.parameters.height, -77.5, 180, 15);

    var roomCeilingLeft = new THREE.Mesh(roomCeilingGeometry, castleMaterial2);
    roomCeilingLeft.position.set(-67.5, roomSideWallGeometry.parameters.height - roomCeilingGeometry.parameters.height / 2, 0);
    castleRoot.add(roomCeilingLeft);
    walls.push(roomCeilingLeft);

    createStair(30, 20, 20, -50, roomSideWallGeometry.parameters.height, 82.5, 0, 15);
    createStair(30, 20, 20, -50, roomSideWallGeometry.parameters.height, -77.5, 180, 15);
    //
    //end rooms

    //create grounds
    //
    var castelGroundGeometry = new THREE.BoxGeometry(210, CASTLE_GROUND_HEIGHT, 200);
    var castelGroundMaterial = setDefaultMaterial("green");
    var castelGround = new THREE.Mesh(castelGroundGeometry, castelGroundMaterial);
    castelGround.position.set(0.0, 0.2 - CASTLE_GROUND_HEIGHT / 2, 0.0);
    castleRoot.add(castelGround);

    var externalGroundGeometry = new THREE.PlaneGeometry(30, 135);
    var externalGroundMaterial = setDefaultMaterial("brown");
    var externalGround = new THREE.Mesh(externalGroundGeometry, externalGroundMaterial);
    externalGround.position.set(0.0, 0.2, -100 - externalGroundGeometry.parameters.height / 2);
    externalGround.rotation.x = -Math.PI / 2;
    castleRoot.add(externalGround);

    var externalGroundGeometry2 = new THREE.CircleGeometry(35, 8);
    var externalGround2 = new THREE.Mesh(externalGroundGeometry2, externalGroundMaterial);
    externalGround2.position.set(0.0, 0.2, -197.5 - externalGroundGeometry.parameters.height / 2);
    externalGround2.rotation.x = -Math.PI / 2;
    externalGround2.rotation.z = Math.PI / 8;
    castleRoot.add(externalGround2);
    //
    //end grounds


    function updateDoors(camera, cameraMode) {
        checkDoorDistance(camera, cameraMode);
        animateDoors(cameraMode);
    }

    castleRoot.position.y = CASTLE_GROUND_HEIGHT;

    return { walls, ramps, plane, castelGround, updateDoors };
}
