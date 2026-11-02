import * as THREE from 'three';
import { GLTFLoader } from '../build/jsm/loaders/GLTFLoader.js';

const enemySize = new THREE.Vector3(3, 5, 3);
const enemySpeed = 12;
const detectionRadius = 40;   // distância em que o inimigo começa a perseguir
const stopDistance = 4;       // distância mínima até o jogador
const maxStep = 1;            // altura máxima de degrau que o inimigo sobe sozinho
const maxDrop = 2;            // altura máxima que o inimigo desce (evita cair das muralhas)
const gravity = 30;
const fadeDuration = 1.5;     // tempo (s) que o inimigo leva para sumir ao morrer
const lightIntensity = 300;   // brilho da luz interna (decai com o quadrado da distância)
const lightDistance = 30;     // alcance da luz interna
const healthBarWidth = 3;
const healthBarHeight = 0.4;

// Variações de inimigo: cada uma tem modelo, cor da luz e vida diferentes.
// modelRotationY corrige para onde o modelo está virado (a frente deve ser +Z)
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

// Cada arquivo é carregado uma única vez e compartilhado entre os inimigos
const gltfLoader = new GLTFLoader();
const modelCache = {};

function loadModel(url) {
    if (!modelCache[url]) {
        modelCache[url] = gltfLoader.loadAsync(url).then(gltf => gltf.scene);
    }
    return modelCache[url];
}

export function createEnemy({ scene, walls, grounds, position, type = ENEMY_TYPES.red, onDeath }) {

    // Grupo raiz: a origem fica nos pés do inimigo
    const enemy = new THREE.Group();
    enemy.position.copy(position);
    scene.add(enemy);

    // Caixa invisível usada só para detectar os acertos dos virotes
    // (bem mais barato que testar contra a malha detalhada do modelo)
    const body = new THREE.Mesh(
        new THREE.BoxGeometry(enemySize.x, enemySize.y, enemySize.z),
        new THREE.MeshBasicMaterial()
    );
    body.position.y = enemySize.y / 2;
    body.visible = false;
    enemy.add(body);

    // Materiais próprios deste inimigo (para a opacidade não afetar os outros)
    const modelMaterials = [];

    loadModel(type.model).then((source) => {
        if (removed) return;

        // A geometria e as texturas continuam compartilhadas
        const model = source.clone();
        model.traverse((child) => {
            if (child.isMesh) {
                child.material = child.material.clone();
                // Emissivo: o modelo parece brilhar por dentro, mesmo no escuro
                child.material.emissive = new THREE.Color(type.lightColor);
                child.material.emissiveIntensity = 0.2;
                child.castShadow = true;
                child.receiveShadow = true;
                modelMaterials.push(child.material);
            }
        });

        // Escala o modelo para a altura do inimigo e apoia ele no chão
        model.rotation.y = type.modelRotationY;
        const box = new THREE.Box3().setFromObject(model);
        const size = box.getSize(new THREE.Vector3());
        model.scale.multiplyScalar(enemySize.y / size.y);

        box.setFromObject(model);
        const center = box.getCenter(new THREE.Vector3());
        model.position.set(-center.x, -box.min.y, -center.z);

        // A caixa de acerto acompanha o tamanho real do modelo
        box.getSize(size);
        body.scale.set(size.x / enemySize.x, 1, size.z / enemySize.z);

        enemy.add(model);
    }).catch((error) => {
        console.error('Erro ao carregar o modelo do inimigo:', type.model, error);
    });

    // Luz interna: destaca o inimigo e ilumina o que está em volta.
    // Sem sombra, então a luz atravessa o próprio corpo do inimigo.
    const light = new THREE.PointLight(type.lightColor, lightIntensity, lightDistance);
    light.position.y = enemySize.y / 2;
    enemy.add(light);

    // Barra de vida: sprites sempre ficam virados para a câmera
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
    healthBarFill.renderOrder = 2; // desenhada por cima do fundo
    enemy.add(healthBarFill);

    // Partes que podem ser atingidas pelos virotes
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
        // Mantém a borda esquerda fixa: a âncora do sprite é relativa ao seu
        // próprio tamanho, então ela se desloca conforme a barra encolhe
        healthBarFill.center.set(0.5 / ratio, 0.5);
        // Vai do verde ao vermelho conforme perde vida
        healthBarFill.material.color.copy(healthColor.lerpColors(lowHealthColor, fullHealthColor, ratio));
    }
    updateHealthBar();

    const wallRaycaster = new THREE.Raycaster();
    const groundRaycaster = new THREE.Raycaster();
    const down = new THREE.Vector3(0, -1, 0);
    const rayOrigin = new THREE.Vector3();
    const toPlayer = new THREE.Vector3();
    let verticalSpeed = 0;

    // Verifica se o inimigo pode andar "distance" na direção "direction"
    // lançando raios na altura do joelho e da cabeça
    function canMove(direction, distance) {
        for (const height of [maxStep, enemySize.y - 0.5]) {
            rayOrigin.set(enemy.position.x, enemy.position.y + height, enemy.position.z);
            wallRaycaster.set(rayOrigin, direction);
            wallRaycaster.far = enemySize.x / 2 + distance;

            if (wallRaycaster.intersectObjects(walls, true).length > 0) return false;
        }

        // Não anda para a beirada: precisa haver chão logo à frente
        const reach = enemySize.x / 2 + distance;
        rayOrigin.set(
            enemy.position.x + direction.x * reach,
            enemy.position.y + maxStep,
            enemy.position.z + direction.z * reach
        );
        groundRaycaster.set(rayOrigin, down);
        const groundAhead = groundRaycaster.intersectObjects(grounds, true)[0];
        return groundAhead !== undefined && groundAhead.point.y >= enemy.position.y - maxDrop;
    }

    // Tenta andar no eixo X e no eixo Z separadamente,
    // assim o inimigo desliza pela parede em vez de travar
    function moveWithCollision(move) {
        const stepX = new THREE.Vector3(Math.sign(move.x), 0, 0);
        const stepZ = new THREE.Vector3(0, 0, Math.sign(move.z));

        if (move.x !== 0 && canMove(stepX, Math.abs(move.x))) enemy.position.x += move.x;
        if (move.z !== 0 && canMove(stepZ, Math.abs(move.z))) enemy.position.z += move.z;
    }

    // Gravidade: encontra o chão logo abaixo e cai até ele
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

    // Chamado quando um virote acerta o inimigo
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

    // Diminui a opacidade aos poucos e remove o inimigo da cena no final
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
        // Geometria e texturas do modelo são compartilhadas: só liberamos os materiais
        for (const material of modelMaterials) material.dispose();
        body.geometry.dispose();
        body.material.dispose();
    }

    function update(delta, playerPosition) {
        if (removed) return;

        // Morto: para de se mover e vai sumindo
        if (isDead()) {
            fadeOut(delta);
            return;
        }

        toPlayer.subVectors(playerPosition, enemy.position).setY(0);
        const distance = toPlayer.length();

        // Só persegue se o jogador estiver perto (mas não colado)
        if (distance < detectionRadius && distance > stopDistance) {
            // Olha para o jogador (apenas no plano horizontal)
            enemy.lookAt(playerPosition.x, enemy.position.y, playerPosition.z);

            toPlayer.normalize().multiplyScalar(enemySpeed * delta);
            moveWithCollision(toPlayer);
        }

        applyGravity(delta);
    }

    return { object: enemy, hitboxes, update, hit, kill, isDead, remove };
}
