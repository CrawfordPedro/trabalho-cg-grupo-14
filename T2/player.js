import * as THREE from 'three';
import { OrbitControls } from '../build/jsm/controls/OrbitControls.js';
import { PointerLockControls } from '../build/jsm/controls/PointerLockControls.js';
import { CASTLE_GROUND_HEIGHT } from './castle.js';
import { OBJLoader } from '../build/jsm/loaders/OBJLoader.js';

const playerHeight = 5;
const walkSpeed = 20;
const sprintMultiplier = 1.75;
const gravity = 32;
const jumpVelocity = 18;
const maxStepHeight = 2;

export function createPlayer({
    scene,
    renderer,
    camera,
    material,
    walls,
    ramps,
    plane,
    castleGround,
    bridge,
    centralPlatform,
    pillarCollisionObjects = [],
    updateDoors,
    enemies = []
}) {
    const movementCollisionObjects = walls.concat(pillarCollisionObjects);
    const groundSurfaces = [plane, castleGround, bridge, centralPlatform].filter(Boolean);
    const raycaster = new THREE.Raycaster(
        new THREE.Vector3(),
        new THREE.Vector3(0, -1, 0).normalize(),
        0,
        playerHeight + maxStepHeight + 0.1
    );
    let cameraMode = 'firstPerson';
    let orbit;


    // ==========================================
    // IMPORTAÇÃO DA BESTA - FORMATO OBJ
    // ==========================================

    let gun;
    let pontaDaArma;

    const cameraDirection = new THREE.Vector3();
    const pontaDaArmaPosition = new THREE.Vector3();

    function createGun() {

        // Grupo que representa a arma
        gun = new THREE.Group();

        // Posição da arma em relação à câmera
        gun.position.set(0, -0.75, -2);

        camera.add(gun);
        scene.add(camera);

        // Loader do formato OBJ
        const loader = new OBJLoader();

        loader.load(
            './assets/models/crossbow/medieval_crossbow.obj',

            function (object) {

                // Material simples para o primeiro teste
                const crossbowMaterial = new THREE.MeshStandardMaterial({
                    color: 0x795438,
                    roughness: 0.85,
                    metalness: 0.1,
                    side: THREE.DoubleSide
                });

                // Aplica o material em todas as partes
                object.traverse(function (child) {

                    if (child.isMesh) {
                        child.material = crossbowMaterial;
                    }

                });

                // Calcula as dimensões do modelo
                const box = new THREE.Box3().setFromObject(object);

                const center = box.getCenter(new THREE.Vector3());
                const size = box.getSize(new THREE.Vector3());

                // Centraliza o modelo
                object.position.sub(center);

                // Ajusta a escala
                const maxDimension = Math.max(
                    size.x,
                    size.y,
                    size.z
                );

                const scale = 1.5 / maxDimension;

                object.scale.setScalar(scale);

                object.rotation.y = Math.PI;
                // Adiciona a besta ao grupo
                gun.add(object);

                // Referência inicial para a saída do dardo
                pontaDaArma = new THREE.Object3D();

                pontaDaArma.position.set(0, 0, -0.8);

                gun.add(pontaDaArma);

                console.log('Besta OBJ carregada!');
                console.log('Dimensões:', size);
                console.log('Escala aplicada:', scale);

            },

            function (xhr) {
                console.log(
                    'Carregamento:',
                    (xhr.loaded / xhr.total * 100).toFixed(2) + '%'
                );
            },

            function (error) {
                console.error('Erro ao carregar a besta OBJ:', error);
            }
        );
    }

    createGun();


    //create bullets
    const bullets = [];
    const bulletSpeed = 100;

    const bulletRaycaster = new THREE.Raycaster();
    const bulletDirection = new THREE.Vector3();

    function createBullet(position, direction, origin) {
        // Cria o virote em vez de uma esfera
        const bullet = createBolt();

        // Posiciona o virote na ponta da besta
        bullet.position.copy(position);

        // Define a direção do disparo
        bullet.userData.direction = direction.clone().normalize();
        bullet.userData.active = true;
        // Ponto de onde a colisão é testada no próximo quadro. Começa na câmera
        // para acertar inimigos que estão entre a câmera e a ponta da besta
        bullet.userData.previousPosition = origin.clone();

        // Orienta o virote na direção do movimento
        bullet.quaternion.setFromUnitVectors(
            new THREE.Vector3(0, 0, -1),
            bullet.userData.direction
        );

        scene.add(bullet);

        bullets.push(bullet);
    }

    function createBolt() {
        const bolt = new THREE.Group();

        // Haste do virote
        const shaftGeometry = new THREE.CylinderGeometry(
            0.025, // raio superior
            0.025, // raio inferior
            0.8,   // comprimento
            8
        );

        const shaftMaterial = new THREE.MeshStandardMaterial({
            color: 0x795438,
            roughness: 0.8
        });

        const shaft = new THREE.Mesh(shaftGeometry, shaftMaterial);

        // O cilindro é criado na vertical (eixo Y).
        // Vamos deixá-lo apontado para a frente (eixo -Z).
        shaft.rotation.x = Math.PI / 2;

        bolt.add(shaft);

        // Ponta metálica
        const tipGeometry = new THREE.ConeGeometry(0.06, 0.18, 8);

        const tipMaterial = new THREE.MeshStandardMaterial({
            color: 0x777777,
            metalness: 0.8,
            roughness: 0.3
        });

        const tip = new THREE.Mesh(tipGeometry, tipMaterial);

        tip.rotation.x = -Math.PI / 2;
        tip.position.z = -0.48;

        bolt.add(tip);

        return bolt;
    }

    //shoot
    renderer.domElement.addEventListener('click', function () {

        if (gamePaused) return;
        // Se estiver em primeira pessoa e o Pointer Lock
        // ainda não estiver ativo, captura o mouse.
        if (cameraMode === "firstPerson" && !controls.isLocked) {
            controls.lock();
            return;
        }
        // Se já estiver em primeira pessoa com o mouse capturado,
        // o clique dispara.
        if (cameraMode === "firstPerson" && controls.isLocked) {
            shoot();
        }
    });

    function shoot() {

        if (cameraMode !== 'firstPerson') return;

        // Verifica se a besta já foi carregada
        if (!pontaDaArma) return;

        pontaDaArma.getWorldPosition(pontaDaArmaPosition);

        const shotDirection = camera.getWorldDirection(cameraDirection);

        shotDirection.y += 0.02;

        createBullet(pontaDaArmaPosition, shotDirection, camera.position);
    }

    function updateBullets(delta) {

        for (let i = bullets.length - 1; i >= 0; i--) {

            const bullet = bullets[i];

            if (!bullet.userData.active) {
                continue;
            }

            bulletDirection.copy(bullet.userData.direction);

            const movementDistance = bulletSpeed * delta;

            // Verifica colisões no trecho entre a última posição testada
            // e a posição que a bala terá no fim deste quadro
            const previousPosition = bullet.userData.previousPosition;
            const nextPosition = bullet.position.clone().addScaledVector(bulletDirection, movementDistance);
            const segment = nextPosition.clone().sub(previousPosition);

            bulletRaycaster.set(
                previousPosition,
                segment.clone().normalize()
            );

            bulletRaycaster.far = segment.length() + 0.5;

            // Alvos: paredes e as partes dos inimigos ainda vivos
            const aliveEnemies = enemies.filter(enemy => !enemy.isDead());
            const targets = walls.concat(...aliveEnemies.map(enemy => enemy.hitboxes));

            const intersections = bulletRaycaster.intersectObjects(targets, true);

            if (intersections.length > 0) {

                const collision = intersections[0];

                // Se acertou um inimigo, ele perde um ponto de vida
                const hitEnemy = aliveEnemies.find(enemy => enemy.hitboxes.includes(collision.object));
                if (hitEnemy) hitEnemy.hit();

                // Posiciona a bala no ponto da colisão
                bullet.position.copy(collision.point);

                scene.remove(bullet);

                bullet.traverse((child) => {
                    if (child.isMesh) {
                        child.geometry.dispose();

                        if (Array.isArray(child.material)) {
                            child.material.forEach(material => material.dispose());
                        } else {
                            child.material.dispose();
                        }
                    }
                });

                // Remove a bala do array
                bullets.splice(i, 1);

                // Passa para a próxima bala
                continue;
            }

            // Move a bala caso não tenha colidido
            bullet.position.copy(nextPosition);
            previousPosition.copy(nextPosition);

            // Remove a bala depois de percorrer 1000 unidades
            if (bullet.position.distanceTo(camera.position) > 1000) {

                scene.remove(bullet);

                bullet.traverse((child) => {
                    if (child.isMesh) {
                        child.geometry.dispose();

                        if (Array.isArray(child.material)) {
                            child.material.forEach(material => material.dispose());
                        } else {
                            child.material.dispose();
                        }
                    }
                });

                bullets.splice(i, 1);
            }
        }
    }

    //end guns #peaceOnEarth

    //first person camera
    const controls = new PointerLockControls(camera, renderer.domElement);
    controls.pointerSpeed = 1.5;

    const firstPersonPosition = new THREE.Vector3();
    const firstPersonQuaternion = new THREE.Quaternion();

    //Função para a troca de câmera
    function toggleCamera() {
        if (cameraMode === "firstPerson") {
            switchToOrbit();
        } else {
            switchToFirstPerson();
        }
    }

    //CAMERA ORBITAL

    function switchToOrbit() {

        // Salva a posição e a rotação atuais da primeira pessoa
        firstPersonPosition.copy(camera.position);
        firstPersonQuaternion.copy(camera.quaternion);

        cameraMode = "orbit";

        // Esconde a arma e a mira
        gun.visible = false;
        crosshair.style.display = 'none';

        // Desabilita os controles de primeira pessoa
        controls.enabled = false;

        if (controls.isLocked) {
            controls.unlock();
        }

        // Ativa os controles orbitais
        orbit.enabled = true;
        orbit.target.set(0, 30 + CASTLE_GROUND_HEIGHT, 0);

        // Posiciona a câmera para observar o castleo
        camera.position.set(0, 10 + CASTLE_GROUND_HEIGHT, -200);

        orbit.update();

        blocker.style.display = "none";

        renderer.domElement.style.cursor = "default";
        document.body.style.cursor = "default";
    }

    //CAMERA PRIMEIRA PESSOA
    function switchToFirstPerson() {

        cameraMode = "firstPerson";

        // Desabilita a câmera orbital
        orbit.enabled = false;

        // Ativa os controles de primeira pessoa
        controls.enabled = true;

        // Mostra a arma
        gun.visible = true;
        crosshair.style.display = 'block';

        // Restaura a posição da câmera
        camera.position.copy(firstPersonPosition);

        // Restaura a rotação da câmera
        camera.quaternion.copy(firstPersonQuaternion);

        // Esconde o bloqueador
        blocker.style.display = "none";

        // Captura o mouse novamente
        controls.lock();
    }

    // CONFIGURAÇÃO DA CÂMERA ORBITAL

    orbit = new OrbitControls(camera, renderer.domElement);

    // Começa desabilitada porque o jogo inicia em primeira pessoa
    orbit.enabled = false;

    // Ponto inicial que será inspecionado
    orbit.target.set(0, 30 + CASTLE_GROUND_HEIGHT, 0);

    // Distância mínima e máxima da câmera em relação ao alvo
    orbit.minDistance = 10;
    orbit.maxDistance = 400;

    // Permite rotacionar com o botão esquerdo do mouse
    orbit.enableRotate = true;

    // Permite zoom com o scroll
    orbit.enableZoom = true;

    // Desabilita o deslocamento lateral (pan)
    orbit.enablePan = false;

    // Permite visualizar o mapa de cima
    orbit.maxPolarAngle = Math.PI;

    // Evita que a câmera atravesse o centro do alvo
    orbit.minPolarAngle = 0.1;

    // Suavização do movimento
    orbit.enableDamping = true;
    orbit.dampingFactor = 0.08;


    const blocker = document.getElementById('blocker');
    const instructions = document.getElementById('instructions');
    const crosshair = document.getElementById('crosshair');

    let gamePaused = false;

    instructions.addEventListener('click', function () {
        gamePaused = false;
        blocker.style.display = 'none';
        renderer.domElement.style.cursor = cameraMode === 'orbit' ? 'none' : 'auto';
        document.body.style.cursor = cameraMode === 'orbit' ? 'none' : 'auto';
        controls.lock();
    }, false);

    window.addEventListener('keydown', (event) => {
        if (event.key !== 'Escape') return;

        gamePaused = true;
        moveForward = false;
        moveBackward = false;
        moveLeft = false;
        moveRight = false;
        isSprinting = false;
        jumpRequested = false;
        renderer.domElement.style.cursor = 'auto';
        document.body.style.cursor = 'auto';
        blocker.style.display = 'flex';

        if (controls.isLocked) {
            controls.unlock();
        }
    });

    controls.addEventListener('lock', function () {
        blocker.style.display = 'none';
    });

    let verticalVelocity = 0;
    let isGrounded = false;
    let jumpRequested = false;
    let isSprinting = false;
    const collisionRadius = 1.5;
    const walkableSurfaces = [...groundSurfaces, ...ramps, ...walls];
    scene.updateMatrixWorld(true);
    raycaster.ray.origin.copy(camera.position);
    const initialGround = raycaster.intersectObjects(walkableSurfaces, false)[0];
    if (initialGround) {
        camera.position.y = initialGround.point.y + playerHeight;
        isGrounded = true;
    }
    camera.rotation.order = 'YXZ';
    camera.rotation.x = 0;
    camera.rotation.z = 0;

    let moveForward = false;
    let moveBackward = false;
    let moveLeft = false;
    let moveRight = false;

    window.addEventListener('keydown', (event) => {
        movementControls(event.keyCode, true);
        isSprinting = event.shiftKey;

        if (event.code === 'Space') {
            event.preventDefault();
            if (!event.repeat && !gamePaused && cameraMode === 'firstPerson') {
                jumpRequested = true;
            }
        }

        if (event.keyCode >= 37 && event.keyCode <= 40) {
            event.preventDefault();
        }
    });
    window.addEventListener('keyup', (event) => {
        movementControls(event.keyCode, false);
        isSprinting = event.shiftKey;
    });

    function movementControls(key, value) {
        switch (key) {
            case 87: // W
            case 38: // Seta para cima
                moveForward = value;
                break;
            case 83: // S
            case 40: // Seta para baixo
                moveBackward = value;
                break;
            case 65: // A
            case 37: // Seta para esquerda
                moveLeft = value;
                break;
            case 68: // D
            case 39: // Seta para direita
                moveRight = value;
                break;
        }
    }

    // Atalho para alternar a câmera
    window.addEventListener("keydown", (event) => {
        if (event.key.toLowerCase() === "c") {
            toggleCamera();
        }
    });

    //Animação e movimento para ambas as câmeras
    function moveAnimate(delta) {

        if (gamePaused) return;

        if (cameraMode === "firstPerson") {

            // ============================
            // PRIMEIRA PESSOA
            // ============================
            const forward = new THREE.Vector3();
            const right = new THREE.Vector3();
            camera.getWorldDirection(forward);
            forward.y = 0;
            forward.normalize();

            right.crossVectors(new THREE.Vector3(0, 1, 0), forward).normalize();

            const movementSpeed = walkSpeed * (isSprinting ? sprintMultiplier : 1);
            const desiredMove = new THREE.Vector3();
            if ((moveForward && moveRight) || (moveForward && moveLeft)) desiredMove.addScaledVector(forward, movementSpeed / 2 * delta);
            else if (moveForward) desiredMove.addScaledVector(forward, movementSpeed * delta);

            if ((moveBackward && moveRight) || (moveBackward && moveLeft)) desiredMove.addScaledVector(forward, -movementSpeed / 2 * delta);
            else if (moveBackward) desiredMove.addScaledVector(forward, -movementSpeed * delta);

            if (moveRight) desiredMove.addScaledVector(right, -movementSpeed * delta);
            if (moveLeft) desiredMove.addScaledVector(right, movementSpeed * delta);

            if (desiredMove.lengthSq() > 0) {
                const wallHit = new THREE.Raycaster(
                    camera.position.clone(),
                    desiredMove.clone().normalize(),
                    0,
                    collisionRadius + desiredMove.length() + 0.25
                ).intersectObjects(movementCollisionObjects, false)[0];

                if (!wallHit) {
                    camera.position.add(desiredMove);
                } else {
                    const wallNormal = wallHit.face.normal.clone().transformDirection(wallHit.object.matrixWorld).normalize();
                    const horizontalNormal = wallNormal.clone().setY(0).normalize();
                    const wallTangent = new THREE.Vector3().crossVectors(new THREE.Vector3(0, 1, 0), horizontalNormal).normalize();

                    if (wallTangent.lengthSq() > 0) {
                        const slideDir = wallTangent.dot(desiredMove.clone().setY(0)) >= 0 ? wallTangent : wallTangent.clone().multiplyScalar(-1);
                        const slideVector = slideDir.multiplyScalar(desiredMove.length());
                        const slideHit = new THREE.Raycaster(
                            camera.position.clone(),
                            slideVector.clone().normalize(),
                            0,
                            collisionRadius + slideVector.length() + 0.25
                        ).intersectObjects(movementCollisionObjects, false)[0];

                        if (!slideHit) {
                            camera.position.add(slideVector);
                        }
                    }
                }
            }

            raycaster.ray.origin.copy(camera.position);
            const groundHit = raycaster.intersectObjects(walkableSurfaces, false)[0];
            const footHeightAboveGround = groundHit
                ? camera.position.y - playerHeight - groundHit.point.y
                : Infinity;
            const wasGrounded = isGrounded;
            isGrounded = verticalVelocity <= 0 &&
                groundHit !== undefined &&
                (Math.abs(footHeightAboveGround) <= 0.05 ||
                    (wasGrounded && Math.abs(footHeightAboveGround) <= maxStepHeight));

            if (jumpRequested && isGrounded) {
                verticalVelocity = jumpVelocity;
                isGrounded = false;
            }
            jumpRequested = false;

            if (isGrounded) {
                camera.position.y = groundHit.point.y + playerHeight;
                verticalVelocity = 0;
            } else {
                verticalVelocity -= gravity * delta;
                camera.position.y += verticalVelocity * delta;

                if (verticalVelocity <= 0 && groundHit &&
                    camera.position.y - playerHeight <= groundHit.point.y) {
                    camera.position.y = groundHit.point.y + playerHeight;
                    verticalVelocity = 0;
                    isGrounded = true;
                }
            }

        }
    }


    function update(delta) {
        updateDoors(camera, cameraMode);
        if (!gamePaused) {
            moveAnimate(delta);
            updateBullets(delta);
        }
    }

    // O jogo está rodando em primeira pessoa (usado pelos inimigos)
    function isActive() {
        return !gamePaused && cameraMode === 'firstPerson';
    }

    return { update, isActive };
}
