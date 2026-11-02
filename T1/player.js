import * as THREE from 'three';
import { OrbitControls } from '../build/jsm/controls/OrbitControls.js';
import { PointerLockControls } from '../build/jsm/controls/PointerLockControls.js';
import { CASTLE_GROUND_HEIGHT } from './castle.js';

const playerHeight = 5;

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
    updateDoors
}) {
    const raycaster = new THREE.Raycaster(
        new THREE.Vector3(),
        new THREE.Vector3(0, -1, 0).normalize(),
        0,
        playerHeight
    );
    const rampRaycaster = new THREE.Raycaster();
    let cameraMode = 'firstPerson';
    let orbit;

    //create gun
    let gun;
    let pontaDaArma;

    const cameraDirection = new THREE.Vector3();
    const pontaDaArmaPosition = new THREE.Vector3();

    function createGun(geometry, material) {

        gun = new THREE.Mesh(geometry, material);

        gun.position.set(0, -0.75, -1.5);
        gun.scale.set(0.5, 0.5, 0.5);
        gun.rotation.x = -Math.PI / 2;

        pontaDaArma = new THREE.Object3D();

        // ponta da arma
        pontaDaArma.position.set(0, 8, -1.5);

        gun.add(pontaDaArma);

        camera.add(gun);
        scene.add(camera);
    }

    const gunGeometry = new THREE.CylinderGeometry(0.3, 0.3, 6.0, 32);

    createGun(gunGeometry, material);

    //create bullets
    const bullets = [];
    const bulletSpeed = 100;

    const bulletRaycaster = new THREE.Raycaster();
    const bulletDirection = new THREE.Vector3();

    function createBullet(position, direction) {

        const bulletGeometry = new THREE.SphereGeometry(0.5, 8, 8);

        const bulletMaterial = new THREE.MeshLambertMaterial({
            color: 0x000000
        });

        const bullet = new THREE.Mesh(bulletGeometry, bulletMaterial);

        bullet.position.copy(position);
        bullet.userData.direction = direction.clone().normalize();
        bullet.userData.active = true;

        scene.add(bullet);

        bullets.push(bullet);
    }

    //shoot
    window.addEventListener('click', shoot); renderer.domElement.addEventListener('click', function () {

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
        //não atira na câmera orbital
        if (cameraMode !== "firstPerson") return;
        // ==========================================
        //  Posição da ponta da arma
        // ==========================================
        pontaDaArma.getWorldPosition(pontaDaArmaPosition);
        // ==========================================
        //  Direção: arma -> alvo
        // ==========================================
        const shotDirection = camera.getWorldDirection(cameraDirection);
        shotDirection.y += 0.02;
        createBullet(pontaDaArmaPosition, shotDirection);
    }

    function updateBullets(delta) {

        for (let i = bullets.length - 1; i >= 0; i--) {

            const bullet = bullets[i];

            if (!bullet.userData.active) {
                continue;
            }

            bulletDirection.copy(bullet.userData.direction);

            const movementDistance = bulletSpeed * delta;

            // Verifica colisões no caminho que a bala percorrerá
            bulletRaycaster.set(
                bullet.position,
                bulletDirection
            );

            bulletRaycaster.far = movementDistance + 0.5;

            const intersections = bulletRaycaster.intersectObjects(walls, true);

            if (intersections.length > 0) {

                const collision = intersections[0];

                // Posiciona a bala no ponto da colisão
                bullet.position.copy(collision.point);

                // Remove a bala da cena
                scene.remove(bullet);

                // Libera os recursos utilizados pela bala
                bullet.geometry.dispose();
                bullet.material.dispose();

                // Remove a bala do array
                bullets.splice(i, 1);

                // Passa para a próxima bala
                continue;
            }

            // Move a bala caso não tenha colidido
            bullet.position.addScaledVector(
                bulletDirection,
                movementDistance
            );

            // Remove a bala depois de percorrer 1000 unidades
            if (bullet.position.distanceTo(camera.position) > 1000) {

                scene.remove(bullet);

                bullet.geometry.dispose();
                bullet.material.dispose();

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

    var speed = 20;
    const collisionRadius = 1.5;
    const maxRampStep = 2.5;
    let moveForward = false;
    let moveBackward = false;
    let moveLeft = false;
    let moveRight = false;

    window.addEventListener('keydown', (event) => {
        movementControls(event.keyCode, true);

        if (event.keyCode >= 37 && event.keyCode <= 40) {
            event.preventDefault();
        }
    });
    window.addEventListener('keyup', (event) => movementControls(event.keyCode, false));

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

    function getRampHeight(position) {
        rampRaycaster.set(
            new THREE.Vector3(position.x, 100, position.z),
            new THREE.Vector3(0, -1, 0)
        );

        const rampHit = rampRaycaster.intersectObjects(ramps, false)[0];
        return rampHit ? rampHit.point.y : null;
    }

    //Cria tecla pra trocar de câmera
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
            raycaster.ray.origin.copy(controls.object.position);
            const isIntersectingGround = raycaster.intersectObjects([plane, castleGround, bridge]).length > 0;
            const isIntersectingWalls = raycaster.intersectObjects(walls).length > 0;

            const forward = new THREE.Vector3();
            const right = new THREE.Vector3();
            camera.getWorldDirection(forward);
            forward.y = 0;
            forward.normalize();

            right.crossVectors(new THREE.Vector3(0, 1, 0), forward).normalize();

            const desiredMove = new THREE.Vector3();
            if ((moveForward && moveRight) || (moveForward && moveLeft)) desiredMove.addScaledVector(forward, speed / 2 * delta);
            else if (moveForward) desiredMove.addScaledVector(forward, speed * delta);

            if ((moveBackward && moveRight) || (moveBackward && moveLeft)) desiredMove.addScaledVector(forward, -speed / 2 * delta);
            else if (moveBackward) desiredMove.addScaledVector(forward, -speed * delta);

            if (moveRight) desiredMove.addScaledVector(right, -speed * delta);
            if (moveLeft) desiredMove.addScaledVector(right, speed * delta);

            if (desiredMove.lengthSq() > 0) {
                const wallHit = new THREE.Raycaster(
                    camera.position.clone(),
                    desiredMove.clone().normalize(),
                    0,
                    collisionRadius + desiredMove.length() + 0.25
                ).intersectObjects(walls, false)[0];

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
                        ).intersectObjects(walls, false)[0];

                        if (!slideHit) {
                            camera.position.add(slideVector);
                        }
                    }
                }
            }

            const rampHeight = getRampHeight(camera.position);
            const isOnRamp = rampHeight !== null &&
                Math.abs(rampHeight + playerHeight - camera.position.y) <= maxRampStep;
            if (isOnRamp) {
                const desiredHeight = rampHeight + playerHeight;
                camera.position.y = desiredHeight;
            }

            //gravidade
            if (!isIntersectingGround && !isIntersectingWalls && !isOnRamp && camera.position.y > 2.5) {
                camera.position.y -= speed * delta;
                speed += speed * delta * 1.5;
            }
            else {
                speed = 20;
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

    return { update };
}
