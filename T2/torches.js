import * as THREE from 'three';
import Fire from '../libs/util/shaders/fire.js';

const FIRE_TEXTURE_PATH = '../assets/textures/fire.png';

export function createTorches(parent, placements) {
    const fireTexture = new THREE.TextureLoader().load(
        FIRE_TEXTURE_PATH,
        undefined,
        undefined,
        (error) => console.error('Failed to load the torch fire texture:', error)
    );
    const woodMaterial = new THREE.MeshStandardMaterial({
        color: 0x4b2d19,
        roughness: 0.9
    });
    const ironMaterial = new THREE.MeshStandardMaterial({
        color: 0x4b4945,
        metalness: 0.65,
        roughness: 0.55
    });
    const shaftGeometry = new THREE.CylinderGeometry(0.09, 0.13, 1.2, 8);
    const cupGeometry = new THREE.CylinderGeometry(0.21, 0.14, 0.22, 8, 1, true);
    const rimGeometry = new THREE.TorusGeometry(0.2, 0.035, 6, 12);
    const fires = [];

    for (const placement of placements) {
        const torch = new THREE.Group();
        torch.position.set(
            placement.x,
            placement.y !== undefined ? placement.y : 0.2,
            placement.z
        );

        const shaft = new THREE.Mesh(shaftGeometry, woodMaterial);
        shaft.position.y = 0.6;
        torch.add(shaft);

        const cup = new THREE.Mesh(cupGeometry, ironMaterial);
        cup.position.y = 1.2;
        torch.add(cup);

        const rim = new THREE.Mesh(rimGeometry, ironMaterial);
        rim.rotation.x = Math.PI / 2;
        rim.position.y = 1.31;
        torch.add(rim);

        const fire = new Fire(fireTexture);
        const flameScale = placement.flameScale || { x: 1, y: 3, z: 1 };
        fire.scale.set(flameScale.x, flameScale.y, flameScale.z);
        fire.position.y = 1.31 + flameScale.y / 2;
        fire.material.defines = {
            ...fire.material.defines,
            ITERATIONS: '12',
            OCTIVES: '2'
        };
        fire.material.needsUpdate = true;
        fire.userData.noShadows = true;
        fire.castShadow = false;
        fire.receiveShadow = false;
        torch.add(fire);
        fires.push(fire);

        const light = new THREE.PointLight(0xff8a35, 2.8, 36, 2);
        light.position.y = 1.5;
        torch.add(light);

        parent.add(torch);
    }

    return {
        update(clock) {
            const elapsedTime = clock.getElapsed();
            for (const fire of fires) fire.update(clock, elapsedTime);
        }
    };
}
