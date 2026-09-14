import * as THREE from 'three';
import { OrbitControls } from '../build/jsm/controls/OrbitControls.js';
import KeyboardState from '../libs/util/KeyboardState.js';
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

let scene, renderer, camera, material, light, orbit;; // Initial variables
scene = new THREE.Scene();    // Create main scene
renderer = initRenderer();    // Init a basic renderer
camera = initCamera(new THREE.Vector3(doorPositionX, 10, doorPositionY - 40)); // Init camera in this position
material = setDefaultMaterial(); // create a basic material
light = initDefaultBasicLight(scene); // Create a basic light to illuminate the scene
orbit = new OrbitControls(camera, renderer.domElement); // Enable mouse rotation, pan, zoom etc.

// Listen window size changes
window.addEventListener('resize', function () { onWindowResize(camera, renderer) }, false);

// Show text information onscreen
showInformation();

// To use the keyboard
var keyboard = new KeyboardState();

// Show axes (parameter is size of each axis)
var axesHelper = new THREE.AxesHelper(12);
scene.add(axesHelper);

// create the ground plane
let plane = createGroundPlaneXZ(300, 600)
scene.add(plane);

// create a cube
var cubeGeometry = new THREE.BoxGeometry(4, 4, 4);
var cube = new THREE.Mesh(cubeGeometry, material);
// position the cube
cube.position.set(0.0, 2.0, 0.0);
// add the cube to the scene
scene.add(cube);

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

var cubeAxesHelper = new THREE.AxesHelper(9);
cube.add(cubeAxesHelper);

var positionMessage = new SecondaryBox("");
positionMessage.changeStyle("rgba(0,0,0,0)", "lightgray", "16px", "ubuntu")

render();

function keyboardUpdate() {
    keyboard.update();
    if (keyboard.pressed("left")) cube.translateX(-0.3);
    if (keyboard.pressed("right")) cube.translateX(0.3);
    if (keyboard.pressed("up")) cube.translateY(0.3);
    if (keyboard.pressed("down")) cube.translateY(-0.3);
    if (keyboard.pressed("pageup")) cube.translateZ(0.3);
    if (keyboard.pressed("pagedown")) cube.translateZ(-0.3);

    let angle = THREE.MathUtils.degToRad(10);
    if (keyboard.pressed("A")) cube.rotateY(angle);
    if (keyboard.pressed("D")) cube.rotateY(-angle);

    if (keyboard.pressed("W")) {
        scale += .1;
        cube.scale.set(scale, scale, scale);
    }
    if (keyboard.pressed("S")) {
        scale -= .1;
        cube.scale.set(scale, scale, scale);
    }
    updatePositionMessage();
}

function updatePositionMessage() {
    var str = "POS {" + cube.position.x.toFixed(1) + ", " + cube.position.y.toFixed(1) + ", " + cube.position.z.toFixed(1) + "} " +
        "| SCL {" + cube.scale.x.toFixed(1) + ", " + cube.scale.y.toFixed(1) + ", " + cube.scale.z.toFixed(1) + "} " +
        "| ROT {" + cube.rotation.x.toFixed(1) + ", " + cube.rotation.y.toFixed(1) + ", " + cube.rotation.z.toFixed(1) + "}";
    positionMessage.changeMessage(str);
}


function showInformation() {
    // Use this to show information onscreen
    var controls = new InfoBox();
    controls.add("Geometric Transformation");
    controls.addParagraph();
    controls.add("Use keyboard arrows to move the cube in XY.");
    controls.add("Press Page Up or Page down to move the cube over the Z axis");
    controls.add("Press 'A' and 'D' to rotate.");
    controls.add("Press 'W' and 'S' to change scale");
    controls.show();
}

function render() {
    keyboardUpdate();
    requestAnimationFrame(render); // Show events
    renderer.render(scene, camera) // Render scene
}
