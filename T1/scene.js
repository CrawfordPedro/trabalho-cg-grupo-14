import * as THREE from 'three';
import {
    initRenderer,
    onWindowResize,
} from '../libs/util/util.js';
import { CASTLE_GROUND_HEIGHT, createCastle } from './castle.js';
import { createPlayer } from './player.js';
import { createEnemy, ENEMY_TYPES } from './enemy.js';
import { createKeys } from './key.js';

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
function createDirectionalLight(color, intensity, shadowIntensity) {
    const light = new THREE.DirectionalLight(color, intensity);
    light.position.set(150, 500, 200);
    light.castShadow = true;
    light.shadow.intensity = shadowIntensity;
    light.shadow.mapSize.set(2048, 2048);
    light.shadow.camera.left = -300;
    light.shadow.camera.right = 300;
    light.shadow.camera.top = 300;
    light.shadow.camera.bottom = -300;
    light.shadow.camera.near = 0.5;
    light.shadow.camera.far = 600;
    light.shadow.camera.updateProjectionMatrix();
    return light;
}

const dayLight = createDirectionalLight("rgb(255, 244, 220)", 5.0, 0.35);
const nightLight = createDirectionalLight("rgb(61, 75, 79)", 6.0, 1);
dayLight.visible = dia;
nightLight.visible = !dia;
scene.add(dayLight, nightLight);

const camera = new THREE.PerspectiveCamera(45, window.innerWidth / window.innerHeight, 0.5, 1000);
camera.position.set(-5, 5.2 + CASTLE_GROUND_HEIGHT, -5);
camera.lookAt(new THREE.Vector3(-5, 5.2 + CASTLE_GROUND_HEIGHT, -4));
window.addEventListener('resize', () => onWindowResize(camera, renderer), false);

const castle = createCastle(scene);
// Preenchido mais abaixo; o jogador usa para detectar acertos dos virotes
const enemies = [];
// Chaves deixadas pelos inimigos; a tecla K alterna temporariamente o contador.
const keys = createKeys({ scene, counterElement: document.getElementById('key-count') });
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
    centralPlatform: castle.centralPlatform,
    pillarCollisionObjects: castle.pillarCollisionObjects,
    updateDoors: castle.updateDoors,
    enemies
});

//inimigos: duas variações (vermelho com 3 de vida, azul com 5)
// y é a altura do chão onde o inimigo nasce, relativa ao chão do castelo
const WALL_TOP = 60;
const enemySpawns = [
    // em cima da muralha do fundo (passarela entre as ameias e o pátio)
    { x: -70, y: WALL_TOP, z: 96, type: ENEMY_TYPES.red },
    // sala da esquerda
    // { x: -62, y: 0, z: -50, type: ENEMY_TYPES.red },
    { x: -62, y: 0, z: 50, type: ENEMY_TYPES.blue },
    // sala da direita (fora do piso circular do centro)
    // { x: 67.5, y: 0, z: -50, type: ENEMY_TYPES.blue },
    { x: 67.5, y: 0, z: 50, type: ENEMY_TYPES.red },
    // na frente do castelo, sobre a ponte amarela
    { x: 0, y: 0, z: -140, type: ENEMY_TYPES.blue },
];

window.addEventListener('keydown', (event) => {
    if (event.code !== 'KeyK' || event.repeat) return;

    keys.toggleAll(enemySpawns.length);
});

function spawnEnemies() {
    for (const spawn of enemySpawns) {
        enemies.push(createEnemy({
            scene,
            walls: castle.walls,
            grounds: [castle.plane, castle.castleGround, castle.bridge, castle.centralPlatform, ...castle.ramps, ...castle.walls],
            position: new THREE.Vector3(spawn.x, spawn.y + 0.2 + CASTLE_GROUND_HEIGHT, spawn.z),
            type: spawn.type,
            onDeath: (position) => keys.spawn(position)
        }));
    }
}

function removeEnemies() {
    for (const enemy of enemies) enemy.remove();
    enemies.length = 0;
}

window.addEventListener('keydown', (event) => {
    if (event.code !== 'KeyH' || event.repeat) return;

    dia = !dia;
    dayLight.visible = dia;
    nightLight.visible = !dia;

    if (dia) removeEnemies();
    else spawnEnemies();
});

if (!dia) {
    spawnEnemies();
}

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
    const delta = clock.getDelta();
    player.update(delta);
    if (player.isActive()) {
        for (const enemy of enemies) enemy.update(delta, camera.position);
        keys.update(delta, camera.position);
        castle.updatePillars(camera.position, keys.consume, delta);
    }
    requestAnimationFrame(render);
    renderer.render(scene, camera);
}
