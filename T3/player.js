import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { PointerLockControls } from 'three/addons/controls/PointerLockControls.js';
import { CASTLE_GROUND_HEIGHT } from './castle.js';
import { OBJLoader } from 'three/addons/loaders/OBJLoader.js';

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
    const raycaster = new THREE.Raycaster(new THREE.Vector3(), new THREE.Vector3(0, -1, 0).normalize(), 0, playerHeight + maxStepHeight + 0.1);
    let cameraMode = 'firstPerson';
    let orbit;


    let gun;
    let pontaDaArma;

    const cameraDirection = new THREE.Vector3();
    const pontaDaArmaPosition = new THREE.Vector3();

    function createGun() {

        gun = new THREE.Group();

        gun.position.set(0, -0.75, -2);

        camera.add(gun);
        scene.add(camera);

        const loader = new OBJLoader();

        loader.load(
            './assets/models/crossbow/medieval_crossbow.obj',

            function (object) {

                const crossbowMaterial = new THREE.MeshStandardMaterial({
                    color: 0x795438,
                    roughness: 0.85,
                    metalness: 0.1,
                    side: THREE.DoubleSide
                });

                object.traverse(function (child) {

                    if (child.isMesh) {
                        child.material = crossbowMaterial;
                    }

                });

                const box = new THREE.Box3().setFromObject(object);

                const size = box.getSize(new THREE.Vector3());

                object.position.sub(box.getCenter(new THREE.Vector3()));

                const scale = 1.5 / Math.max(size.x, size.y, size.z);
                object.scale.setScalar(scale);
                object.rotation.y = Math.PI;

                const bolt = object.getObjectByName('bolt');
                if (!bolt) {
                    console.error('Componente "bolt" não encontrado no modelo da besta.');
                    return;
                }
                bolt.position.set(-0.112, 0.032, -0.015);

                gun.add(object);

                pontaDaArma = new THREE.Object3D();

                pontaDaArma.position.set(0, 0, -0.8);

                gun.add(pontaDaArma);

                console.log('Besta OBJ carregada!');
                console.log('Dimensões:', size);
                console.log('Escala aplicada:', scale);

            },

            function (xhr) {
                console.log('Carregamento:', (xhr.loaded / xhr.total * 100).toFixed(2) + '%');
            },

            function (error) {
                console.error('Erro ao carregar a besta OBJ:', error);
            }
        );
    }

    createGun();


    const bullets = [];
    const bulletSpeed = 100;
    const shotCooldownDuration = 0.4;
    let shotCooldownRemaining = 0;

    const bulletRaycaster = new THREE.Raycaster();
    const bulletDirection = new THREE.Vector3();

    function createBullet(position, direction, origin) {
        const bullet = createBolt();

        bullet.position.copy(position);

        bullet.userData.direction = direction.clone().normalize();
        bullet.userData.active = true;
        bullet.userData.previousPosition = origin.clone();

        bullet.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, -1), bullet.userData.direction);

        scene.add(bullet);

        bullets.push(bullet);
    }

    function createBolt() {
        const bolt = new THREE.Group();

        const shaftGeometry = new THREE.CylinderGeometry(0.025, 0.025, 0.8, 8);

        const shaftMaterial = new THREE.MeshStandardMaterial({
            color: 0x795438,
            roughness: 0.8
        });

        const shaft = new THREE.Mesh(shaftGeometry, shaftMaterial);

        shaft.rotation.x = Math.PI / 2;

        bolt.add(shaft);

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

    renderer.domElement.addEventListener('click', function () {

        if (gamePaused) return;
        if (cameraMode === "firstPerson" && !controls.isLocked) {
            controls.lock();
            return;
        }
        if (cameraMode === "firstPerson" && controls.isLocked) {
            shoot();
        }
    });

    function shoot() {

        if (cameraMode !== 'firstPerson' || shotCooldownRemaining > 0) return;

        if (!pontaDaArma) return;

        pontaDaArma.getWorldPosition(pontaDaArmaPosition);

        const shotDirection = camera.getWorldDirection(cameraDirection);

        shotDirection.y += 0.02;

        createBullet(pontaDaArmaPosition, shotDirection, camera.position);
        shotCooldownRemaining = shotCooldownDuration;
    }

    function updateBullets(delta) {
        shotCooldownRemaining = Math.max(0, shotCooldownRemaining - delta);

        for (let i = bullets.length - 1; i >= 0; i--) {

            const bullet = bullets[i];

            if (!bullet.userData.active) {
                continue;
            }

            bulletDirection.copy(bullet.userData.direction);

            const movementDistance = bulletSpeed * delta;

            const previousPosition = bullet.userData.previousPosition;
            const nextPosition = bullet.position.clone().addScaledVector(bulletDirection, movementDistance);
            const segment = nextPosition.clone().sub(previousPosition);

            bulletRaycaster.set(previousPosition, segment.clone().normalize());

            bulletRaycaster.far = segment.length() + 0.5;

            const aliveEnemies = enemies.filter(enemy => !enemy.isDead());
            const targets = walls.concat(...aliveEnemies.map(enemy => enemy.hitboxes));

            const intersections = bulletRaycaster.intersectObjects(targets, true);

            if (intersections.length > 0) {

                const collision = intersections[0];

                const hitEnemy = aliveEnemies.find(enemy => enemy.hitboxes.includes(collision.object));
                if (hitEnemy) hitEnemy.hit();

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

                bullets.splice(i, 1);

                continue;
            }

            bullet.position.copy(nextPosition);
            previousPosition.copy(nextPosition);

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

    const controls = new PointerLockControls(camera, renderer.domElement);
    controls.pointerSpeed = 1.5;

    const firstPersonPosition = new THREE.Vector3();
    const firstPersonQuaternion = new THREE.Quaternion();

    function toggleCamera() {
        if (cameraMode === "firstPerson") {
            switchToOrbit();
        } else {
            switchToFirstPerson();
        }
    }

    function switchToOrbit() {

        firstPersonPosition.copy(camera.position);
        firstPersonQuaternion.copy(camera.quaternion);

        cameraMode = "orbit";

        gun.visible = false;
        crosshair.style.display = 'none';

        controls.enabled = false;

        if (controls.isLocked) {
            controls.unlock();
        }

        orbit.enabled = true;
        orbit.target.set(0, 30 + CASTLE_GROUND_HEIGHT, 0);

        camera.position.set(0, 10 + CASTLE_GROUND_HEIGHT, -200);

        orbit.update();

        blocker.style.display = "none";

        renderer.domElement.style.cursor = "default";
        document.body.style.cursor = "default";
    }

    function switchToFirstPerson() {

        cameraMode = "firstPerson";

        orbit.enabled = false;

        controls.enabled = true;

        gun.visible = true;
        crosshair.style.display = 'block';

        camera.position.copy(firstPersonPosition);

        camera.quaternion.copy(firstPersonQuaternion);

        blocker.style.display = "none";

        controls.lock();
    }

    orbit = new OrbitControls(camera, renderer.domElement);

    orbit.enabled = false;

    orbit.target.set(0, 30 + CASTLE_GROUND_HEIGHT, 0);

    orbit.minDistance = 10;
    orbit.maxDistance = 400;

    orbit.enableRotate = true;

    orbit.enableZoom = true;

    orbit.enablePan = false;

    orbit.maxPolarAngle = Math.PI;

    orbit.minPolarAngle = 0.1;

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

    window.addEventListener("keydown", (event) => {
        if (event.key.toLowerCase() === "c") {
            toggleCamera();
        }
    });

    function moveAnimate(delta) {

        if (gamePaused) return;

        if (cameraMode === "firstPerson") {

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
                const wallHit = new THREE.Raycaster(camera.position.clone(), desiredMove.clone().normalize(), 0, collisionRadius + desiredMove.length() + 0.25).intersectObjects(movementCollisionObjects, false)[0];

                if (!wallHit) {
                    camera.position.add(desiredMove);
                } else {
                    const wallNormal = wallHit.face.normal.clone().transformDirection(wallHit.object.matrixWorld).normalize();
                    const horizontalNormal = wallNormal.clone().setY(0).normalize();
                    const wallTangent = new THREE.Vector3().crossVectors(new THREE.Vector3(0, 1, 0), horizontalNormal).normalize();

                    if (wallTangent.lengthSq() > 0) {
                        const slideDir = wallTangent.dot(desiredMove.clone().setY(0)) >= 0 ? wallTangent : wallTangent.clone().multiplyScalar(-1);
                        const slideVector = slideDir.multiplyScalar(desiredMove.length());
                        const slideHit = new THREE.Raycaster(camera.position.clone(), slideVector.clone().normalize(), 0, collisionRadius + slideVector.length() + 0.25).intersectObjects(movementCollisionObjects, false)[0];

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

    function isActive() {
        return !gamePaused && cameraMode === 'firstPerson';
    }

    return { update, isActive };
}
