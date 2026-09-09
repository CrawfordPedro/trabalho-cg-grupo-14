import * as THREE from  'three';
import { OrbitControls } from '../build/jsm/controls/OrbitControls.js';
import {initRenderer, 
        initCamera,
        initDefaultBasicLight,
        setDefaultMaterial,
        InfoBox,
        onWindowResize,
        createGroundPlaneXZ} from "../libs/util/util.js";

let scene, renderer, camera, material, light, orbit; // Initial variables
scene = new THREE.Scene();    // Create main scene
renderer = initRenderer();    // Init a basic renderer
material = setDefaultMaterial(); // create a basic material
light = initDefaultBasicLight(scene); // Create a basic light to illuminate the scene
camera = initCamera(new THREE.Vector3(0, 15, 30)); // Init camera in this position
// 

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

orbit = new OrbitControls( camera, renderer.domElement ); // Enable mouse rotation, pan, zoom etc.

// Listen window size changes
window.addEventListener( 'resize', function(){onWindowResize(camera, renderer)}, false );

// Show axes (parameter is size of each axis)
let axesHelper = new THREE.AxesHelper( 12 );
scene.add( axesHelper );

// create the ground plane
let plane = createGroundPlaneXZ(20, 20)
scene.add(plane);




render();
function render()
{
  requestAnimationFrame(render);
  renderer.render(scene, camera) // Render scene
}