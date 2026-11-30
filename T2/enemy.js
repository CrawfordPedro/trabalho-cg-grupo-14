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

// giro do inimigo em direção ao player
const turnSpeed = 3.5;          // velocidade máxima de giro (rad/s)
const turnSmoothing = 6;        // quanto maior, mais rápido ele "encaixa" no ângulo final
const aimTolerance = 0.12;      // erro de mira aceito para atirar (rad, ~7°)

// altura (em relação aos pés) de onde saem os projéteis e onde o inimigo mira no player
const muzzleHeight = enemySize.y * 0.55;
const playerAimDrop = 1.5;

export const ENEMY_TYPES = {
    red: {
        model: './assets/models/Slime/Slime.glb',
        modelRotationY: 0,
        lightColor: "rgb(255, 90, 40)",
        health: 3,
        projectile: 'slime',
        shootRange: 28,
        fireInterval: 2.2
    },
    blue: {
        model: './assets/models/Octopus/Octopus.glb',
        modelRotationY: 0,
        lightColor: "rgb(60, 150, 255)",
        health: 5,
        projectile: 'ink',
        shootRange: 34,
        fireInterval: 1.6
    },
};

const gltfLoader = new GLTFLoader();
const modelCache = {};

// Carrega um modelo GLB uma única vez e reaproveita o resultado para os outros inimigos
function loadModel(url) {
    if (!modelCache[url]) {
        modelCache[url] = gltfLoader.loadAsync(url).then(gltf => gltf.scene);
    }
    return modelCache[url];
}

// Cria um inimigo do tipo indicado: modelo, luz, barra de vida, movimento, giro e tiro
export function createEnemy({ scene, walls, grounds, position, type = ENEMY_TYPES.red, projectiles, onDeath }) {

    const enemy = new THREE.Group();
    enemy.position.copy(position);
    scene.add(enemy);

    const body = new THREE.Mesh(new THREE.BoxGeometry(enemySize.x, enemySize.y, enemySize.z), new THREE.MeshBasicMaterial());
    body.position.y = enemySize.y / 2;
    body.visible = false;
    enemy.add(body);

    // grupo só para o visual: permite animar o modelo (coice ao atirar) sem mexer na hitbox
    const visual = new THREE.Group();
    enemy.add(visual);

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

        visual.add(model);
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

    // Atualiza o tamanho e a cor (verde -> vermelho) da barra de vida conforme a vida restante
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

    // estado do tiro: o primeiro disparo tem um atraso aleatório para os inimigos não atirarem juntos
    let fireCooldown = type.fireInterval * (0.5 + Math.random() * 0.5);
    let shootKick = 0;
    const muzzle = new THREE.Vector3();
    const aimTarget = new THREE.Vector3();
    const aimDirection = new THREE.Vector3();

    // Diz se o inimigo pode andar distance na direção direction sem bater em parede nem cair de um degrau alto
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

    // Move o inimigo separando os eixos x e z, para ele deslizar ao longo das paredes
    function moveWithCollision(move) {
        if (move.x !== 0 && canMove(new THREE.Vector3(Math.sign(move.x), 0, 0), Math.abs(move.x))) enemy.position.x += move.x;
        if (move.z !== 0 && canMove(new THREE.Vector3(0, 0, Math.sign(move.z)), Math.abs(move.z))) enemy.position.z += move.z;
    }

    // Faz o inimigo cair até o chão logo abaixo dele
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

    // Gira o inimigo aos poucos (animação suave) até ficar de frente para targetYaw; devolve o erro de ângulo restante
    function turnTowards(targetYaw, delta) {
        const difference = Math.atan2(Math.sin(targetYaw - enemy.rotation.y), Math.cos(targetYaw - enemy.rotation.y));
        const maxTurn = turnSpeed * delta;
        const turn = THREE.MathUtils.clamp(difference * Math.min(1, turnSmoothing * delta), -maxTurn, maxTurn);
        enemy.rotation.y += turn;
        return Math.abs(difference - turn);
    }

    // Diz se não há parede entre a boca do inimigo e o ponto mirado no player
    function hasLineOfSight(from, to) {
        aimDirection.subVectors(to, from);
        const distance = aimDirection.length();
        aimDirection.divideScalar(distance);
        wallRaycaster.set(from, aimDirection);
        wallRaycaster.far = distance;
        return wallRaycaster.intersectObjects(walls, true).length === 0;
    }

    // Atira no player se ele estiver perto, à vista e se o inimigo já estiver virado para ele
    function tryShoot(delta, playerPosition, distance, facingError) {
        fireCooldown = Math.max(0, fireCooldown - delta);
        if (!projectiles || fireCooldown > 0) return;
        if (distance > type.shootRange || facingError > aimTolerance) return;

        // a boca fica na frente do inimigo (+z local), na altura do "rosto"
        enemy.updateMatrixWorld();
        muzzle.set(0, muzzleHeight, enemySize.z / 2 + 0.6);
        enemy.localToWorld(muzzle);
        aimTarget.set(playerPosition.x, playerPosition.y - playerAimDrop, playerPosition.z);

        if (!hasLineOfSight(muzzle, aimTarget)) return;

        projectiles.spawn(type.projectile, muzzle, aimDirection);
        fireCooldown = type.fireInterval;
        shootKick = 1;
    }

    // Anima o "coice" do disparo: o modelo achata e alarga rapidamente e volta ao normal
    function animateShootKick(delta) {
        shootKick = Math.max(0, shootKick - delta * 4);
        const k = Math.sin(shootKick * Math.PI) * 0.18;
        visual.scale.set(1 + k, 1 - k, 1 + k);
    }

    // Diz se o inimigo já morreu
    function isDead() {
        return health <= 0;
    }

    // Executa uma única vez o que acontece na morte: avisa o jogo, esconde a barra e prepara o fade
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

    // Aplica um acerto do dardo do player: tira um ponto de vida
    function hit() {
        if (isDead()) return;
        health--;
        updateHealthBar();

        if (isDead()) handleDeath();
    }

    // Mata o inimigo na hora, sem precisar zerar a vida com acertos
    function kill() {
        if (isDead()) return;
        health = 0;
        handleDeath();
    }

    // Faz o inimigo morto desaparecer aos poucos e o remove quando fica invisível
    function fadeOut(delta) {
        fadeTime += delta;
        const opacity = Math.max(0, 1 - fadeTime / fadeDuration);

        for (const material of modelMaterials) material.opacity = opacity;
        light.intensity = lightIntensity * opacity;

        if (opacity === 0) {
            remove();
        }
    }

    // Tira o inimigo da cena e libera seus recursos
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

    // Atualiza o inimigo a cada quadro: persegue, gira em direção ao player e atira quando pode
    function update(delta, playerPosition) {
        if (removed) return;

        if (isDead()) {
            fadeOut(delta);
            return;
        }

        toPlayer.subVectors(playerPosition, enemy.position).setY(0);
        const distance = toPlayer.length();

        if (distance < detectionRadius) {
            // com o modelo virado para +z, o ângulo para olhar para (x, z) é atan2(x, z)
            const facingError = turnTowards(Math.atan2(toPlayer.x, toPlayer.z), delta);

            if (distance > stopDistance) {
                toPlayer.normalize().multiplyScalar(enemySpeed * delta);
                moveWithCollision(toPlayer);
            }

            tryShoot(delta, playerPosition, distance, facingError);
        }

        applyGravity(delta);
        animateShootKick(delta);
    }

    return { object: enemy, hitboxes, update, hit, kill, isDead, remove };
}
