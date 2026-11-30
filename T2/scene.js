import * as THREE from 'three';
import {
    initRenderer,
    onWindowResize,
} from './util.js';
import { CASTLE_GROUND_HEIGHT, createCastle } from './castle.js';
import { createPlayer } from './player.js';
import { createEnemy, ENEMY_TYPES } from './enemy.js';
import { createProjectileManager } from './enemyProjectiles.js';
import { createKeys } from './key.js';

const scene = new THREE.Scene();
const renderer = initRenderer();

//luz geral
const ambientLight = new THREE.AmbientLight("rgb(255, 255, 255)", 0.3);
ambientLight.castShadow = false;
scene.add(ambientLight);
//é dia?
let dia = true;
// Cria uma luz direcional que projeta sombras sobre todo o cenário (usada para o dia e para a noite)
function createDirectionalLight(color, intensity, shadowIntensity) {
    const light = new THREE.DirectionalLight(color, intensity);
    light.position.set(150, 500, 200);
    light.castShadow = true;
    light.shadow.intensity = shadowIntensity;
    light.shadow.mapSize.set(2048, 2048);
    light.shadow.camera.left = -900;
    light.shadow.camera.right = 900;
    light.shadow.camera.top = 900;
    light.shadow.camera.bottom = -900;
    light.shadow.camera.near = 2.0;
    light.shadow.camera.far = 1200;
    light.shadow.camera.updateProjectionMatrix();
    return light;
}
const oppositeLight = new THREE.DirectionalLight("rgb(255, 244, 220)", 0.5);
oppositeLight.position.set(-150, 500, -200);
oppositeLight.castShadow = false;
const dayLight = createDirectionalLight("rgb(255, 244, 220)", 5.0, 0.35);
const nightLight = createDirectionalLight("rgb(61, 75, 79)", 5.0, 1);
dayLight.visible = dia;
nightLight.visible = !dia;
scene.add(dayLight, nightLight, oppositeLight);

const camera = new THREE.PerspectiveCamera(45, window.innerWidth / window.innerHeight, 2.0, 1200);
camera.position.set(-5, 5.2 + CASTLE_GROUND_HEIGHT, -5);
camera.lookAt(new THREE.Vector3(-5, 5.2 + CASTLE_GROUND_HEIGHT, -4));
window.addEventListener('resize', () => onWindowResize(camera, renderer), false);

const castle = createCastle(scene);
const enemies = [];
const keys = createKeys({ scene, counterElement: document.getElementById('key-count') });
const player = createPlayer({
    scene,
    renderer,
    camera,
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

// projéteis disparados pelos inimigos
const enemyProjectiles = createProjectileManager({
    scene,
    walls: castle.walls
});

const enemySpawns = [
    { x: -70, y: 60, z: 96, type: ENEMY_TYPES.red, defeated: false },
    { x: -62, y: 0, z: 50, type: ENEMY_TYPES.blue, defeated: false },
    { x: 67.5, y: 0, z: 50, type: ENEMY_TYPES.red, defeated: false },
    { x: 0, y: 0, z: -140, type: ENEMY_TYPES.blue, defeated: false },
];

window.addEventListener('keydown', (event) => {
    if (event.code !== 'KeyK' || event.repeat) return;

    keys.toggleAll(enemySpawns.length);
});

// Cria os inimigos que ainda não foram derrotados, nas posições de enemySpawns
function spawnEnemies() {
    for (const spawn of enemySpawns) {
        if (spawn.defeated) continue;

        enemies.push(createEnemy({
            scene,
            walls: castle.walls,
            grounds: [castle.plane, castle.castleGround, castle.bridge, castle.centralPlatform, ...castle.ramps, ...castle.walls],
            position: new THREE.Vector3(spawn.x, spawn.y + 0.2 + CASTLE_GROUND_HEIGHT, spawn.z),
            type: spawn.type,
            projectiles: enemyProjectiles,
            onDeath: (position) => {
                spawn.defeated = true;
                keys.spawn(position);
            }
        }));
    }
}

// Remove todos os inimigos e os projéteis que eles deixaram no ar
function removeEnemies() {
    for (const enemy of enemies) enemy.remove();
    enemies.length = 0;
    enemyProjectiles.clear();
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
    if (obj.isMesh && !obj.userData.collisionOnly) {
        obj.castShadow = true;
        obj.receiveShadow = true;
    }
});

const clock = new THREE.Timer();
render();

// Laço principal: atualiza player, inimigos, projéteis, chaves e pilares, e desenha a cena
function render() {
    clock.update();
    const delta = clock.getDelta();
    player.update(delta);
    if (player.isActive()) {
        for (const enemy of enemies) enemy.update(delta, camera.position);
        enemyProjectiles.update(delta, camera.position);
        keys.update(delta, camera.position);
        castle.updatePillars(camera.position, keys.consume, delta);
    }
    requestAnimationFrame(render);
    renderer.render(scene, camera);
}
