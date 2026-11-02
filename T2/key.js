import * as THREE from 'three';

const keyRadius = 0.6;
const keyColor = "rgb(255, 210, 60)";
const floatHeight = 1.5;      // altura do centro da chave em relação ao chão
const floatAmplitude = 0.4;   // quanto a chave sobe e desce
const floatSpeed = 2.5;
const pickupRadius = 3;       // distância horizontal para pegar a chave
const pickupHeight = 7;       // diferença de altura máxima (a câmera fica acima do chão)

// Geometria e material são compartilhados entre todas as chaves
const keyGeometry = new THREE.SphereGeometry(keyRadius, 24, 16);
const keyMaterial = new THREE.MeshStandardMaterial({
    color: keyColor,
    // Emissivo: a esfera brilha sozinha, mesmo sem luz na cena
    emissive: keyColor,
    emissiveIntensity: 1.5,
    roughness: 0.4
});

// Gerencia as chaves deixadas pelos inimigos e o contador na interface
export function createKeys({ scene, counterElement }) {
    const keys = [];
    let collected = 0;
    let consumed = 0;
    let collectedBeforeAllKeys = 0;
    let allKeysEnabled = false;
    let time = 0;
    const toPlayer = new THREE.Vector3();

    function updateCounter() {
        if (counterElement) counterElement.textContent = collected;
    }
    updateCounter();

    // Cria uma chave no ponto onde o inimigo morreu (position = pés do inimigo)
    function spawn(position) {
        const key = new THREE.Mesh(keyGeometry, keyMaterial);
        key.position.copy(position);
        key.userData.baseY = position.y + floatHeight;
        // Fase aleatória para as chaves não flutuarem todas juntas
        key.userData.phase = Math.random() * Math.PI * 2;
        scene.add(key);
        keys.push(key);
    }

    function update(delta, playerPosition) {
        time += delta;

        for (let i = keys.length - 1; i >= 0; i--) {
            const key = keys[i];

            // Flutua para cima e para baixo
            key.position.y = key.userData.baseY +
                Math.sin(time * floatSpeed + key.userData.phase) * floatAmplitude;

            // Pega a chave quando o jogador passa por cima dela
            toPlayer.subVectors(playerPosition, key.position);
            const verticalDistance = Math.abs(toPlayer.y);
            const horizontalDistance = toPlayer.setY(0).length();

            if (horizontalDistance < pickupRadius && verticalDistance < pickupHeight) {
                scene.remove(key);
                keys.splice(i, 1);
                if (!allKeysEnabled) collected++;
                updateCounter();
            }
        }
    }

    function toggleAll(totalKeys) {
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
