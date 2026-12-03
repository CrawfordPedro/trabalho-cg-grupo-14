import * as THREE from 'three';

export function createSceneShaders(scene) {
    let dayFactor = 1;

    const sky = new THREE.Mesh(
        new THREE.SphereGeometry(950, 24, 12),
        new THREE.ShaderMaterial({
            side: THREE.BackSide,
            depthWrite: false,
            uniforms: {
                uDayFactor: { value: 1 },
                uTime: { value: 0 },
            },
            vertexShader: `
                varying vec3 vPosition;
                void main() {
                    vPosition = position;
                    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
                }
            `,
            fragmentShader: `
                uniform float uDayFactor;
                uniform float uTime;
                varying vec3 vPosition;

                float hash(vec3 p) {
                    p = fract(p * 0.3183099 + 0.1);
                    p *= 17.0;
                    return fract(p.x * p.y * p.z * (p.x + p.y + p.z));
                }

                void main() {
                    vec3 dir = normalize(vPosition);
                    float horizon = smoothstep(-0.18, 0.42, dir.y);
                    vec3 daySky = mix(vec3(0.72, 0.86, 1.0), vec3(0.05, 0.28, 0.68), horizon);
                    vec3 nightSky = mix(vec3(0.025, 0.035, 0.12), vec3(0.002, 0.008, 0.035), horizon);
                    vec3 color = mix(nightSky, daySky, uDayFactor);

                    vec2 cloudUv = vec2(atan(dir.z, dir.x), asin(dir.y));
                    float clouds = sin(cloudUv.x * 5.0 + uTime * 0.025) *
                                   sin(cloudUv.y * 9.0 - uTime * 0.015);
                    clouds = smoothstep(0.18, 0.8, clouds) * 0.22 * uDayFactor;
                    color = mix(color, vec3(1.0), clouds);

                    float stars = step(0.992, hash(floor(dir * 260.0)));
                    stars *= smoothstep(0.15, 0.8, dir.y) * (1.0 - uDayFactor);
                    gl_FragColor = vec4(color + stars * 0.8, 1.0);
                }
            `,
        })
    );
    sky.name = 'AnimatedDayNightSky';
    sky.renderOrder = -1000;
    sky.userData.noShadows = true;
    scene.add(sky);

    const water = new THREE.Mesh(
        new THREE.PlaneGeometry(400, 600, 32, 48),
        new THREE.ShaderMaterial({
            side: THREE.DoubleSide,
            transparent: true,
            depthWrite: false,
            uniforms: {
                uTime: { value: 0 },
            },
            vertexShader: `
                uniform float uTime;
                varying vec2 vUv;
                void main() {
                    vUv = uv;
                    vec3 p = position;
                    p.z += sin(p.x * 0.08 + uTime) * 0.35;
                    p.z += cos(p.y * 0.07 - uTime * 0.8) * 0.25;
                    gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
                }
            `,
            fragmentShader: `
                uniform float uTime;
                varying vec2 vUv;
                void main() {
                    float ripple = sin((vUv.x + vUv.y) * 70.0 - uTime * 2.0) * 0.5 + 0.5;
                    vec3 color = mix(vec3(0.02, 0.20, 0.29), vec3(0.18, 0.58, 0.68), ripple * 0.35);
                    gl_FragColor = vec4(color, 0.88);
                }
            `,
        })
    );
    water.rotation.x = -Math.PI / 2;
    water.position.y = 6.5;
    water.name = 'AnimatedCastleWater';
    water.userData.noShadows = true;
    scene.add(water);

    return {
        setDay(isDay) {
            dayFactor = isDay ? 1 : 0;
        },
        update(camera, delta, elapsed) {
            sky.position.copy(camera.position);
            sky.material.uniforms.uTime.value = elapsed;
            sky.material.uniforms.uDayFactor.value = THREE.MathUtils.lerp(
                sky.material.uniforms.uDayFactor.value,
                dayFactor,
                1 - Math.exp(-delta * 2)
            );
            water.material.uniforms.uTime.value += delta * 0.45;
        },
    };
}