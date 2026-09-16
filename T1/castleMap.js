import * as THREE from 'three';
import { OrbitControls } from '../build/jsm/controls/OrbitControls.js';
import { PointerLockControls } from '../build/jsm/controls/PointerLockControls.js';
import {
    initRenderer,
    initCamera,
    initDefaultBasicLight,
    setDefaultMaterial,
    InfoBox,
    SecondaryBox,
    onWindowResize,
    createGroundPlaneXZ
} from "../libs/util/util.js";

let scene, renderer, material, light, orbit; // Initial variables
const walls = [];

const ramps = [];
const stairs = [];
const stairRaycaster = new THREE.Raycaster();
const stairRayOrigin = new THREE.Vector3();

const playerHeight = 2;


let cameraMode = "firstPerson"; // "firstPerson" ou "orbit"


scene = new THREE.Scene();    // Create main scene
renderer = initRenderer();    // Init a basic renderer
material = setDefaultMaterial(); // create a basic material
light = initDefaultBasicLight(scene); // Create a basic light to illuminate the scene

const camera = new THREE.PerspectiveCamera(45, window.innerWidth / window.innerHeight, 0.1, 1000);
camera.position.set(-5, 2, -5);
camera.lookAt(new THREE.Vector3(0, 2, 0));
const raycaster = new THREE.Raycaster(new THREE.Vector3(), new THREE.Vector3(0, -1, 0).normalize(), 0, 2);

// Listen window size changes
window.addEventListener('resize', function () { onWindowResize(camera, renderer) }, false);
// Show text information onscreen


// Show axes (parameter is size of each axis)
var axesHelper = new THREE.AxesHelper(12);
scene.add(axesHelper);

// create the ground plane
let plane = createGroundPlaneXZ(400, 600)
scene.add(plane);

//castle materials
var castleMaterial = setDefaultMaterial("gray");
var castleMaterial2 = setDefaultMaterial("lightgray");

// create towers
//
var towerGeometry = new THREE.CylinderGeometry(25, 25, 90, 32);
var tower = new THREE.Mesh(towerGeometry, castleMaterial);
tower.position.set(100.0, towerGeometry.parameters.height / 2, 100.0);
scene.add(tower);
walls.push(tower);

tower = new THREE.Mesh(towerGeometry, castleMaterial);
tower.position.set(-100.0, towerGeometry.parameters.height / 2, 100.0);
scene.add(tower);
walls.push(tower);

tower = new THREE.Mesh(towerGeometry, castleMaterial);
tower.position.set(100.0, towerGeometry.parameters.height / 2, -100.0);
scene.add(tower);
walls.push(tower);

tower = new THREE.Mesh(towerGeometry, castleMaterial);
tower.position.set(-100.0, towerGeometry.parameters.height / 2, -100.0);
scene.add(tower);
walls.push(tower);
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
scene.add(backWall);
walls.push(backWall);

let frontWallGeometry = new THREE.BoxGeometry(80, 60, 25);
let frontWallLeft = new THREE.Mesh(frontWallGeometry, castleMaterial2);
frontWallLeft.position.set(-50.0, frontWallGeometry.parameters.height / 2, -100.0);
scene.add(frontWallLeft);
walls.push(frontWallLeft);
let frontWallRight = new THREE.Mesh(frontWallGeometry, castleMaterial2);
frontWallRight.position.set(50.0, frontWallGeometry.parameters.height / 2, -100.0);
scene.add(frontWallRight);
walls.push(frontWallRight);

let leftWalls = new THREE.Mesh(wallGeometry, castleMaterial2);
leftWalls.rotation.y = Math.PI / 2;
leftWalls.position.set(-100.0, wallGeometry.parameters.height / 2, 0.0);
// let bbWall = new THREE.Box3().setFromObject(leftWalls);
// let bbHelper1 = createBBHelper(bbWall, 'white')
scene.add(leftWalls);
walls.push(leftWalls);

let rightWall = new THREE.Mesh(rightWallGeometry, castleMaterial2);
rightWall.rotation.y = Math.PI / 2;
rightWall.position.set(100.0, wallGeometry.parameters.height / 2, 50.0);
scene.add(rightWall);
walls.push(rightWall);

let rightWall2 = new THREE.Mesh(rightWallGeometry2, castleMaterial2);
rightWall2.rotation.y = Math.PI / 2;
rightWall2.position.set(110.0, wallGeometry.parameters.height / 2, -40.0);
scene.add(rightWall2);
walls.push(rightWall2);

let rightWall3 = new THREE.Mesh(rightWallGeometry3, castleMaterial2);
rightWall3.rotation.y = Math.PI / 2;
rightWall3.position.set(100.0, wallGeometry.parameters.height / 2, -65.0);
scene.add(rightWall3);
walls.push(rightWall3);

// function createBBHelper(bb, color) {
//     // Create a bounding box helper
//     let helper = new THREE.Box3Helper(bb, color);
//     scene.add(helper);
//     return helper;
// }
//
//end walls

//create side structures
//
var sideStructureGeometry = new THREE.BoxGeometry(39.5, 90, 40);
var sideStructure = new THREE.Mesh(sideStructureGeometry, castleMaterial);
sideStructure.position.set(107.5, sideStructureGeometry.parameters.height / 2, 0.0);
scene.add(sideStructure);
walls.push(sideStructure);

sideStructure = new THREE.Mesh(sideStructureGeometry, castleMaterial);
sideStructure.position.set(-107.5, sideStructureGeometry.parameters.height / 2, 0.0);
scene.add(sideStructure);
walls.push(sideStructure);

sideStructure = new THREE.Mesh(sideStructureGeometry, castleMaterial);
sideStructure.position.set(0.0, sideStructureGeometry.parameters.height / 2, 107.5);
scene.add(sideStructure);
walls.push(sideStructure);
//
//end side structures

//create front structure above door
//
var frontStructureGeometry = new THREE.BoxGeometry(20, wallGeometry.parameters.height - 20, 25);
var frontStructure = new THREE.Mesh(frontStructureGeometry, castleMaterial2);
frontStructure.position.set(0, (wallGeometry.parameters.height - 20) / 2 + 20, -100);
scene.add(frontStructure);
walls.push(frontStructure);
//
//end front structure

//create entrance structures
//
let entranceStructureX = 25;
let entranceStructureY = 120;
let entranceStructureOffset = 2.5;
var entranceStructureGeometry = new THREE.BoxGeometry(15, 50, 15);
let entranceStructure = new THREE.Mesh(entranceStructureGeometry, castleMaterial);
entranceStructure.position.set(
    entranceStructureX,
    entranceStructureGeometry.parameters.height / 2,
    -entranceStructureY
);
scene.add(entranceStructure);
walls.push(entranceStructure);
let entranceStructureGeometry2 = new THREE.BoxGeometry(20, 50, 10);
entranceStructure = new THREE.Mesh(entranceStructureGeometry2, castleMaterial);
entranceStructure.position.set(
    entranceStructureX + entranceStructureOffset,
    entranceStructureGeometry2.parameters.height / 2,
    -(entranceStructureY - entranceStructureOffset)
);
scene.add(entranceStructure);
walls.push(entranceStructure);

entranceStructureX = 25;
entranceStructureY = 120;
entranceStructureOffset = 2.5;
entranceStructureGeometry = new THREE.BoxGeometry(15, 50, 15);
entranceStructure = new THREE.Mesh(entranceStructureGeometry, castleMaterial);
entranceStructure.position.set(
    -entranceStructureX,
    entranceStructureGeometry.parameters.height / 2,
    -entranceStructureY
);
scene.add(entranceStructure);
walls.push(entranceStructure);
entranceStructureGeometry2 = new THREE.BoxGeometry(20, 50, 10);
entranceStructure = new THREE.Mesh(entranceStructureGeometry2, castleMaterial);
entranceStructure.position.set(
    -entranceStructureX - entranceStructureOffset,
    entranceStructureGeometry2.parameters.height / 2,
    -(entranceStructureY - entranceStructureOffset)
);
scene.add(entranceStructure);
walls.push(entranceStructure);

// Doors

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
    scene.add(doorSet);
    walls.push(doorSet);

    const result = { doorSet, leftHinge, rightHinge, target: 0 };
    doorSets.push(result);
    return result;
}

createDoorSet(new THREE.Vector3(0, 0, -100));

const doorDetectionDistance = 30;

function checkDoorDistance() {
    if (cameraMode !== "firstPerson") return;

    for (const doorSet of doorSets) {
        const doorPosition = new THREE.Vector3();
        doorSet.doorSet.getWorldPosition(doorPosition);
        const distance = camera.position.distanceTo(doorPosition);
        doorSet.target = distance < doorDetectionDistance ? Math.PI / 2 : 0;
    }
}

function animate() {
    requestAnimationFrame(animate);

    checkDoorDistance();
    animateDoors();

    renderer.render(scene, camera);
}

animate();

function animateDoors() {
    if (cameraMode !== "firstPerson") return;

    for (const doorSet of doorSets) {
        doorSet.leftHinge.rotation.y +=
            (-doorSet.target - doorSet.leftHinge.rotation.y) * 0.1;

        doorSet.rightHinge.rotation.y +=
            (doorSet.target - doorSet.rightHinge.rotation.y) * 0.1;
    }
}

//
//end entrance structures

//create exit structure
//
var exitStructureGeometry = new THREE.BoxGeometry(40, 90, 10);
var exitStructure = new THREE.Mesh(exitStructureGeometry, castleMaterial);
exitStructure.position.set(0.0, exitStructureGeometry.parameters.height / 2, -82.5);
// scene.add(exitStructure);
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
        scene.add(stairsStep);
        stairs.push(stairsStep);

    }

    const rampWidth = angle == 90 || angle == 270 ? depth : width;
    const rampDepth = angle == 90 || angle == 270 ? width + width / stepsQuantity : depth;
    const rampVertices = new Float32Array([
        -rampWidth / 2, 0, 0,
        rampWidth / 2, 0, 0,
        -rampWidth / 2, height, rampDepth,
        rampWidth / 2, height, rampDepth
    ]);
    const rampGeometry = new THREE.BufferGeometry();
    rampGeometry.setAttribute(
        'position',
        new THREE.BufferAttribute(rampVertices, 3)
    );
    rampGeometry.setIndex([
        0, 1, 2,
        1, 3, 2
    ]);
    rampGeometry.computeVertexNormals();

    const ramp = new THREE.Mesh(rampGeometry, castleMaterial);
    ramp.visible = false;
    ramp.rotation.y = THREE.MathUtils.degToRad(angle);
    ramp.rotation.x = Math.PI;

    if (angle == 0 || angle == 360) {
        ramp.position.set(positionX, positionY + height, positionZ + depth / 2 - depth / stepsQuantity);
    } else if (angle == 90) {
        ramp.position.set(positionX + width / 2, positionY + height / 2, positionZ);
    } else if (angle == 180) {
        ramp.position.set(positionX, positionY + height / 2, positionZ - depth / 2);
    } else if (angle == 270) {
        ramp.position.set(positionX - width / 2, positionY, positionZ);
    }

    scene.add(ramp);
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
scene.add(roomSideWallRight1);
walls.push(roomSideWallRight1);

var roomSideWallRight2 = new THREE.Mesh(roomSideWallGeometry, castleMaterial2);
roomSideWallRight2.position.set(27.25, roomSideWallGeometry.parameters.height / 2, 55);
scene.add(roomSideWallRight2);
walls.push(roomSideWallRight2);

var roomSideWallRightTop = new THREE.Mesh(new THREE.BoxGeometry(15, 20, 20), castleMaterial2);
roomSideWallRightTop.position.set(27.25, roomSideWallGeometry.parameters.height - 10, 0);
scene.add(roomSideWallRightTop);
walls.push(roomSideWallRightTop);

var roomSideWallLeft1 = new THREE.Mesh(roomSideWallGeometry, castleMaterial2);
roomSideWallLeft1.position.set(-27.25, roomSideWallGeometry.parameters.height / 2, -55);
scene.add(roomSideWallLeft1);
walls.push(roomSideWallLeft1);

var roomSideWallLeft2 = new THREE.Mesh(roomSideWallGeometry, castleMaterial2);
roomSideWallLeft2.position.set(-27.25, roomSideWallGeometry.parameters.height / 2, 55);
scene.add(roomSideWallLeft2);
walls.push(roomSideWallLeft2);

var roomSideWallLeftTop = new THREE.Mesh(new THREE.BoxGeometry(15, 20, 20), castleMaterial2);
roomSideWallLeftTop.position.set(-27.25, roomSideWallGeometry.parameters.height - 10, 0);
scene.add(roomSideWallLeftTop);
walls.push(roomSideWallLeftTop);

createDoorSet(new THREE.Vector3(27.25, 0, 0), -Math.PI / 2);
createDoorSet(new THREE.Vector3(-27.25, 0, 0), Math.PI / 2);

var roomCeilingGeometry = new THREE.BoxGeometry(75, 10, 200);
var roomCeilingRight = new THREE.Mesh(roomCeilingGeometry, castleMaterial2);
roomCeilingRight.position.set(67.5, roomSideWallGeometry.parameters.height - roomCeilingGeometry.parameters.height / 2, 0);
scene.add(roomCeilingRight);
walls.push(roomCeilingRight);

createStair(30, 20, 20, 50, roomSideWallGeometry.parameters.height, 82.5, 0, 15);
createStair(30, 20, 20, 50, roomSideWallGeometry.parameters.height, -77.5, 180, 15);

var roomCeilingLeft = new THREE.Mesh(roomCeilingGeometry, castleMaterial2);
roomCeilingLeft.position.set(-67.5, roomSideWallGeometry.parameters.height - roomCeilingGeometry.parameters.height / 2, 0);
scene.add(roomCeilingLeft);
walls.push(roomCeilingLeft);

createStair(30, 20, 20, -50, roomSideWallGeometry.parameters.height, 82.5, 0, 15);
createStair(30, 20, 20, -50, roomSideWallGeometry.parameters.height, -77.5, 180, 15);
//
//end rooms

//create grounds
//
var castelGroundGeometry = new THREE.PlaneGeometry(210, 200);
var castelGroundMaterial = setDefaultMaterial("green");
var castelGround = new THREE.Mesh(castelGroundGeometry, castelGroundMaterial);
castelGround.position.set(0.0, 0.2, 0.0);
castelGround.rotation.x = -Math.PI / 2;
scene.add(castelGround);

var externalGroundGeometry = new THREE.PlaneGeometry(30, 135);
var externalGroundMaterial = setDefaultMaterial("brown");
var externalGround = new THREE.Mesh(externalGroundGeometry, externalGroundMaterial);
externalGround.position.set(0.0, 0.2, -100 - externalGroundGeometry.parameters.height / 2);
externalGround.rotation.x = -Math.PI / 2;
scene.add(externalGround);

var externalGroundGeometry2 = new THREE.CircleGeometry(35, 8);
var externalGround2 = new THREE.Mesh(externalGroundGeometry2, externalGroundMaterial);
externalGround2.position.set(0.0, 0.2, -197.5 - externalGroundGeometry.parameters.height / 2);
externalGround2.rotation.x = -Math.PI / 2;
externalGround2.rotation.z = Math.PI / 8;
scene.add(externalGround2);
//
//end grounds

//create gun
let gun;
let pontaDaArma;

const gunRaycaster = new THREE.Raycaster();

const cameraDirection = new THREE.Vector3();
const pontaDaArmaPosition = new THREE.Vector3();

function createGun(geometry, material) {

    gun = new THREE.Mesh(geometry, material);

    gun.position.set(0, -0.75, -1.5);
    gun.scale.set(0.5, 0.5, 0.5);
    gun.rotation.x = -Math.PI / 2;

    pontaDaArma = new THREE.Object3D();

    // ponta da arma
    pontaDaArma.position.set(0, 8, -1.5);

    gun.add(pontaDaArma);

    camera.add(gun);
    scene.add(camera);
}

const gunGeometry = new THREE.CylinderGeometry(0.3, 0.3, 6.0, 32);

createGun(gunGeometry, material);

//create bullets
const bullets = [];
const bulletSpeed = 100;

const bulletRaycaster = new THREE.Raycaster();
const bulletDirection = new THREE.Vector3();

function createBullet(position, direction) {

    const bulletGeometry = new THREE.SphereGeometry(0.5, 8, 8);

    const bulletMaterial = new THREE.MeshBasicMaterial({
        color: 0x000000
    });

    const bullet = new THREE.Mesh(bulletGeometry, bulletMaterial);

    bullet.position.copy(position);
    bullet.userData.direction = direction.clone().normalize();
    bullet.userData.active = true;

    scene.add(bullet);

    bullets.push(bullet);
}

//shoot
window.addEventListener('click', shoot); renderer.domElement.addEventListener('click', function () {

    if (gamePaused) return;
    // Se estiver em primeira pessoa e o Pointer Lock
    // ainda não estiver ativo, captura o mouse.
    if (cameraMode === "firstPerson" && !controls.isLocked) {
        controls.lock();
        return;
    }
    // Se já estiver em primeira pessoa com o mouse capturado,
    // o clique dispara.
    if (cameraMode === "firstPerson" && controls.isLocked) {
        shoot();
    }
});

function shoot() {
    //não atira na câmera orbital
    if (cameraMode !== "firstPerson") return;
    // ==========================================
    //  Posição da ponta da arma
    // ==========================================
    pontaDaArma.getWorldPosition(pontaDaArmaPosition);
    // ==========================================
    //  Direção: arma -> alvo
    // ==========================================
    const shotDirection = camera.getWorldDirection(cameraDirection);
    shotDirection.y += 0.02;
    createBullet(pontaDaArmaPosition, shotDirection);
}

function updateBullets(delta) {

    for (let i = bullets.length - 1; i >= 0; i--) {

        const bullet = bullets[i];

        if (!bullet.userData.active) {
            continue;
        }

        bulletDirection.copy(bullet.userData.direction);

        const movementDistance = bulletSpeed * delta;

        // Verifica colisões no caminho que a bala percorrerá
        bulletRaycaster.set(
            bullet.position,
            bulletDirection
        );

        bulletRaycaster.far = movementDistance + 0.5;

        const intersections = bulletRaycaster.intersectObjects(walls, true);

        if (intersections.length > 0) {

            const collision = intersections[0];

            // Posiciona a bala no ponto da colisão
            bullet.position.copy(collision.point);

            // Remove a bala da cena
            scene.remove(bullet);

            // Libera os recursos utilizados pela bala
            bullet.geometry.dispose();
            bullet.material.dispose();

            // Remove a bala do array
            bullets.splice(i, 1);

            // Passa para a próxima bala
            continue;
        }

        // Move a bala caso não tenha colidido
        bullet.position.addScaledVector(
            bulletDirection,
            movementDistance
        );

        // Remove a bala depois de percorrer 1000 unidades
        if (bullet.position.distanceTo(camera.position) > 1000) {

            scene.remove(bullet);

            bullet.geometry.dispose();
            bullet.material.dispose();

            bullets.splice(i, 1);
        }
    }
}

//end guns #peaceOnEarth

//first person camera
const controls = new PointerLockControls(camera, renderer.domElement);
controls.pointerSpeed = 1.5;

//orbit camera configuration
orbit = new OrbitControls(camera, renderer.domElement);

orbit.enabled = false;

orbit.minDistance = 5;
orbit.maxDistance = 50;

// Mouse
orbit.enableRotate = true;
orbit.enableZoom = true;
orbit.enablePan = false;

// Suavização
orbit.enableDamping = true;
orbit.dampingFactor = 0.08;

const playerPosition = new THREE.Vector3(); //cria posição virtual do jogador
const orbitTarget = new THREE.Vector3(); //ponto para onde a câmera orbital olha
const firstPersonPosition = new THREE.Vector3();
const firstPersonQuaternion = new THREE.Quaternion();
const orbitOffset = new THREE.Vector3();
const orbitDirection = new THREE.Vector3();
const orbitRaycaster = new THREE.Raycaster();
let orbitTheta = 0;
let orbitPhi = Math.PI / 3;
let orbitDistance = 15;

function updateOrbitCamera() {
    orbitOffset.setFromSphericalCoords(
        orbitDistance,
        orbitPhi,
        orbitTheta
    );

    orbitDirection.copy(orbitOffset).normalize();
    orbitRaycaster.set(orbitTarget, orbitDirection);

    const collision = orbitRaycaster.intersectObjects(walls, true)[0];
    const safeDistance = collision
        ? Math.max(0.5, collision.distance - 0.5)
        : orbitDistance;

    camera.position.copy(orbitTarget)
        .addScaledVector(orbitDirection, Math.min(orbitDistance, safeDistance));
    camera.lookAt(orbitTarget);
}

//Função para a troca de câmera
function toggleCamera() {
    if (cameraMode === "firstPerson") {
        switchToOrbit();
    } else {
        switchToFirstPerson();
    }
}

//CAMERA ORBITAL
function switchToOrbit() {

    cameraMode = "orbit";
    renderer.domElement.style.cursor = "none";
    document.body.style.cursor = "none";

    // Esconde a arma
    gun.visible = false;

    // Guarda o estado exato da câmera em primeira pessoa
    firstPersonPosition.copy(camera.position);
    firstPersonQuaternion.copy(camera.quaternion);
    playerPosition.copy(camera.position);

    // Define o centro da órbita
    orbitTarget.copy(playerPosition);

    // Define o centro da órbita
    orbit.target.copy(orbitTarget);

    orbitOffset.set(10, 6, 10);
    orbitDistance = orbitOffset.length();
    orbitTheta = Math.atan2(orbitOffset.x, orbitOffset.z);
    orbitPhi = Math.acos(orbitOffset.y / orbitDistance);
    updateOrbitCamera();

    orbit.enabled = false;
    controls.enabled = false;

    // Mantém o mouse preso no centro, mas deixa o controle manual da órbita
    if (!controls.isLocked) {
        controls.lock();
    }

    // Garante que o blocker não apareça
    blocker.style.display = "none";
}


//CAMERA PRIMEIRA PESSOA
function switchToFirstPerson() {

    cameraMode = "firstPerson";
    renderer.domElement.style.cursor = "auto";
    document.body.style.cursor = "auto";
    controls.enabled = true;

    // Desliga OrbitControls
    orbit.enabled = false;

    // Arma volta
    gun.visible = true;

    camera.position.copy(firstPersonPosition);
    camera.quaternion.copy(firstPersonQuaternion);

    blocker.style.display = "none";
    controls.lock();

}

window.addEventListener("mousemove", (event) => {
    if (cameraMode !== "orbit") return;

    orbitTheta -= event.movementX * 0.005;
    orbitPhi -= event.movementY * 0.005;
    orbitPhi = THREE.MathUtils.clamp(orbitPhi, 0.15, Math.PI / 2 - 0.05);

    updateOrbitCamera();
});

window.addEventListener("wheel", (event) => {
    if (cameraMode !== "orbit" || gamePaused) return;

    event.preventDefault();
    orbitDistance = THREE.MathUtils.clamp(
        orbitDistance + event.deltaY * 0.02,
        orbit.minDistance,
        orbit.maxDistance
    );
    updateOrbitCamera();
}, { passive: false });


const blocker = document.getElementById('blocker');
const instructions = document.getElementById('instructions');
let gamePaused = false;

instructions.addEventListener('click', function () {
    gamePaused = false;
    blocker.style.display = 'none';
    renderer.domElement.style.cursor = cameraMode === 'orbit' ? 'none' : 'auto';
    document.body.style.cursor = cameraMode === 'orbit' ? 'none' : 'auto';
    controls.lock();
}, false);

window.addEventListener('keydown', (event) => {
    if (event.key !== 'Escape') return;

    gamePaused = true;
    moveForward = false;
    moveBackward = false;
    moveLeft = false;
    moveRight = false;
    moveUp = false;
    moveDown = false;
    renderer.domElement.style.cursor = 'auto';
    document.body.style.cursor = 'auto';
    blocker.style.display = 'flex';

    if (controls.isLocked) {
        controls.unlock();
    }
});

controls.addEventListener('lock', function () {
    blocker.style.display = 'none';
});

const speed = 20;
const collisionRadius = 1.5;
let moveForward = false;
let moveBackward = false;
let moveLeft = false;
let moveRight = false;
let moveUp = false;
let moveDown = false;

window.addEventListener('keydown', (event) => {
    movementControls(event.keyCode, true);

    if (event.keyCode >= 37 && event.keyCode <= 40) {
        event.preventDefault();
    }
});
window.addEventListener('keyup', (event) => movementControls(event.keyCode, false));

function movementControls(key, value) {
    switch (key) {
        case 87: // W
        case 38: // Seta para cima
            moveForward = value;
            break;
        case 83: // S
        case 40: // Seta para baixo
            moveBackward = value;
            break;
        case 65: // A
        case 37: // Seta para esquerda
            moveLeft = value;
            break;
        case 68: // D
        case 39: // Seta para direita
            moveRight = value;
            break;
        case 32:
            moveUp = value;
            break;
        case 16:
            moveDown = value;
            break;
    }
}

//Cria tecla pra trocar de câmera
window.addEventListener("keydown", (event) => {

    if (event.key.toLowerCase() === "c") {
        toggleCamera();
    }

});

//Animação e movimento para ambas as câmeras
function moveAnimate(delta) {

    if (gamePaused) return;

    if (cameraMode === "firstPerson") {

        // ============================
        // PRIMEIRA PESSOA
        // ============================
        raycaster.ray.origin.copy(controls.object.position);
        const isIntersectingGround = raycaster.intersectObjects([plane, castelGround]).length > 0;
        const isIntersectingWalls = raycaster.intersectObjects(walls).length > 0;
        const isIntersectingRamp = raycaster.intersectObjects(ramps).length > 0;

        const forward = new THREE.Vector3();
        const right = new THREE.Vector3();
        camera.getWorldDirection(forward);
        forward.y = 0;
        forward.normalize();

        right.crossVectors(new THREE.Vector3(0, 1, 0), forward).normalize();

        const desiredMove = new THREE.Vector3();
        if ((moveForward && moveRight) || (moveForward && moveLeft)) desiredMove.addScaledVector(forward, speed / 2 * delta);
        else if (moveForward) desiredMove.addScaledVector(forward, speed * delta);

        if ((moveBackward && moveRight) || (moveBackward && moveLeft)) desiredMove.addScaledVector(forward, -speed / 2 * delta);
        else if (moveBackward) desiredMove.addScaledVector(forward, -speed * delta);

        if (moveRight) desiredMove.addScaledVector(right, -speed * delta);
        if (moveLeft) desiredMove.addScaledVector(right, speed * delta);

        if (desiredMove.lengthSq() > 0) {
            const wallHit = new THREE.Raycaster(
                camera.position.clone(),
                desiredMove.clone().normalize(),
                0,
                collisionRadius + desiredMove.length() + 0.25
            ).intersectObjects(walls, false)[0];

            if (!wallHit) {
                camera.position.add(desiredMove);
            } else {
                const wallNormal = wallHit.face.normal.clone().transformDirection(wallHit.object.matrixWorld).normalize();
                const horizontalNormal = wallNormal.clone().setY(0).normalize();
                const wallTangent = new THREE.Vector3().crossVectors(new THREE.Vector3(0, 1, 0), horizontalNormal).normalize();

                if (wallTangent.lengthSq() > 0) {
                    const slideDir = wallTangent.dot(desiredMove.clone().setY(0)) >= 0 ? wallTangent : wallTangent.clone().multiplyScalar(-1);
                    const slideVector = slideDir.multiplyScalar(desiredMove.length());
                    const slideHit = new THREE.Raycaster(
                        camera.position.clone(),
                        slideVector.clone().normalize(),
                        0,
                        collisionRadius + slideVector.length() + 0.25
                    ).intersectObjects(walls, false)[0];

                    if (!slideHit) {
                        camera.position.add(slideVector);
                    }
                }
            }
        }
        //impede ao infinito e além
        if (moveUp && camera.position.y <= 100) {
            camera.position.y += speed * delta;
        }
        else if (moveDown) {
            camera.position.y -= speed * delta;
        }
        // Gravidade e escadas
        const groundHeight = getGroundHeight(camera.position);

        if (groundHeight !== null) {

            const targetHeight = groundHeight + playerHeight;

            // Ajusta a altura do personagem para acompanhar
            // os degraus e o chão
            if (camera.position.y < targetHeight) {
                camera.position.y = targetHeight;
            } else if (camera.position.y > targetHeight + 0.1) {
                camera.position.y -= speed / 2 * delta;
            }

        } else {

            // Gravidade normal
            if (camera.position.y > 0.5) {
                camera.position.y -= speed / 2 * delta;
            }
        }
    }
}

const clock = new THREE.Timer();

//endfirst person camera

render();

function render() {
    clock.update();

    const delta = clock.getDelta();

    if (!gamePaused) {
        moveAnimate(delta);
        updateBullets(delta);
    }
    requestAnimationFrame(render);
    renderer.render(scene, camera);
}



//função para calcular a altura da rampa
function getRampHeight(position) {

    for (const ramp of ramps) {

        // Converte a posição do jogador para o espaço local da rampa
        const localPosition = ramp.worldToLocal(
            position.clone()
        );

        // Verifica se o jogador está dentro dos limites da rampa
        const width = 39.5 / 2;
        const depth = 40 / 2;

        if (
            Math.abs(localPosition.x) <= width &&
            Math.abs(localPosition.z) <= depth
        ) {

            // Calcula a altura proporcional à posição na rampa
            const height = localPosition.z / depth;

            return ramp.position.y + height;
        }
    }

    return null;
}

//Essa função verifica se o personagem está sobre algum degrau e retorna a altura do topo dele.
function getGroundHeight(position) {

    // O raio começa bem acima do personagem
    stairRayOrigin.set(
        position.x,
        position.y + 10,
        position.z
    );

    stairRaycaster.set(
        stairRayOrigin,
        new THREE.Vector3(0, -1, 0)
    );

    stairRaycaster.far = 100;

    // Verifica o chão e os degraus
    const surfaces = [
        plane,
        castelGround,
        ...stairs
    ];

    const intersections = stairRaycaster.intersectObjects(surfaces, false);

    if (intersections.length > 0) {
        return intersections[0].point.y;
    }

    return null;
}