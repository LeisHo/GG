// Living Globe — 3D globe renderer (Three.js). Phase 1.

import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';

export const GLOBE_RADIUS = 5;

export function createGlobe(container) {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x05070d);

  const camera = new THREE.PerspectiveCamera(
    50,
    window.innerWidth / window.innerHeight,
    0.1,
    1000
  );
  camera.position.set(0, 0, GLOBE_RADIUS * 3);

  const renderer = new THREE.WebGLRenderer({ antialias: true });
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.setPixelRatio(window.devicePixelRatio);
  container.appendChild(renderer.domElement);

  const controls = new OrbitControls(camera, renderer.domElement);
  controls.enableDamping = true;
  controls.minDistance = GLOBE_RADIUS * 1.4;
  controls.maxDistance = GLOBE_RADIUS * 8;

  scene.add(new THREE.AmbientLight(0x556677, 1.2));
  const sun = new THREE.DirectionalLight(0xffffff, 1.1);
  sun.position.set(6, 5, 7);
  scene.add(sun);

  const globeMesh = new THREE.Mesh(
    new THREE.SphereGeometry(GLOBE_RADIUS, 48, 48),
    new THREE.MeshStandardMaterial({ color: 0x1c4f6b, roughness: 0.85, metalness: 0.05 })
  );
  scene.add(globeMesh);

  window.addEventListener('resize', () => {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);
  });

  function render() {
    controls.update();
    renderer.render(scene, camera);
  }

  return { scene, camera, renderer, controls, globeMesh, render };
}
