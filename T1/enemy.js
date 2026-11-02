import * as THREE from 'three';

const enemySize = new THREE.Vector3(3, 5, 3);
const enemySpeed = 12;
const detectionRadius = 40;   // distância em que o inimigo começa a perseguir
const stopDistance = 4;       // distância mínima até o jogador
const maxStep = 1;            // altura máxima de degrau que o inimigo sobe sozinho
const gravity = 30;

export function createEnemy({ scene, walls, grounds, position }) {

    // Grupo raiz: no futuro basta trocar o "body" pelo modelo importado
    const enemy = new THREE.Group();
    enemy.position.copy(position);
    scene.add(enemy);

    const body = new THREE.Mesh(
        new THREE.BoxGeometry(enemySize.x, enemySize.y, enemySize.z),
        new THREE.MeshLambertMaterial({ color: "rgb(150, 30, 30)" })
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

    function update(delta, playerPosition) {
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

    return { object: enemy, update };
}
