import * as THREE from 'three';

const keyRadius = 0.6;
const keyColor = "rgb(255, 210, 60)";
const floatHeight = 1.5;
const floatAmplitude = 0.4;
const floatSpeed = 2.5;
const pickupRadius = 3;
const pickupHeight = 7;

const keyGeometry = new THREE.SphereGeometry(keyRadius, 24, 16);
const keyMaterial = new THREE.MeshPhongMaterial({
    color: keyColor,
    emissive: keyColor,
    emissiveIntensity: 3,
    shininess: 60
});

export function createKeys({ scene, counterElement, onCollect }) {
    const keys = [];
    let collected = 0;
    let consumed = 0;
    let collectedBeforeAllKeys = 0;
    let allKeysEnabled = false;
    let totalKeys = null;
    let time = 0;
    const toPlayer = new THREE.Vector3();

    function updateCounter() {
        if (counterElement) counterElement.textContent = collected;
    }
    updateCounter();

    function spawn(position) {
        const actualCollected = allKeysEnabled ? collectedBeforeAllKeys : collected;
        if (totalKeys !== null && consumed + actualCollected + keys.length >= totalKeys) return;

        const key = new THREE.Mesh(keyGeometry, keyMaterial);
        key.add(new THREE.PointLight(0xffb52e, 3, 12));
        key.position.copy(position);
        key.userData.baseY = position.y + floatHeight;
        key.userData.phase = Math.random() * Math.PI * 2;
        scene.add(key);
        keys.push(key);
    }

    function update(delta, playerPosition) {
        time += delta;

        for (let i = keys.length - 1; i >= 0; i--) {
            const key = keys[i];

            key.position.y = key.userData.baseY +
                Math.sin(time * floatSpeed + key.userData.phase) * floatAmplitude;

            toPlayer.subVectors(playerPosition, key.position);
            const verticalDistance = Math.abs(toPlayer.y);
            const horizontalDistance = toPlayer.setY(0).length();

            if (horizontalDistance < pickupRadius && verticalDistance < pickupHeight) {
                scene.remove(key);
                keys.splice(i, 1);
                let wasCollected = false;
                if (allKeysEnabled) {
                    if (totalKeys === null || consumed + collectedBeforeAllKeys < totalKeys) {
                        collectedBeforeAllKeys++;
                        wasCollected = true;
                    }
                } else if (totalKeys === null || consumed + collected < totalKeys) {
                    collected++;
                    wasCollected = true;
                }
                updateCounter();
                if (wasCollected && onCollect) onCollect();
            }
        }
    }

    function toggleAll(keyLimit) {
        totalKeys = keyLimit;
        const availableKeys = Math.max(0, totalKeys - consumed);

        if (allKeysEnabled) {
            collected = Math.min(collectedBeforeAllKeys, availableKeys);
        } else {
            collectedBeforeAllKeys = collected;
            collected = availableKeys;
        }

        allKeysEnabled = !allKeysEnabled;
        updateCounter();
    }

    function getCount() {
        return collected;
    }

    function consume(count) {
        if (collected < count) return false;

        collected -= count;
        consumed += count;
        updateCounter();
        return true;
    }

    return { spawn, update, getCount, consume, toggleAll };
}
