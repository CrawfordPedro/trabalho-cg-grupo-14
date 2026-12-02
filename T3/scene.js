import * as THREE from 'three';
import {
    initRenderer,
    onWindowResize,
} from './util.js';
import { CASTLE_GROUND_HEIGHT, createCastle } from './castle.js';
import { createPlayer } from './player.js';
import { createEnemy, ENEMY_TYPES } from './enemy.js';
import { createKeys } from './key.js';

const scene = new THREE.Scene();
const renderer = initRenderer();

//luz geral
const ambientLight = new THREE.AmbientLight("rgb(255, 255, 255)", 0.3);
ambientLight.castShadow = false;
scene.add(ambientLight);
//é dia?
let dia = true;
let skyDayFactor = 1;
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

function createAnimatedSky() {
    const geometry = new THREE.SphereGeometry(950, 24, 12);
    const material = new THREE.ShaderMaterial({
        side: THREE.BackSide,
        depthWrite: false,
        uniforms: {
            uDayFactor: { value: 1 },
            uTime: { value: 0 },
        },
        vertexShader: `
            varying vec3 vPosition;
            void main() {
                vPosition = position;
                gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
            }
        `,
        fragmentShader: `
            uniform float uDayFactor;
            uniform float uTime;
            varying vec3 vPosition;

            float hash(vec3 p) {
                p = fract(p * 0.3183099 + 0.1);
                p *= 17.0;
                return fract(p.x * p.y * p.z * (p.x + p.y + p.z));
            }

            void main() {
                vec3 dir = normalize(vPosition);
                float horizon = smoothstep(-0.18, 0.42, dir.y);
                vec3 dayBottom = vec3(0.72, 0.86, 1.0);
                vec3 dayTop = vec3(0.05, 0.28, 0.68);
                vec3 nightBottom = vec3(0.025, 0.035, 0.12);
                vec3 nightTop = vec3(0.002, 0.008, 0.035);
                vec3 daySky = mix(dayBottom, dayTop, horizon);
                vec3 nightSky = mix(nightBottom, nightTop, horizon);
                vec3 color = mix(nightSky, daySky, uDayFactor);

                vec2 cloudUv = vec2(atan(dir.z, dir.x), asin(dir.y));
                float clouds = sin(cloudUv.x * 5.0 + uTime * 0.025) *
                               sin(cloudUv.y * 9.0 - uTime * 0.015);
                clouds = smoothstep(0.18, 0.8, clouds) * 0.22 * uDayFactor;
                color = mix(color, vec3(1.0), clouds);

                float stars = step(0.992, hash(floor(dir * 260.0)));
                stars *= smoothstep(0.15, 0.8, dir.y) * (1.0 - uDayFactor);
                color += stars * 0.8;
                gl_FragColor = vec4(color, 1.0);
            }
        `,
    });
    const sky = new THREE.Mesh(geometry, material);
    sky.name = 'AnimatedSkyDayNight';
    scene.add(sky);
    return sky;
}

const sky = createAnimatedSky();

function createMoatWater() {
    const geometry = new THREE.RingGeometry(128, 310, 32);
    const water = new THREE.Mesh(geometry, new THREE.ShaderMaterial({
        side: THREE.DoubleSide,
        transparent: true,
        uniforms: {
            uTime: { value: 0 },
        },
        vertexShader: `
            uniform float uTime;
            varying vec2 vUv;
            void main() {
                vUv = uv;
                vec3 p = position;
                p.z += sin(p.x * 0.08 + uTime) * 0.35;
                p.z += cos(p.y * 0.07 - uTime * 0.8) * 0.25;
                gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
            }
        `,
        fragmentShader: `
            uniform float uTime;
            varying vec2 vUv;
            void main() {
                float ripple = sin((vUv.x + vUv.y) * 70.0 - uTime * 2.0);
                ripple = ripple * 0.5 + 0.5;
                vec3 deep = vec3(0.02, 0.20, 0.29);
                vec3 surface = vec3(0.18, 0.58, 0.68);
                vec3 color = mix(deep, surface, ripple * 0.35);
                gl_FragColor = vec4(color, 0.88);
            }
        `,
    }));
    water.rotation.x = -Math.PI / 2;
    water.position.y = 9.4;
    water.name = 'AnimatedMoatWater';
    scene.add(water);
    return water;
}

const water = createMoatWater();

const camera = new THREE.PerspectiveCamera(45, window.innerWidth / window.innerHeight, 2.0, 1200);
camera.position.set(-5, 5.2 + CASTLE_GROUND_HEIGHT, -5);
camera.lookAt(new THREE.Vector3(-5, 5.2 + CASTLE_GROUND_HEIGHT, -4));
window.addEventListener('resize', () => onWindowResize(camera, renderer), false);

const castle = createCastle(scene);
const torchFires = [];
let fireUpdateAccumulator = 0;

function createTorch(position) {
    const torch = new THREE.Group();
    torch.position.copy(position);

    const pole = new THREE.Mesh(
        new THREE.CylinderGeometry(0.12, 0.16, 2.4, 10),
        new THREE.MeshStandardMaterial({ color: 0x3d2412, roughness: 0.95 })
    );
    pole.position.y = 1.2;
    pole.castShadow = true;
    torch.add(pole);

    const bracket = new THREE.Mesh(
        new THREE.TorusGeometry(0.22, 0.035, 8, 16),
        new THREE.MeshStandardMaterial({ color: 0x303030, metalness: 0.75, roughness: 0.35 })
    );
    bracket.position.y = 2.35;
    bracket.rotation.x = Math.PI / 2;
    torch.add(bracket);

    const fire = new THREE.Mesh(
        new THREE.ConeGeometry(0.32, 0.9, 8, 1, true),
        new THREE.ShaderMaterial({
            transparent: true,
            side: THREE.DoubleSide,
            depthWrite: false,
            uniforms: { uTime: { value: 0 } },
            vertexShader: `
                uniform float uTime;
                varying vec2 vUv;
                void main() {
                    vUv = uv;
                    vec3 p = position;
                    p.xz *= 1.0 + sin(uTime * 8.0 + p.y * 5.0) * 0.08;
                    gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
                }
            `,
            fragmentShader: `
                uniform float uTime;
                varying vec2 vUv;
                void main() {
                    float y = vUv.y;
                    vec3 orange = vec3(1.0, 0.35, 0.05);
                    vec3 yellow = vec3(1.0, 0.95, 0.45);
                    vec3 color = mix(orange, yellow, smoothstep(0.15, 0.8, y));
                    float flicker = 0.82 + 0.18 * sin(uTime * 10.0);
                    gl_FragColor = vec4(color * flicker, 0.9 * (1.0 - y * 0.25));
                }
            `,
        })
    );
    fire.name = 'LightweightTorchFire';
    fire.position.y = 2.85;
    torch.add(fire);

    const flameLight = new THREE.PointLight(0xff7a24, 10, 10, 2);
    flameLight.position.y = 2.9;
    flameLight.castShadow = false;
    torch.add(flameLight);

    scene.add(torch);
    torchFires.push(fire);
}

const torchPositions = [
    [-58, 11, 35], [58, 11, 35], [-58, 11, -35], [58, 11, -35],
    [-100, 100, 100], [100, 100, 100], [-100, 100, -100], [100, 100, -100],
    [-38, 12, -145], [38, 12, -145],
    [67.5 + 17, 12, 0], [67.5 - 17, 12, 0],
    [67.5, 12, 17], [67.5, 12, -17],
];

for (const [x, y, z] of torchPositions) {
    createTorch(new THREE.Vector3(x, y, z));
}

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

function spawnEnemies() {
    for (const spawn of enemySpawns) {
        if (spawn.defeated) continue;

        enemies.push(createEnemy({
            scene,
            walls: castle.walls,
            grounds: [castle.plane, castle.castleGround, castle.bridge, castle.centralPlatform, ...castle.ramps, ...castle.walls],
            position: new THREE.Vector3(spawn.x, spawn.y + 0.2 + CASTLE_GROUND_HEIGHT, spawn.z),
            type: spawn.type,
            onDeath: (position) => {
                spawn.defeated = true;
                keys.spawn(position);
            }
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
    skyDayFactor = dia ? 1 : 0;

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

function render() {
    clock.update();
    const delta = clock.getDelta();
    sky.position.copy(camera.position);
    sky.material.uniforms.uTime.value = clock.getElapsed();
    sky.material.uniforms.uDayFactor.value = THREE.MathUtils.lerp(
        sky.material.uniforms.uDayFactor.value,
        skyDayFactor,
        1 - Math.exp(-delta * 2)
    );
    water.material.uniforms.uTime.value += delta * 0.45;
    fireUpdateAccumulator += delta;
    if (fireUpdateAccumulator >= 1 / 30) {
        fireUpdateAccumulator = 0;
        for (const fire of torchFires) {
            fire.material.uniforms.uTime.value += 1 / 30;
        }
    }
    player.update(delta);
    if (player.isActive()) {
        for (const enemy of enemies) enemy.update(delta, camera.position);
        keys.update(delta, camera.position);
        castle.updatePillars(camera.position, keys.consume, delta);
    }
    requestAnimationFrame(render);
    renderer.render(scene, camera);
}
