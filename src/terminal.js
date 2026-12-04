import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';

// Room 0's stabilization terminals: "Scifi terminal" by lorib2306 (CC-BY),
// public/models/terminal.glb.
//
// loadTerminal() loads it once and prepares a template:
//  - stood upright, ~1.35 m tall, centred on its footprint, feet on y = 0
//  - turned so its screen faces local +Z (the direction a Borne faces)
//  - `screen`: where the screen surface is (centre, normal, size), so the
//    terminal's live status canvas can be laid exactly on it
// Each Borne then clones it with its own materials (see exhibits.js).

export const TERMINAL_URL = '/models/terminal.glb';
export const TERMINAL_HEIGHT = 1.35;

/** Resolves to the prepared template, or null if the model is missing or broken. */
export async function loadTerminal() {
  try {
    const gltf = await new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).loadAsync(TERMINAL_URL);
    return prepare(gltf.scene);
  } catch (err) {
    console.warn(`[musee] ${TERMINAL_URL} could not be loaded — keeping the procedural kiosks.`, err?.message ?? err);
    return null;
  }
}

const tmpA = new THREE.Vector3(), tmpB = new THREE.Vector3(), tmpC = new THREE.Vector3();
const tmpN = new THREE.Vector3();

/**
 * Dominant face direction of a mesh (in the space `toRoot` maps to): the
 * principal axis of its area-weighted triangle normals. Works for a closed
 * slab, where front and back cancel out in a plain average. Sign is arbitrary.
 */
function dominantNormal(mesh, toRoot, out = new THREE.Vector3()) {
  const pos = mesh.geometry.attributes.position;
  const idx = mesh.geometry.index;
  const m = new THREE.Matrix3().set(0, 0, 0, 0, 0, 0, 0, 0, 0);
  const e = m.elements;
  const tri = idx ? idx.count / 3 : pos.count / 3;
  for (let t = 0; t < tri; t++) {
    const i0 = idx ? idx.getX(t * 3) : t * 3, i1 = idx ? idx.getX(t * 3 + 1) : t * 3 + 1, i2 = idx ? idx.getX(t * 3 + 2) : t * 3 + 2;
    tmpA.fromBufferAttribute(pos, i0).applyMatrix4(toRoot);
    tmpB.fromBufferAttribute(pos, i1).applyMatrix4(toRoot);
    tmpC.fromBufferAttribute(pos, i2).applyMatrix4(toRoot);
    tmpN.subVectors(tmpC, tmpB).cross(tmpA.sub(tmpB));
    const area = tmpN.length();
    if (area < 1e-12) continue;
    const x = tmpN.x / area, y = tmpN.y / area, z = tmpN.z / area;
    // symmetric: column-major and row-major agree
    e[0] += area * x * x; e[3] += area * x * y; e[6] += area * x * z;
    e[1] += area * y * x; e[4] += area * y * y; e[7] += area * y * z;
    e[2] += area * z * x; e[5] += area * z * y; e[8] += area * z * z;
  }
  out.set(0.31, 0.47, 0.83); // power iteration from a generic start
  for (let k = 0; k < 40; k++) out.applyMatrix3(m).normalize();
  return out;
}

function prepare(model) {
  const root = new THREE.Group();
  root.name = 'TerminalTemplate';
  const orient = new THREE.Group(); // turns the model so the screen faces +Z
  orient.add(model);
  root.add(orient);
  root.updateMatrixWorld(true);

  let screenMesh = null;
  model.traverse((o) => {
    if (!o.isMesh) return;
    o.castShadow = o.receiveShadow = false;
    if (!screenMesh && /screen/i.test(o.name)) screenMesh = o;
  });
  if (!screenMesh) model.traverse((o) => { if (o.isMesh && /screen/i.test(o.parent?.name ?? '')) screenMesh = o; });

  // 1. face the screen toward +Z: its dominant face direction, on the side
  //    away from the body's centre (the screen leans out over the front)
  if (screenMesh) {
    const n = dominantNormal(screenMesh, screenMesh.matrixWorld);
    const body = new THREE.Box3().setFromObject(model).getCenter(new THREE.Vector3());
    const sc = new THREE.Box3().setFromObject(screenMesh).getCenter(new THREE.Vector3());
    tmpA.subVectors(sc, body).setY(0);
    const flat = tmpB.set(n.x, 0, n.z);
    if (flat.dot(tmpA) < 0) n.negate();
    if (Math.hypot(n.x, n.z) > 1e-3) orient.rotation.y = -Math.atan2(n.x, n.z);
  }
  root.updateMatrixWorld(true);

  // 2. ~1.35 m tall, centred on its footprint, standing on y = 0
  const box = new THREE.Box3().setFromObject(orient);
  const size = box.getSize(new THREE.Vector3());
  const s = TERMINAL_HEIGHT / Math.max(size.y, 1e-3);
  orient.scale.setScalar(s);
  root.updateMatrixWorld(true);
  box.setFromObject(orient);
  const c = box.getCenter(new THREE.Vector3());
  orient.position.set(-c.x, -box.min.y, -c.z);
  root.updateMatrixWorld(true);
  const footprint = new THREE.Box3().setFromObject(orient).getSize(new THREE.Vector3());

  // 3. the screen surface, in template space: centre, outward normal, size
  let screen = null;
  if (screenMesh) {
    const toRoot = screenMesh.matrixWorld; // root sits at the origin
    const normal = dominantNormal(screenMesh, toRoot);
    const sbox = new THREE.Box3().setFromObject(screenMesh);
    const center = sbox.getCenter(new THREE.Vector3());
    if (normal.dot(tmpA.set(0, 0, 1)) < 0) normal.negate();
    // extents along the screen's own axes (u: horizontal, v: up the slant)
    const u = new THREE.Vector3(0, 1, 0).cross(normal).normalize();
    const v = new THREE.Vector3().crossVectors(normal, u).normalize();
    const pos = screenMesh.geometry.attributes.position;
    let uMin = Infinity, uMax = -Infinity, vMin = Infinity, vMax = -Infinity, nMax = -Infinity;
    for (let i = 0; i < pos.count; i++) {
      tmpA.fromBufferAttribute(pos, i).applyMatrix4(toRoot).sub(center);
      const pu = tmpA.dot(u), pv = tmpA.dot(v), pn = tmpA.dot(normal);
      uMin = Math.min(uMin, pu); uMax = Math.max(uMax, pu);
      vMin = Math.min(vMin, pv); vMax = Math.max(vMax, pv);
      nMax = Math.max(nMax, pn);
    }
    // centre of the face, nudged just in front of the frontmost point
    const face = center.clone().addScaledVector(u, (uMin + uMax) / 2).addScaledVector(v, (vMin + vMax) / 2).addScaledVector(normal, nMax + 0.004);
    screen = { center: face, normal, up: v, width: uMax - uMin, height: vMax - vMin };
  }

  return { root, screen, footprint };
}
