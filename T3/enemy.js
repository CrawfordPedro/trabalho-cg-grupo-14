import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

const enemySize = new THREE.Vector3(3, 5, 3);
const enemySpeed = 12;
const detectionRadius = 40;
const stopDistance = 4;
const maxStep = 1;
const maxDrop = 2;
const gravity = 30;
const fadeDuration = 1.5;
const lightIntensity = 300;
const lightDistance = 30;
const healthBarWidth = 3;
const healthBarHeight = 0.4;

export const ENEMY_TYPES = {
    red: {
        model: './assets/models/Slime/Slime.glb',
        modelRotationY: 0,
        lightColor: "rgb(255, 90, 40)",
        health: 3
    },
    blue: {
        model: './assets/models/Octopus/Octopus.glb',
        modelRotationY: 0,
        lightColor: "rgb(60, 150, 255)",
        health: 5
    },
};

const gltfLoader = new GLTFLoader();
const modelCache = {};

function loadModel(url) {
    if (!modelCache[url]) {
        modelCache[url] = gltfLoader.loadAsync(url).then(gltf => gltf.scene);
    }
    return modelCache[url];
}

export function createEnemy({ scene, walls, grounds, position, type = ENEMY_TYPES.red, onDeath }) {

    const enemy = new THREE.Group();
    enemy.position.copy(position);
    scene.add(enemy);

    const body = new THREE.Mesh(new THREE.BoxGeometry(enemySize.x, enemySize.y, enemySize.z), new THREE.MeshBasicMaterial());
    body.position.y = enemySize.y / 2;
    body.visible = false;
    enemy.add(body);

    const modelMaterials = [];

    loadModel(type.model).then((source) => {
        if (removed) return;

        const model = source.clone();
        model.traverse((child) => {
            if (child.isMesh) {
                child.material = child.material.clone();
                child.material.emissive = new THREE.Color(type.lightColor);
                child.material.emissiveIntensity = 0.2;
                child.castShadow = true;
                child.receiveShadow = true;
                modelMaterials.push(child.material);
            }
        });

        model.rotation.y = type.modelRotationY;
        const box = new THREE.Box3().setFromObject(model);
        const size = box.getSize(new THREE.Vector3());
        model.scale.multiplyScalar(enemySize.y / size.y);

        box.setFromObject(model);
        const center = box.getCenter(new THREE.Vector3());
        model.position.set(-center.x, -box.min.y, -center.z);

        box.getSize(size);
        body.scale.set(size.x / enemySize.x, 1, size.z / enemySize.z);

        enemy.add(model);
    }).catch((error) => {
        console.error('Erro ao carregar o modelo do inimigo:', type.model, error);
    });

    const light = new THREE.PointLight(type.lightColor, lightIntensity, lightDistance);
    light.position.y = enemySize.y / 2;
    enemy.add(light);

    const healthBarBackground = new THREE.Sprite(
        new THREE.SpriteMaterial({ color: "rgb(30, 30, 30)" })
    );
    healthBarBackground.scale.set(healthBarWidth + 0.15, healthBarHeight + 0.15, 1);
    healthBarBackground.position.y = enemySize.y + 1;
    healthBarBackground.renderOrder = 1;
    enemy.add(healthBarBackground);

    const healthBarFill = new THREE.Sprite(
        new THREE.SpriteMaterial({ color: "rgb(40, 200, 40)" })
    );
    healthBarFill.position.y = enemySize.y + 1;
    healthBarFill.renderOrder = 2;
    enemy.add(healthBarFill);

    const hitboxes = [body];

    let health = type.health;
    let deathHandled = false;
    let fadeTime = 0;
    let removed = false;

    const healthColor = new THREE.Color();
    const fullHealthColor = new THREE.Color("rgb(40, 200, 40)");
    const lowHealthColor = new THREE.Color("rgb(220, 30, 30)");

    function updateHealthBar() {
        const ratio = health / type.health;
        healthBarFill.visible = ratio > 0;
        if (ratio <= 0) return;

        healthBarFill.scale.set(healthBarWidth * ratio, healthBarHeight, 1);
        healthBarFill.center.set(0.5 / ratio, 0.5);
        healthBarFill.material.color.copy(healthColor.lerpColors(lowHealthColor, fullHealthColor, ratio));
    }
    updateHealthBar();

    const wallRaycaster = new THREE.Raycaster();
    const groundRaycaster = new THREE.Raycaster();
    const down = new THREE.Vector3(0, -1, 0);
    const rayOrigin = new THREE.Vector3();
    const toPlayer = new THREE.Vector3();
    let verticalSpeed = 0;

    function canMove(direction, distance) {
        for (const height of [maxStep, enemySize.y - 0.5]) {
            rayOrigin.set(enemy.position.x, enemy.position.y + height, enemy.position.z);
            wallRaycaster.set(rayOrigin, direction);
            wallRaycaster.far = enemySize.x / 2 + distance;

            if (wallRaycaster.intersectObjects(walls, true).length > 0) return false;
        }

        const reach = enemySize.x / 2 + distance;
        rayOrigin.set(enemy.position.x + direction.x * reach, enemy.position.y + maxStep, enemy.position.z + direction.z * reach);
        groundRaycaster.set(rayOrigin, down);
        const groundAhead = groundRaycaster.intersectObjects(grounds, true)[0];
        return groundAhead !== undefined && groundAhead.point.y >= enemy.position.y - maxDrop;
    }

    function moveWithCollision(move) {
        if (move.x !== 0 && canMove(new THREE.Vector3(Math.sign(move.x), 0, 0), Math.abs(move.x))) enemy.position.x += move.x;
        if (move.z !== 0 && canMove(new THREE.Vector3(0, 0, Math.sign(move.z)), Math.abs(move.z))) enemy.position.z += move.z;
    }

    function applyGravity(delta) {
        rayOrigin.set(enemy.position.x, enemy.position.y + maxStep, enemy.position.z);
        groundRaycaster.set(rayOrigin, down);
        const groundHit = groundRaycaster.intersectObjects(grounds, true)[0];
        const groundY = groundHit ? groundHit.point.y : -Infinity;

        if (enemy.position.y > groundY) {
            verticalSpeed -= gravity * delta;
            enemy.position.y = Math.max(groundY, enemy.position.y + verticalSpeed * delta);
        } else {
            enemy.position.y = groundY;
            verticalSpeed = 0;
        }
    }

    function isDead() {
        return health <= 0;
    }

    function handleDeath() {
        if (deathHandled) return;
        deathHandled = true;

        if (onDeath) onDeath(enemy.position.clone());
        healthBarBackground.visible = false;
        for (const material of modelMaterials) {
            material.transparent = true;
            material.needsUpdate = true;
        }
        enemy.traverse((child) => {
            if (child.isMesh) child.castShadow = false;
        });
    }

    function hit() {
        if (isDead()) return;
        health--;
        updateHealthBar();

        if (isDead()) handleDeath();
    }

    function kill() {
        if (isDead()) return;
        health = 0;
        handleDeath();
    }

    function fadeOut(delta) {
        fadeTime += delta;
        const opacity = Math.max(0, 1 - fadeTime / fadeDuration);

        for (const material of modelMaterials) material.opacity = opacity;
        light.intensity = lightIntensity * opacity;

        if (opacity === 0) {
            remove();
        }
    }

    function remove() {
        if (removed) return;

        removed = true;
        scene.remove(enemy);
        light.dispose();
        healthBarBackground.material.dispose();
        healthBarFill.material.dispose();
        for (const material of modelMaterials) material.dispose();
        body.geometry.dispose();
        body.material.dispose();
    }

    function update(delta, playerPosition) {
        if (removed) return;

        if (isDead()) {
            fadeOut(delta);
            return;
        }

        toPlayer.subVectors(playerPosition, enemy.position).setY(0);
        const distance = toPlayer.length();

        if (distance < detectionRadius && distance > stopDistance) {
            enemy.lookAt(playerPosition.x, enemy.position.y, playerPosition.z);

            toPlayer.normalize().multiplyScalar(enemySpeed * delta);
            moveWithCollision(toPlayer);
        }

        applyGravity(delta);
    }

    return { object: enemy, hitboxes, update, hit, kill, isDead, remove };
}
