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
const raycaster = new THREE.Raycaster(new THREE.Vector3(), new THREE.Vector3(0, -1, 0).normalize(), 0, 2);


let gun = new THREE.CylinderGeometry(0.3, 0.3, 6.0, 32); // Create an empty object to hold the gun model
function createGun(gun, material) {
gun = new THREE.Mesh(gun, material); // Create the gun mesh
gun.position.set(0, -0.75, -1.5); // Set the position of the gun
gun.scale.set(0.5, 0.5, 0.5); // Set the scale of the gun
gun.rotation.x = -Math.PI / 2; // Rotate the gun to face forward
camera.add(gun); // Add the gun to the camera so it moves with it
scene.add(camera); // Add the camera (with the gun) to the scene
}

createGun(gun, material); // Call the function to create the gun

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
var castleMaterial = new THREE.MeshBasicMaterial({ color: 0x484D50 });
var castleMaterial2 = new THREE.MeshBasicMaterial({ color: 0x808080 });

// create towers
//
var towerGeometry = new THREE.CylinderGeometry(25, 25, 50, 32);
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
var wallGeometry = new THREE.BoxGeometry(200, 30, 25);
var wall = null;

let backWall = new THREE.Mesh(wallGeometry, castleMaterial2);
backWall.position.set(0.0, wallGeometry.parameters.height / 2, 100.0);
scene.add(backWall);


let frontWallGeometry = new THREE.BoxGeometry(80, 30, 25);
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
var sideStructureGeometry = new THREE.BoxGeometry(40, 50, 40);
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
var frontStructureGeometry = new THREE.BoxGeometry(20,  wallGeometry.parameters.height - 20, 25);
var frontStructure = new THREE.Mesh(frontStructureGeometry, castleMaterial2);
frontStructure.position.set(0,(wallGeometry.parameters.height - 20)/2 + 20,-100);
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

const doorMaterial = new THREE.MeshStandardMaterial({
    color: 0x8B4513
});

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
var exitStructureGeometry = new THREE.BoxGeometry(40, 50, 10);
var exitStructure = new THREE.Mesh(exitStructureGeometry, castleMaterial);
exitStructure.position.set(0.0, exitStructureGeometry.parameters.height / 2, -82.5);
//scene.add(exitStructure);
//
//end exit structure

//create stair steps
//
var stairsStepsGeometry = new THREE.BoxGeometry(40, 10, 10);
var stairsStep = new THREE.Mesh(stairsStepsGeometry, castleMaterial);
stairsStep.position.set(0.0, stairsStepsGeometry.parameters.height / 2 + 30, 82.5);
scene.add(stairsStep);

stairsStepsGeometry = new THREE.BoxGeometry(40, 10, 20);
stairsStep = new THREE.Mesh(stairsStepsGeometry, castleMaterial);
stairsStep.position.set(0.0, stairsStepsGeometry.parameters.height / 2 + 20, 77.5);
scene.add(stairsStep);

stairsStepsGeometry = new THREE.BoxGeometry(40, 10, 30);
stairsStep = new THREE.Mesh(stairsStepsGeometry, castleMaterial);
stairsStep.position.set(0.0, stairsStepsGeometry.parameters.height / 2 + 10, 72.5);
scene.add(stairsStep);

stairsStepsGeometry = new THREE.BoxGeometry(40, 10, 40);
stairsStep = new THREE.Mesh(stairsStepsGeometry, castleMaterial);
stairsStep.position.set(0.0, stairsStepsGeometry.parameters.height / 2, 67.5);
scene.add(stairsStep);
//
//end stair steps

//create grounds
//
var castleGroundGeometry = new THREE.BoxGeometry(200, 0, 200);
var castleGroundMaterial = new THREE.MeshBasicMaterial({ color: 0x00A86B });
var castleGround = new THREE.Mesh(castleGroundGeometry, castleGroundMaterial);
castleGround.position.set(0.0, 0.0, 0.0);
scene.add(castleGround);

var externalGroundGeometry = new THREE.BoxGeometry(30, 0, 100);
var externalGroundMaterial = new THREE.MeshBasicMaterial({ color: 0x8B4513 });
var externalGround = new THREE.Mesh(externalGroundGeometry, externalGroundMaterial);
externalGround.position.set(0.0, 0.0, -122.5 - externalGroundGeometry.parameters.depth / 2);
scene.add(externalGround);

var externalGroundGeometry2 = new THREE.CircleGeometry(35, 8);
var externalGroundMaterial2 = new THREE.MeshBasicMaterial({ color: 0x8B4513 });
var externalGround2 = new THREE.Mesh(externalGroundGeometry2, externalGroundMaterial2);
externalGround2.position.set(0.0, 0.0, -197.5 - externalGroundGeometry.parameters.depth / 2);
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

    if (controls.isLocked) {
        moveAnimate(clock.getDelta());
    }

    requestAnimationFrame(render); // Show events
    renderer.render(scene, camera); // Render scene
}
