import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';

// ASTRO — the sanctuary's guide, as a standing hologram (public/models/astro.glb).
//
// - normalised to ~1.8 m, standing on a floor projector in front of Room 0's
//   panoramic screen
// - 2046 hologram material: #38bdf8 emissive glow, transparent, opacity 0.88;
//   the model's own textures drive the glow so the face and suit stay readable,
//   plus faint moving scanlines
// - every frame: hovers (sin(t·1.8)·0.03), turns smoothly to face the camera,
//   and its emissiveIntensity pulses with the loudness of its voice
//
// Same interface as MnemoFigure in mnemo.js (root, collider, talk, update), so
// the narrator, collisions and movement code don't change.

export const ASTRO_URL = '/models/astro.glb';
const HOLO_COLOR = 0x38bdf8;
const HEIGHT = 1.8;
const BASE_GLOW = 0.55; // emissiveIntensity when silent
const VOICE_GLOW = 2.4; // added at full voice level

/** Load the model once; resolves to null if it's missing or broken. */
export async function loadAstro() {
  try {
    // astro.glb is optimized (meshopt geometry + WebP textures, see models-src/)
    const gltf = await new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).loadAsync(ASTRO_URL);
    return gltf.scene;
  } catch (err) {
    console.warn(`[musee] ${ASTRO_URL} could not be loaded — keeping the procedural hologram.`, err?.message ?? err);
    return null;
  }
}

function makeHoloMaterial(source, uniforms) {
  const map = source?.map ?? null;
  const mat = new THREE.MeshStandardMaterial({
    color: 0x06121c,
    emissive: new THREE.Color(HOLO_COLOR),
    emissiveMap: map, // texture detail shows up as brighter/darker cyan
    emissiveIntensity: BASE_GLOW,
    transparent: true,
    opacity: 0.88,
    roughness: 0.4,
    metalness: 0,
    side: THREE.FrontSide,
    toneMapped: false,
  });
  // faint moving scanlines on top of the glow (world-space, so they stay
  // horizontal while the figure turns)
  mat.onBeforeCompile = (shader) => {
    shader.uniforms.uTime = uniforms.uTime;
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nvarying float vHoloY;')
      .replace('#include <project_vertex>', '#include <project_vertex>\nvHoloY = (modelMatrix * vec4(transformed, 1.0)).y;');
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', '#include <common>\nuniform float uTime;\nvarying float vHoloY;')
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
        float holoScan = 0.78 + 0.22 * sin(vHoloY * 160.0 - uTime * 6.0);
        float holoBand = smoothstep(0.0, 0.06, abs(fract(vHoloY * 0.5 - uTime * 0.3) - 0.5));
        totalEmissiveRadiance *= holoScan * (0.85 + 0.15 * holoBand);`);
  };
  mat.customProgramCacheKey = () => 'astro-holo';
  return mat;
}

export class AstroGuide {
  /** @param {THREE.Object3D} model  the loaded astro.glb scene (used as-is, not cloned) */
  constructor(model) {
    this.uniforms = { uTime: { value: 0 } };
    this.materials = [];
    this.talk = 0; // 0..1, animated by the narrator while a line plays
    this.voiceLevel = 0; // 0..1 loudness from the AnalyserNode (set each frame)
    this._glow = BASE_GLOW;
    this._yaw = 0;

    this.root = new THREE.Group();
    this.root.name = 'ASTRO';

    // --- the figure: hologram materials, normalised height, feet on y = 0
    model.traverse((o) => {
      if (!o.isMesh) return;
      const src = Array.isArray(o.material) ? o.material : [o.material];
      const holo = src.map((m) => makeHoloMaterial(m, this.uniforms));
      this.materials.push(...holo);
      o.material = Array.isArray(o.material) ? holo : holo[0];
      o.frustumCulled = false; // skinned bounds can be wrong after scaling
      o.castShadow = o.receiveShadow = false;
    });
    model.updateMatrixWorld(true);
    const box = new THREE.Box3().setFromObject(model);
    const size = box.getSize(new THREE.Vector3());
    const scale = HEIGHT / Math.max(size.y, 1e-3);
    model.scale.multiplyScalar(scale);
    model.updateMatrixWorld(true);
    box.setFromObject(model);
    const center = box.getCenter(new THREE.Vector3());
    model.position.x -= center.x;
    model.position.z -= center.z;
    model.position.y -= box.min.y;

    this.pivot = new THREE.Group(); // turns to face the visitor
    this.body = new THREE.Group(); // hovers
    this.body.position.y = 0.08;
    this.body.add(model);
    this.pivot.add(this.body);
    this.root.add(this.pivot);

    // --- floor projector + light cone (same look as the procedural figure)
    const disc = new THREE.Mesh(
      new THREE.CylinderGeometry(0.36, 0.4, 0.06, 40),
      new THREE.MeshStandardMaterial({ color: 0x111116, metalness: 0.8, roughness: 0.3 }),
    );
    disc.position.y = 0.03;
    this.collider = disc;
    this.ringMat = new THREE.MeshBasicMaterial({ color: HOLO_COLOR, toneMapped: false });
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.32, 0.012, 6, 48), this.ringMat);
    ring.rotation.x = Math.PI / 2;
    ring.position.y = 0.065;
    this.coneMat = new THREE.MeshBasicMaterial({
      color: HOLO_COLOR, transparent: true, opacity: 0.07, depthWrite: false,
      side: THREE.DoubleSide, blending: THREE.AdditiveBlending, toneMapped: false,
    });
    const cone = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.34, 2.1, 32, 1, true), this.coneMat);
    cone.position.y = 1.05;
    this.root.add(disc, ring, cone);

    this._tmp = new THREE.Vector3();
  }

  /** @param {THREE.Vector3} [lookAt] world position to face (the camera) */
  update(t, dt, lookAt) {
    this.uniforms.uTime.value = t;

    // gentle hover
    this.body.position.y = 0.08 + Math.sin(t * 1.8) * 0.03;

    // turn smoothly toward the visitor (shortest way round)
    if (lookAt && this.root.parent) {
      const p = this.root.worldToLocal(this._tmp.copy(lookAt));
      const target = Math.atan2(p.x, p.z);
      let delta = target - this._yaw;
      delta = Math.atan2(Math.sin(delta), Math.cos(delta));
      this._yaw += delta * (1 - Math.exp(-dt * 2.5));
      this.pivot.rotation.y = this._yaw;
    }

    // glow follows the voice: fast attack, slower release
    const level = Math.max(this.voiceLevel, 0);
    const target = BASE_GLOW + level * VOICE_GLOW;
    const k = 1 - Math.exp(-dt * (target > this._glow ? 28 : 7));
    this._glow += (target - this._glow) * k;
    for (const m of this.materials) m.emissiveIntensity = this._glow;
    this.coneMat.opacity = 0.06 + level * 0.12;
  }
}
