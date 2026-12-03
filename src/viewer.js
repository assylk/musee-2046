// Simple inspection viewer for /models/hall.glb (OrbitControls, ambient + point light).
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';

const MODEL_URL = '/models/hall.glb';
const TARGET_SIZE = 20; // largest dimension we want, in world units (≈ metres)

const info = document.getElementById('info');

const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
document.body.appendChild(renderer.domElement);

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x1a1a1f);

const camera = new THREE.PerspectiveCamera(50, window.innerWidth / window.innerHeight, 0.05, 1000);
camera.position.set(15, 12, 15);

const controls = new OrbitControls(camera, renderer.domElement);
controls.enableDamping = true;

scene.add(new THREE.AmbientLight(0xffffff, 1.2));
const point = new THREE.PointLight(0xffffff, 300, 0, 2);
scene.add(point);

new GLTFLoader().load(
  MODEL_URL,
  (gltf) => {
    const model = gltf.scene;

    // --- 3. Log meshes / materials / bounds / triangles -----------------------
    const rows = [];
    let triangles = 0;
    model.traverse((o) => {
      if (!o.isMesh) return;
      const mats = Array.isArray(o.material) ? o.material : [o.material];
      const g = o.geometry;
      const tris = g.index ? g.index.count / 3 : g.attributes.position.count / 3;
      triangles += tris;
      rows.push({ mesh: o.name || '(unnamed)', material: mats.map((m) => m?.name || '(unnamed)').join(', '), triangles: tris });
    });
    console.group(`[viewer] ${rows.length} meshes`);
    console.table(rows);
    console.groupEnd();

    model.updateMatrixWorld(true);
    const box = new THREE.Box3().setFromObject(model);
    const size = box.getSize(new THREE.Vector3());
    const center = box.getCenter(new THREE.Vector3());
    console.log('[viewer] bounding box size (original):', fmt(size), 'center:', fmt(center));
    console.log('[viewer] total triangles:', triangles.toLocaleString());

    // --- 4. Auto-scale / center if needed -------------------------------------
    const maxDim = Math.max(size.x, size.y, size.z);
    let scale = 1;
    if (maxDim > TARGET_SIZE * 5 || maxDim < TARGET_SIZE / 5) {
      scale = TARGET_SIZE / maxDim;
      model.scale.multiplyScalar(scale);
    }
    // Center on X/Z, put the floor at y = 0.
    model.position.set(-center.x * scale, -box.min.y * scale, -center.z * scale);
    model.updateMatrixWorld(true);
    const finalBox = new THREE.Box3().setFromObject(model);
    const finalSize = finalBox.getSize(new THREE.Vector3());
    console.log(`[viewer] applied scale ×${scale.toFixed(4)}; final size:`, fmt(finalSize));

    scene.add(model);

    // Frame the model
    const radius = finalSize.length() / 2;
    controls.target.set(0, finalSize.y / 2, 0);
    camera.position.set(radius * 0.9, radius * 0.8, radius * 0.9);
    camera.near = radius / 500;
    camera.far = radius * 20;
    camera.updateProjectionMatrix();
    point.position.set(0, finalSize.y * 0.9, 0);

    info.textContent = `${rows.length} meshes · ${triangles.toLocaleString()} tris · ${fmt(finalSize)} · scale ×${scale.toFixed(3)}`;
  },
  (e) => { if (e.total) info.textContent = `Loading hall.glb… ${Math.round((e.loaded / e.total) * 100)}%`; },
  (err) => { console.error('[viewer] failed to load', MODEL_URL, err); info.textContent = 'Failed to load hall.glb — see console'; },
);

function fmt(v) { return `${v.x.toFixed(2)} × ${v.y.toFixed(2)} × ${v.z.toFixed(2)}`; }

window.addEventListener('resize', () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
});

renderer.setAnimationLoop(() => {
  controls.update();
  renderer.render(scene, camera);
});
