import * as THREE from 'three';
import { OrbitControls } from '../build/jsm/controls/OrbitControls.js';
import {PointerLockControls} from '../build/jsm/controls/PointerLockControls.js';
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

let doorPositionX = 0.0;
let doorPositionY = -100.0;

let scene, renderer, material, light, orbit;; // Initial variables
scene = new THREE.Scene();    // Create main scene
renderer = initRenderer();    // Init a basic renderer
material = setDefaultMaterial(); // create a basic material
light = initDefaultBasicLight(scene); // Create a basic light to illuminate the scene

const camera = new THREE.PerspectiveCamera(45, window.innerWidth / window.innerHeight, 0.1, 1000);
camera.position.set(-5, 2, -5);
camera.lookAt(new THREE.Vector3(0, 2, 0));
const raycaster = new THREE.Raycaster(
    new THREE.Vector3(),
    new THREE.Vector3(0, -1, 0).normalize(),
    0,
    2
);


//let gun = new THREE.CylinderGeometry(0.3, 0.3, 6.0, 32); // Create an empty object to hold the gun model
//function createGun(gun, material) {
//gun = new THREE.Mesh(gun, material); // Create the gun mesh
//gun.position.set(0, -0.75, -1.5); // Set the position of the gun
//gun.scale.set(0.5, 0.5, 0.5); // Set the scale of the gun
//gun.rotation.x = -Math.PI / 2; // Rotate the gun to face forward
//camera.add(gun); // Add the gun to the camera so it moves with it
//scene.add(camera); // Add the camera (with the gun) to the scene
//}

//create gun
let gun;
let muzzle;

const gunRaycaster = new THREE.Raycaster();

const cameraDirection = new THREE.Vector3();
const muzzlePosition = new THREE.Vector3();
const shotDirection = new THREE.Vector3();

const shootableObjects = [];
function createGun(geometry, material) {

    gun = new THREE.Mesh(geometry, material);

    gun.position.set(0, -0.75, -1.5);
    gun.scale.set(0.5, 0.5, 0.5);
    gun.rotation.x = -Math.PI / 2;

    muzzle = new THREE.Object3D();

    // ponta da arma
    muzzle.position.set(0, 0, -1.5);

    gun.add(muzzle);

    camera.add(gun);
    scene.add(camera);
}

const gunGeometry = new THREE.CylinderGeometry(
    0.3,
    0.3,
    6.0,
    32
);

createGun(gunGeometry, material);

//create bullets
const bullets = [];
const bulletSpeed = 100;

function createBullet(position, direction) {

    const bulletGeometry = new THREE.SphereGeometry(0.5, 8, 8);

    const bulletMaterial = new THREE.MeshBasicMaterial({
        color: 0x000000
    });

    const bullet = new THREE.Mesh(
        bulletGeometry,
        bulletMaterial
    );

    bullet.position.copy(position);

    // Guardamos a direção da bala
    bullet.userData.direction = direction.clone();

    scene.add(bullet);

    bullets.push(bullet);
}


//shoot
window.addEventListener('click', shoot);

function shoot() {

    // Não atira se o mouse não estiver capturado
    if (!controls.isLocked) return;

    // ==========================================
    // 1. Encontrar para onde a mira está olhando
    // ==========================================

    camera.getWorldDirection(cameraDirection);

    gunRaycaster.set(
        camera.position,
        cameraDirection
    );

    const targetIntersects =
        gunRaycaster.intersectObjects(
            shootableObjects,
            true
        );

    // ==========================================
    // 2. Descobrir o ponto de destino
    // ==========================================

    let target;

    if (targetIntersects.length > 0) {

        // A mira acertou algum objeto
        target = targetIntersects[0].point.clone();

        console.log(
            "Alvo:",
            targetIntersects[0].object
        );

    } else {

        // Não acertou nada.
        // Criamos um ponto 1000 unidades à frente.

        target = camera.position.clone()
            .add(
                cameraDirection.clone().multiplyScalar(1000)
            );
    }

    // ==========================================
    // 3. Posição da ponta da arma
    // ==========================================

    muzzle.getWorldPosition(muzzlePosition);

    // ==========================================
    // 4. Direção: arma -> alvo
    // ==========================================

    shotDirection
        .subVectors(target, muzzlePosition)
        .normalize();

    createBullet(muzzlePosition, shotDirection);

    // ==========================================
    // 5. Raycast real do tiro
    // ==========================================

    gunRaycaster.set(
        muzzlePosition,
        shotDirection
    );



    const shotIntersects =
        gunRaycaster.intersectObjects(
            shootableObjects,
            true
        );

    if (shotIntersects.length > 0) {

        console.log(
            "TIRO ACERTOU:",
            shotIntersects[0].object
        );

        console.log(
            "Ponto do impacto:",
            shotIntersects[0].point
        );
    }
}

function updateBullets(delta) {

    for (let i = bullets.length - 1; i >= 0; i--) {

        const bullet = bullets[i];

        bullet.position.add(
            bullet.userData.direction
                .clone()
                .multiplyScalar(bulletSpeed * delta)
        );

        // Remove a bala depois de 1000 unidades
        if (bullet.position.distanceTo(camera.position) > 1000) {

            scene.remove(bullet);

            bullet.geometry.dispose();
            bullet.material.dispose();

            bullets.splice(i, 1);
        }
    }
}

// Listen window size changes
window.addEventListener( 'resize', function(){onWindowResize(camera, renderer)}, false );
// Show text information onscreen


// Show axes (parameter is size of each axis)
var axesHelper = new THREE.AxesHelper(12);
scene.add(axesHelper);

// create the ground plane
let plane = createGroundPlaneXZ(300, 600)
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

tower = new THREE.Mesh(towerGeometry, castleMaterial);
tower.position.set(-100.0, towerGeometry.parameters.height / 2, 100.0);
scene.add(tower);

tower = new THREE.Mesh(towerGeometry, castleMaterial);
tower.position.set(100.0, towerGeometry.parameters.height / 2, -100.0);
scene.add(tower);

tower = new THREE.Mesh(towerGeometry, castleMaterial);
tower.position.set(-100.0, towerGeometry.parameters.height / 2, -100.0);
scene.add(tower);
//
//end towers

// create walls
//
var wallGeometry = new THREE.BoxGeometry(200, 60, 15);
var wall = null;

let backWall = new THREE.Mesh(wallGeometry, castleMaterial2);
backWall.position.set(0.0, wallGeometry.parameters.height / 2, 100.0);
scene.add(backWall);


let frontWallGeometry = new THREE.BoxGeometry(80, 60, 25);
let frontWallLeft = new THREE.Mesh(frontWallGeometry, castleMaterial2);
frontWallLeft.position.set(-50.0, frontWallGeometry.parameters.height / 2, -100.0);
scene.add(frontWallLeft);
let frontWallRight = new THREE.Mesh(frontWallGeometry, castleMaterial2);
frontWallRight.position.set(50.0, frontWallGeometry.parameters.height / 2, -100.0);
scene.add(frontWallRight);

let rightWall = new THREE.Mesh(wallGeometry, castleMaterial2);
rightWall.rotation.y = Math.PI / 2;
rightWall.position.set(100.0, wallGeometry.parameters.height / 2, 0.0);
scene.add(rightWall);

let leftWall = new THREE.Mesh(wallGeometry, castleMaterial2);
leftWall.rotation.y = Math.PI / 2;
leftWall.position.set(-100.0, wallGeometry.parameters.height / 2, 0.0);
scene.add(leftWall);
//
//end walls

//create side structures
//
var sideStructureGeometry = new THREE.BoxGeometry(39.5, 90, 40);
var sideStructure = new THREE.Mesh(sideStructureGeometry, castleMaterial);
sideStructure.position.set(107.5, sideStructureGeometry.parameters.height / 2, 0.0);
scene.add(sideStructure);

sideStructure = new THREE.Mesh(sideStructureGeometry, castleMaterial);
sideStructure.position.set(-107.5, sideStructureGeometry.parameters.height / 2, 0.0);
scene.add(sideStructure);

sideStructure = new THREE.Mesh(sideStructureGeometry, castleMaterial);
sideStructure.position.set(0.0, sideStructureGeometry.parameters.height / 2, 107.5);
scene.add(sideStructure);
//
//end side structures

//create front structure above door
//
var frontStructureGeometry = new THREE.BoxGeometry(20, wallGeometry.parameters.height - 20, 25);
var frontStructure = new THREE.Mesh(frontStructureGeometry, castleMaterial2);
frontStructure.position.set(0, (wallGeometry.parameters.height - 20) / 2 + 20, -100);
scene.add(frontStructure);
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
let entranceStructureGeometry2 = new THREE.BoxGeometry(20, 50, 10);
entranceStructure = new THREE.Mesh(entranceStructureGeometry2, castleMaterial);
entranceStructure.position.set(
    entranceStructureX + entranceStructureOffset,
    entranceStructureGeometry2.parameters.height / 2,
    -(entranceStructureY - entranceStructureOffset)
);
scene.add(entranceStructure);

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
entranceStructureGeometry2 = new THREE.BoxGeometry(20, 50, 10);
entranceStructure = new THREE.Mesh(entranceStructureGeometry2, castleMaterial);
entranceStructure.position.set(
    -entranceStructureX - entranceStructureOffset,
    entranceStructureGeometry2.parameters.height / 2,
    -(entranceStructureY - entranceStructureOffset)
);
scene.add(entranceStructure);

// Doors

const doorHeight = 20;
const doorWidth = 10;
const doorDepth = 2;

var doorGeometry = new THREE.BoxGeometry(doorWidth, doorHeight, doorDepth);

const doorMaterial = setDefaultMaterial("brown");

// Left door
const leftHinge = new THREE.Group();

leftHinge.position.set(
    doorPositionX + doorWidth,
    doorHeight / 2,
    doorPositionY
);

const leftDoorGeometry = doorGeometry;

const leftDoor = new THREE.Mesh(
    leftDoorGeometry,
    doorMaterial
);

leftDoor.position.set(
    -doorWidth / 2,
    0,
    - doorDepth / 2
);

leftHinge.add(leftDoor);
scene.add(leftHinge);

// Right door
const rightDoorGeometry = doorGeometry;

const rightDoor = new THREE.Mesh(
    rightDoorGeometry,
    doorMaterial
);

const rightHinge = new THREE.Group();

rightHinge.position.set(
    doorPositionX - doorWidth,
    doorHeight / 2,
    doorPositionY

);

rightDoor.position.set(
    doorWidth / 2,
    0,
    - doorDepth / 2
);

rightHinge.add(rightDoor);
scene.add(rightHinge);

const doorDetectionDistance = 30;
let doorTarget = 0;

function checkDoorDistance() {

    const doorPosition = new THREE.Vector3();

    // Get the door's position in world coordinates
    leftHinge.getWorldPosition(doorPosition);

    // Calculate distance between camera and door
    const distance = camera.position.distanceTo(doorPosition);

    if (distance < doorDetectionDistance) {
        openDoors();
    } else {
        closeDoors();
    }
}

function animate() {
    requestAnimationFrame(animate);

    checkDoorDistance();
    animateDoors();

    renderer.render(scene, camera);
}

animate();


function openDoors() {
    doorTarget = Math.PI / 2;
}

function closeDoors() {
    doorTarget = 0;
}

function animateDoors() {

    leftHinge.rotation.y +=
        (-doorTarget - leftHinge.rotation.y) * 0.1;

    rightHinge.rotation.y +=
        (doorTarget - rightHinge.rotation.y) * 0.1;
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
function createStair(width, height, depth, positionY, positionZ, stepsQuantity) {

    var stairStepGeometry, stairsStep;
    for (var i = 1; i <= stepsQuantity; i++) {
        stairStepGeometry = new THREE.BoxGeometry(width, height / stepsQuantity, depth / stepsQuantity * (stepsQuantity - i + 1));
        stairsStep = new THREE.Mesh(stairStepGeometry, castleMaterial);
        stairsStep.position.set(0.0, (positionY + (height * (i - 1) / stepsQuantity)) + (stairStepGeometry.parameters.height / 2), positionZ + (depth / stepsQuantity * (i - 1) / 2));
        scene.add(stairsStep);
    }
}

createStair(40, 40, 40, 0, 67.5, 6);
//
//end stair steps

//create grounds
//
var castleGroundGeometry = new THREE.PlaneGeometry(200, 200);
var castleGroundMaterial = setDefaultMaterial("green");
var castleGround = new THREE.Mesh(castleGroundGeometry, castleGroundMaterial);
castleGround.position.set(0.0, 0.2, 0.0);
castleGround.rotation.x = -Math.PI / 2;
scene.add(castleGround);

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

//first person camera
const controls = new PointerLockControls(camera, renderer.domElement);
controls.pointerSpeed = 1.5;

const blocker = document.getElementById('blocker');
const instructions = document.getElementById('instructions');

instructions.addEventListener('click', function () {
    controls.lock();
}, false);

controls.addEventListener('lock', function () {
    blocker.style.display = 'none';
});

controls.addEventListener('unlock', function () {
    blocker.style.display = 'block';
});

const speed = 20;
let moveForward = false;
let moveBackward = false;
let moveLeft = false;
let moveRight = false;
let moveUp = false;
let moveDown = false;

window.addEventListener('keydown', (event) => movementControls(event.keyCode, true));
window.addEventListener('keyup', (event) => movementControls(event.keyCode, false));

function movementControls(key, value) {
    switch (key) {
        case 87: // W
            moveForward = value;
            break;
        case 83: // S
            moveBackward = value;
            break;
        case 65: // A
            moveLeft = value;
            break;
        case 68: // D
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
function moveAnimate(delta) {
    raycaster.ray.origin.copy(controls.object.position);
    //const isIntersectingGround = raycaster.intersectObjects(ground).length > 0;
    //const isIntersectingRamp = raycaster.intersectObject(ramp).length > 0;

    if (moveForward) {
        controls.moveForward(speed * delta);
    }
    else if (moveBackward) {
        controls.moveForward(speed * -1 * delta);
    }

    if (moveRight) {
        controls.moveRight(speed * delta);
    }
    else if (moveLeft) {
        controls.moveRight(speed * -1 * delta);
    }

    if (moveUp && camera.position.y <= 100) {
        camera.position.y += speed * delta;
    }
    else if (moveDown) {
        camera.position.y -= speed * delta;
    }
//gravity code
   // if(!isIntersectingGround) {
   //     camera.position.y -= speed * delta;
    //}
}

const clock = new THREE.Timer();

//endfirst person camera

render();

function render()
{
   clock.update();

    const delta = clock.getDelta();

    if (controls.isLocked) {
        moveAnimate(delta);
    }

    updateBullets(delta);
    requestAnimationFrame(render);
    renderer.render(scene, camera);
}


///// ADICIONA MIRA
