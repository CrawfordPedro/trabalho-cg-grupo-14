import * as THREE from 'three';

const enemySize = new THREE.Vector3(3, 5, 3);
const enemySpeed = 12;
const detectionRadius = 40;   // distância em que o inimigo começa a perseguir
const stopDistance = 4;       // distância mínima até o jogador
const maxStep = 1;            // altura máxima de degrau que o inimigo sobe sozinho
const gravity = 30;
const fadeDuration = 1.5;     // tempo (s) que o inimigo leva para sumir ao morrer
const lightIntensity = 300;   // brilho da luz interna (decai com o quadrado da distância)
const lightDistance = 30;     // alcance da luz interna
const healthBarWidth = 3;
const healthBarHeight = 0.4;

// Variações de inimigo: cada cor tem uma quantidade de vida diferente
export const ENEMY_TYPES = {
    red: { color: "rgb(150, 30, 30)", lightColor: "rgb(255, 90, 40)", health: 3 },
    blue: { color: "rgb(30, 60, 150)", lightColor: "rgb(60, 150, 255)", health: 5 },
};

export function createEnemy({ scene, walls, grounds, position, type = ENEMY_TYPES.red }) {

    // Grupo raiz: no futuro basta trocar o "body" pelo modelo importado
    const enemy = new THREE.Group();
    enemy.position.copy(position);
    scene.add(enemy);

    const body = new THREE.Mesh(
        new THREE.BoxGeometry(enemySize.x, enemySize.y, enemySize.z),
        // Emissivo: o corpo parece brilhar por dentro, mesmo no escuro
        new THREE.MeshLambertMaterial({ color: type.color, emissive: type.lightColor, emissiveIntensity: 0.4 })
    );
    // A origem do grupo fica nos pés do inimigo
    body.position.y = enemySize.y / 2;
    enemy.add(body);

    // Marcador na frente (+Z) para mostrar para onde o inimigo está olhando
    const face = new THREE.Mesh(
        new THREE.BoxGeometry(1.5, 0.6, 0.3),
        new THREE.MeshLambertMaterial({ color: "rgb(255, 220, 0)" })
    );
    face.position.set(0, enemySize.y * 0.8, enemySize.z / 2);
    enemy.add(face);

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
    const hitboxes = [body, face];

    let health = type.health;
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
        return true;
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

    // Chamado quando um virote acerta o inimigo
    function hit() {
        if (isDead()) return;
        health--;
        updateHealthBar();

        if (isDead()) {
            healthBarBackground.visible = false;
            // Prepara os materiais para a transição de opacidade
            enemy.traverse((child) => {
                if (child.isMesh) {
                    child.material.transparent = true;
                    child.material.needsUpdate = true;
                    child.castShadow = false;
                }
            });
        }
    }

    // Diminui a opacidade aos poucos e remove o inimigo da cena no final
    function fadeOut(delta) {
        fadeTime += delta;
        const opacity = Math.max(0, 1 - fadeTime / fadeDuration);

        enemy.traverse((child) => {
            if (child.isMesh) child.material.opacity = opacity;
        });
        light.intensity = lightIntensity * opacity;

        if (opacity === 0) {
            scene.remove(enemy);
            light.dispose();
            healthBarBackground.material.dispose();
            healthBarFill.material.dispose();
            enemy.traverse((child) => {
                if (child.isMesh) {
                    child.geometry.dispose();
                    child.material.dispose();
                }
            });
            removed = true;
        }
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

    return { object: enemy, hitboxes, update, hit, isDead };
}
