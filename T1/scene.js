import * as THREE from 'three';
import {
    initDefaultBasicLight,
    initRenderer,
    onWindowResize,
    setDefaultMaterial
} from '../libs/util/util.js';
import { CASTLE_GROUND_HEIGHT, createCastle } from './castle.js';
import { createPlayer } from './player.js';

const scene = new THREE.Scene();
const renderer = initRenderer();
const material = setDefaultMaterial();
initDefaultBasicLight(scene);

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

const clock = new THREE.Timer();
render();

function render() {
    clock.update();
    player.update(clock.getDelta());
    requestAnimationFrame(render);
    renderer.render(scene, camera);
}
