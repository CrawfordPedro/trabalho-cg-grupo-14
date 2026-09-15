import * as THREE from  'three';
import { OrbitControls } from '../build/jsm/controls/OrbitControls.js';
import {PointerLockControls} from '../build/jsm/controls/PointerLockControls.js';
import {initRenderer, 
        initDefaultBasicLight,
        setDefaultMaterial,
        onWindowResize,} from "../libs/util/util.js";

let scene, material, light, orbit; // Initial variables
scene = new THREE.Scene();    // Create main scene
material = setDefaultMaterial(); // create a basic material
light = initDefaultBasicLight(scene); // Create a basic light to illuminate the scene
var renderer = initRenderer("rgb(70, 150, 240)");

const camera = new THREE.PerspectiveCamera(45, window.innerWidth / window.innerHeight, 0.1, 1000);
camera.position.set(-5, 2, -5);
camera.lookAt(new THREE.Vector3(0, 2, 0));

const loader = new THREE.TextureLoader();
const groundTexture = loader.load('../assets/textures/wood.png');
groundTexture.colorSpace = THREE.SRGBColorSpace;
groundTexture.wrapS = THREE.MirroredRepeatWrapping;
groundTexture.wrapT = THREE.RepeatWrapping;
groundTexture.repeat.set(8, 8);

const raycaster = new THREE.Raycaster(
    new THREE.Vector3(),
    new THREE.Vector3(0, -1, 0).normalize(),
    0,
    2
);

// let gun = new THREE.CylinderGeometry(0.3, 0.3, 6.0, 32); // Create an empty object to hold the gun model
// function createGun(gun, material) {
// gun = new THREE.Mesh(gun, material); // Create the gun mesh
// gun.position.set(0, -0.75, -1.5); // Set the position of the gun
// gun.scale.set(0.5, 0.5, 0.5); // Set the scale of the gun
// gun.rotation.x = -Math.PI / 2; // Rotate the gun to face forward
// camera.add(gun); // Add the gun to the camera so it moves with it
// scene.add(camera); // Add the camera (with the gun) to the scene
// }
//createGun(gun, material); // Call the function to create the gun


//create gun
let gun;
let muzzle;

const gunRaycaster = new THREE.Raycaster();

const cameraDirection = new THREE.Vector3();
const muzzlePosition = new THREE.Vector3();
const shotDirection = new THREE.Vector3();

const shootableObjects = [];
function createGun(geometry, material) {

    gun = new THREE.Mesh(geometry, material);

    gun.position.set(0, -0.75, -1.5);
    gun.scale.set(0.5, 0.5, 0.5);
    gun.rotation.x = -Math.PI / 2;

    muzzle = new THREE.Object3D();

    // ponta da arma
    muzzle.position.set(0, 0, -1.5);

    gun.add(muzzle);

    camera.add(gun);
    scene.add(camera);
}

const gunGeometry = new THREE.CylinderGeometry(
    0.3,
    0.3,
    6.0,
    32
);

createGun(gunGeometry, material);

//create bullets
const bullets = [];
const bulletSpeed = 100;

function createBullet(position, direction) {

    const bulletGeometry = new THREE.SphereGeometry(0.5, 8, 8);

    const bulletMaterial = new THREE.MeshBasicMaterial({
        color: 0x000000
    });

    const bullet = new THREE.Mesh(
        bulletGeometry,
        bulletMaterial
    );

    bullet.position.copy(position);

    // Guardamos a direção da bala
    bullet.userData.direction = direction.clone();

    scene.add(bullet);

    bullets.push(bullet);
}


//shoot
window.addEventListener('click', shoot);

function shoot() {

    // Não atira se o mouse não estiver capturado
    if (!controls.isLocked) return;

    // ==========================================
    // 1. Encontrar para onde a mira está olhando
    // ==========================================

    camera.getWorldDirection(cameraDirection);

    gunRaycaster.set(
        camera.position,
        cameraDirection
    );

    const targetIntersects =
        gunRaycaster.intersectObjects(
            shootableObjects,
            true
        );

    // ==========================================
    // 2. Descobrir o ponto de destino
    // ==========================================

    let target;

    if (targetIntersects.length > 0) {

        // A mira acertou algum objeto
        target = targetIntersects[0].point.clone();

        console.log(
            "Alvo:",
            targetIntersects[0].object
        );

    } else {

        // Não acertou nada.
        // Criamos um ponto 1000 unidades à frente.

        target = camera.position.clone()
            .add(
                cameraDirection.clone().multiplyScalar(1000)
            );
    }

    // ==========================================
    // 3. Posição da ponta da arma
    // ==========================================

    muzzle.getWorldPosition(muzzlePosition);

    // ==========================================
    // 4. Direção: arma -> alvo
    // ==========================================

    shotDirection
        .subVectors(target, muzzlePosition)
        .normalize();

    createBullet(muzzlePosition, shotDirection);

    // ==========================================
    // 5. Raycast real do tiro
    // ==========================================

    gunRaycaster.set(
        muzzlePosition,
        shotDirection
    );



    const shotIntersects =
        gunRaycaster.intersectObjects(
            shootableObjects,
            true
        );

    if (shotIntersects.length > 0) {

        console.log(
            "TIRO ACERTOU:",
            shotIntersects[0].object
        );

        console.log(
            "Ponto do impacto:",
            shotIntersects[0].point
        );
    }
}

function updateBullets(delta) {

    for (let i = bullets.length - 1; i >= 0; i--) {

        const bullet = bullets[i];

        bullet.position.add(
            bullet.userData.direction
                .clone()
                .multiplyScalar(bulletSpeed * delta)
        );

        // Remove a bala depois de 1000 unidades
        if (bullet.position.distanceTo(camera.position) > 1000) {

            scene.remove(bullet);

            bullet.geometry.dispose();
            bullet.material.dispose();

            bullets.splice(i, 1);
        }
    }
}




// Listen window size changes
window.addEventListener( 'resize', function(){onWindowResize(camera, renderer)}, false );

// Show axes (parameter is size of each axis)
let axesHelper = new THREE.AxesHelper( 12 );
scene.add( axesHelper );

const planeGeometry = new THREE.PlaneGeometry(50, 50, 5);
const planeMaterial = new THREE.MeshLambertMaterial({
    map: groundTexture
});
const ground = new THREE.Mesh(planeGeometry, planeMaterial);
ground.position.set(0, 0, 0);
ground.rotation.x = -0.5 * Math.PI;
scene.add(ground);


const controls = new PointerLockControls(camera, renderer.domElement);
controls.pointerSpeed = 1.5;

const blocker = document.getElementById('blocker');
const instructions = document.getElementById('instructions');

instructions.addEventListener('click', function () {
    controls.lock();
}, false);

controls.addEventListener('lock', function () {
    blocker.style.display = 'none';
});

controls.addEventListener('unlock', function () {
    blocker.style.display = 'block';
});

const speed = 20;
let moveForward = false;
let moveBackward = false;
let moveLeft = false;
let moveRight = false;
let moveUp = false;
let moveDown = false;

window.addEventListener('keydown', (event) => movementControls(event.keyCode, true));
window.addEventListener('keyup', (event) => movementControls(event.keyCode, false));

function movementControls(key, value) {
    switch (key) {
        case 87: // W
            moveForward = value;
            break;
        case 83: // S
            moveBackward = value;
            break;
        case 65: // A
            moveLeft = value;
            break;
        case 68: // D
            moveRight = value;
            break;
        case 32:
            moveUp = value;
            break;
        case 16:
            moveDown = value;
            break;
    }
}

function moveAnimate(delta) {
    raycaster.ray.origin.copy(controls.object.position);
    const isIntersectingGround = raycaster.intersectObjects(ground).length > 0;
    //const isIntersectingRamp = raycaster.intersectObject(ramp).length > 0;

    if (moveForward) {
        controls.moveForward(speed * delta);
    }
    else if (moveBackward) {
        controls.moveForward(speed * -1 * delta);
    }

    if (moveRight) {
        controls.moveRight(speed * delta);
    }
    else if (moveLeft) {
        controls.moveRight(speed * -1 * delta);
    }

    if (moveUp && camera.position.y <= 100) {
        camera.position.y += speed * delta;
    }
    else if (moveDown && !isIntersectingGround) {
        camera.position.y -= speed * delta;
    }
//gravity code
   // if(!isIntersectingGround) {
     //   camera.position.y -= speed * delta;
    //}
}
const clock = new THREE.Timer();
render();
function render()
{
    clock.update();

    const delta = clock.getDelta();

    if (controls.isLocked) {
        moveAnimate(delta);
    }

    updateBullets(delta);

    requestAnimationFrame(render);

    renderer.render(scene, camera);
}