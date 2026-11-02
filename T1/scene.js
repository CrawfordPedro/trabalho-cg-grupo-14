import * as THREE from 'three';
import {
    initRenderer,
    onWindowResize,
} from '../libs/util/util.js';
import { CASTLE_GROUND_HEIGHT, createCastle } from './castle.js';
import { createPlayer } from './player.js';

const scene = new THREE.Scene();
const renderer = initRenderer();
const material = new THREE.MeshLambertMaterial({ color: "rgb(255, 1, 1)" });

//luz geral
let ambientColor = "rgb(255, 255, 255)";
let ambientLight = new THREE.AmbientLight(ambientColor, 0.3);
    ambientLight.castShadow = false;
scene.add(ambientLight);
//é dia?
let dia = true;
//luz direcional dia
if(dia){
let lightPosition = new THREE.Vector3(150, 500, 200);
let lightColor = "rgb(255, 244, 220)";
let directionalLight = new THREE.DirectionalLight(lightColor, 5.0);
    directionalLight.position.copy(lightPosition);
    directionalLight.castShadow = true;
    directionalLight.shadow.intensity = 0.35;
    directionalLight.shadow.mapSize.set(2048, 2048);
    directionalLight.shadow.camera.left = -300;
    directionalLight.shadow.camera.right = 300;
    directionalLight.shadow.camera.top = 300;
    directionalLight.shadow.camera.bottom = -300;
    directionalLight.shadow.camera.near = 0.5;
    directionalLight.shadow.camera.far = 600;
    directionalLight.shadow.camera.updateProjectionMatrix();
scene.add(directionalLight);
}
else{
//luz direcional noite
let moonLightPosition = new THREE.Vector3(150, 500, 200);
let moonLightColor = "rgb(61, 75, 79)";
let directionalMoonLight = new THREE.DirectionalLight(moonLightColor, 6.0);
    directionalMoonLight.position.copy(moonLightPosition);
    directionalMoonLight.castShadow = true;
    directionalMoonLight.shadow.intensity = 1;
    directionalMoonLight.shadow.mapSize.set(2048, 2048);
    directionalMoonLight.shadow.camera.left = -300;
    directionalMoonLight.shadow.camera.right = 300;
    directionalMoonLight.shadow.camera.top = 300;
    directionalMoonLight.shadow.camera.bottom = -300;
    directionalMoonLight.shadow.camera.near = 0.5;
    directionalMoonLight.shadow.camera.far = 600;
    directionalMoonLight.shadow.camera.updateProjectionMatrix();
scene.add(directionalMoonLight);
}

const camera = new THREE.PerspectiveCamera(45, window.innerWidth / window.innerHeight, 0.5, 1000);
camera.position.set(-5, 5 + CASTLE_GROUND_HEIGHT, -5);
camera.lookAt(new THREE.Vector3(0, 5 + CASTLE_GROUND_HEIGHT, 0));
window.addEventListener('resize', () => onWindowResize(camera, renderer), false);

const castle = createCastle(scene);
const player = createPlayer({
    scene,
    renderer,
    camera,
    material,
    walls: castle.walls,
    ramps: castle.ramps,
    plane: castle.plane,
    castleGround: castle.castleGround,
    bridge: castle.bridge,
    updateDoors: castle.updateDoors
});

scene.traverse((obj) => {
    if (obj.isMesh) {
        obj.castShadow = true;
        obj.receiveShadow = true;
    }
});

const clock = new THREE.Timer();
render();

function render() {
    clock.update();
    player.update(clock.getDelta());
    requestAnimationFrame(render);
    renderer.render(scene, camera);
}
