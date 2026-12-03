import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { computeBoundsTree, disposeBoundsTree, acceleratedRaycast } from 'three-mesh-bvh';
import { gsap } from 'gsap';
import { ROOMS, PROLOGUE_SCRIPT, FINALE_LINES, CUES, EARTH_SCREEN, CREDITS_NOTE, GUIDE_NAME } from './rooms.js';
import { Player } from './player.js';
import { Door, DOOR_X } from './doors.js';
import { Exhibit, Borne, EXHIBIT_SPOTS, FOCUS_DIST } from './exhibits.js';
import { MnemoFigure, MnemoOrb, Narrator } from './mnemo.js';
import { AudioFX } from './audio.js';
import { createIntro } from './intro/intro.js';
import { FONT, loadFonts, drawBox, drawCheck, drawBrackets } from './typeface.js';
import { playAwakening } from './awakening.js';

// Museum of Human Achievements, 2046 — see SCENARIO.md (text: src/scenario.js).
// Prologue (2026 terminal) → entrance flight (src/intro) → Room 0, the
// Stabilization Chamber (4 terminals) → 5 era halls walked backward in time
// (2046 → 2006), each unlocked by viewing its 4 discoveries → return portal →
// finale. ("borne" in the code = stabilization terminal.)

// Fast raycasts (collision + picking) through a BVH on every geometry.
THREE.BufferGeometry.prototype.computeBoundsTree = computeBoundsTree;
THREE.BufferGeometry.prototype.disposeBoundsTree = disposeBoundsTree;
THREE.Mesh.prototype.raycast = acceleratedRaycast;

const HALL_URL = '/models/hall.glb';
const REDUCED_MOTION = matchMedia('(prefers-reduced-motion: reduce)').matches;
const BASE_FOV = 75;
const PREV_PORTAL_COLOR = 0xfbbf24; // previous portal: always open, warm gold
const RETURN_PORTAL_COLOR = 0xfff1c9; // "halo blanc et or intense"

// ---------------------------------------------------------------------------
// hall.glb layout, in the model's own coordinates (metres). The walkable part
// is the corridor along +X: vestibule at x ≈ 8.4…12, escalators in the middle
// (z ≈ -1.5…1), the big wall screen at x = -3.56 facing +X, and a sliding door
// on each side wall at x ≈ 0.7 (z = ±4) leading to the previous / next hall.
// ---------------------------------------------------------------------------
const HALL = {
  screenMesh: 'yang_0220124', // 7.2 × 2.8 m emissive panel, gets the room's content
  screen: new THREE.Vector3(-3.56, 1.74, 0),
  entry: new THREE.Vector3(10.2, 0, 0), // vestibule
  spawn: new THREE.Vector3(2.3, 0, 0), // facing the guide (3.4 m) and the big screen behind them
  keyLight: new THREE.Vector3(3, 3.1, 0),
  screenGlow: new THREE.Vector3(-1.8, 2.2, 0),
  mnemo: new THREE.Vector3(-1.1, 0, 0), // hologram in front of the big screen
  orb: new THREE.Vector3(-0.6, 2.1, -1.4), // the guide's orb in the era halls
  bounds: { minX: -3.2, maxX: 11.6, minZ: -3.62, maxZ: 3.62 },
  neons: [-3.1, 4.4, 8.1], // vertical neon tubes along both side walls
  // Parts of hall.glb we don't want in the museum, by node number
  // (yang_0220NNN, inclusive ranges). Removed at load; the .glb is untouched.
  strip: [
    [7, 121], // the twin escalators: bodies, steps, landing plates, side wall, light studs
    [164, 164], // the standing human figure on the escalator
  ],
};
// Rooms are rotated so model +X runs along world +Z: a yaw in hall
// coordinates converts to world space by subtracting 90°.
const yawToWorld = (localYaw) => localYaw - Math.PI / 2;
const hex = (c) => '#' + new THREE.Color(c).getHexString();

// ---------------------------------------------------------------------------
// Renderer / scene / camera
// ---------------------------------------------------------------------------
const canvas = document.getElementById('webgl');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 0.8;
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.localClippingEnabled = true; // door leaves slide up into the wall

const scene = new THREE.Scene();
const fogColor = new THREE.Color(ROOMS[0].fog.color);
scene.fog = new THREE.FogExp2(fogColor.getHex(), ROOMS[0].fog.density);
scene.background = fogColor;

const pmrem = new THREE.PMREMGenerator(renderer);
scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
scene.environmentIntensity = 0.3;

const hemi = new THREE.HemisphereLight(0xffffff, 0x111118, 0.35);
scene.add(hemi);

// One shared light rig that follows the current room (constant light count:
// no shader recompiles when moving between rooms).
const keyLight = new THREE.PointLight(ROOMS[0].light, 0, 18, 2);
const screenGlow = new THREE.PointLight(ROOMS[0].light, 0, 8, 2);
scene.add(keyLight, screenGlow);
const lights = { key: 0, glow: 0 };

const camera = new THREE.PerspectiveCamera(BASE_FOV, window.innerWidth / window.innerHeight, 0.05, 120);
const player = new Player(camera, canvas);
const audio = new AudioFX();

// ---------------------------------------------------------------------------
// Hall model (or placeholder)
// ---------------------------------------------------------------------------
/** Remove the HALL.strip nodes (escalators, figure) and free their GPU data. */
function stripHall(root) {
  const doomed = [];
  root.traverse((o) => {
    const m = /^yang_0220(\d{3})$/.exec(o.name);
    if (m && HALL.strip.some(([a, b]) => +m[1] >= a && +m[1] <= b)) doomed.push(o);
  });
  for (const o of doomed) {
    o.traverse((c) => {
      if (!c.isMesh) return;
      c.geometry.dispose();
      (Array.isArray(c.material) ? c.material : [c.material]).forEach((mat) => mat.dispose());
    });
    o.removeFromParent();
  }
  console.info(`[musee] Stripped ${doomed.length} nodes from the hall (escalators, figure)`);
}

async function loadHallTemplate() {
  try {
    const gltf = await new GLTFLoader().loadAsync(HALL_URL);
    console.info(`[musee] Loaded ${HALL_URL}`);
    stripHall(gltf.scene);
    return gltf.scene;
  } catch (err) {
    console.warn(`[musee] ${HALL_URL} not found or invalid — using placeholder.`, err?.message ?? err);
    return makePlaceholderHall();
  }
}

/** Box corridor with the same key dimensions as hall.glb. */
function makePlaceholderHall() {
  const group = new THREE.Group();
  group.name = 'PlaceholderHall';
  const mat = new THREE.MeshStandardMaterial({ color: 0x2a2a30, roughness: 0.4, side: THREE.BackSide });
  const shell = new THREE.Mesh(new THREE.BoxGeometry(15.5, 3.5, 8), mat);
  shell.position.set(4.2, 1.75, 0);
  group.add(shell);
  const screen = new THREE.Mesh(new THREE.PlaneGeometry(7.2, 2.8), new THREE.MeshBasicMaterial());
  screen.name = HALL.screenMesh;
  screen.position.copy(HALL.screen).setX(HALL.screen.x + 0.02);
  screen.rotation.y = Math.PI / 2;
  group.add(screen);
  return group;
}

function logMeshNames(root) {
  const rows = [];
  root.traverse((o) => {
    if (!o.isMesh) return;
    const mats = Array.isArray(o.material) ? o.material : [o.material];
    rows.push({ name: o.name || '(unnamed)', material: mats.map((m) => m?.name || m?.type).join(', '), vertices: o.geometry?.attributes?.position?.count ?? 0 });
  });
  console.groupCollapsed(`[musee] Hall meshes (${rows.length})`);
  console.table(rows);
  console.groupEnd();
}

/** Deep clone that also clones materials, so each room can be tinted independently. */
function cloneWithMaterials(source) {
  const copy = source.clone(true);
  copy.traverse((o) => {
    if (!o.isMesh) return;
    o.material = Array.isArray(o.material) ? o.material.map((m) => m.clone()) : o.material.clone();
  });
  return copy;
}

// ---------------------------------------------------------------------------
// Room placement: halls chained one model-length apart along -Z.
// Model (x, y, z) → world (-z, y, x - i·spacing). Only one hall is visible.
// ---------------------------------------------------------------------------
let roomSpacing = 24;
const hallToWorld = (i, v, t = new THREE.Vector3()) => t.set(-v.z, v.y, v.x - i * roomSpacing);
const worldToHall = (i, v, t = new THREE.Vector3()) => t.set(v.z + i * roomSpacing, v.y, -v.x);

// ---------------------------------------------------------------------------
// Wall screens (2048 × 800 canvas on the 7.2 × 2.8 m panel)
// ---------------------------------------------------------------------------
function makeScreenCanvas() {
  const c = document.createElement('canvas');
  c.width = 2048; c.height = 800;
  const texture = new THREE.CanvasTexture(c);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.flipY = false; // glTF UV convention
  texture.anisotropy = renderer.capabilities.getMaxAnisotropy();
  return { canvas: c, ctx: c.getContext('2d'), texture };
}

/** Era halls: years, title, the 4 discoveries (marked when viewed), barrier state. */
class EraScreen {
  constructor(room) {
    Object.assign(this, makeScreenCanvas());
    this.room = room; // runtime room (data + progress)
    this.reveal = 0;
    this.draw();
  }

  draw() {
    const { ctx: g } = this;
    const { data } = this.room;
    const w = 2048, h = 800;
    const accent = hex(data.light);
    const stage = this.reveal * 6;

    g.fillStyle = '#05070c';
    g.fillRect(0, 0, w, h);
    g.globalAlpha = 0.05 + 0.1 * (1 - Math.min(stage, 1));
    g.fillStyle = accent;
    for (let y = 0; y < h; y += 8) g.fillRect(0, y, w, 1);

    // standby
    g.globalAlpha = 1 - Math.min(stage * 2, 1);
    g.font = `700 40px ${FONT.mono}`;
    g.fillText('MNÉMO SANCTUARY // STANDBY', 200, 420);

    const head = THREE.MathUtils.clamp(stage, 0, 1);
    g.globalAlpha = head;
    drawBrackets(g, 120, 90, w - 240, h - 180, 48, accent, 4);
    g.fillStyle = accent;
    g.font = `700 36px ${FONT.mono}`;
    g.fillText(`ROOM ${String(this.room.index).padStart(2, '0')} // ERA ARCHIVE`, 200, 170);
    g.font = `64px ${FONT.display}`;
    g.fillText(data.years, 200, 250);
    g.fillStyle = '#e5e7eb';
    g.font = `500 78px ${FONT.ui}`;
    g.fillText(data.title.slice(0, Math.ceil(data.title.length * head)), 200, 345, 1650);
    g.fillStyle = accent;
    g.fillRect(200, 375, 160 * head, 4);

    this.room.exhibits.forEach((ex, i) => {
      const a = THREE.MathUtils.clamp(stage - 1 - i, 0, 1);
      if (a <= 0) return;
      const col = i % 2, row = Math.floor(i / 2);
      const x = 200 + col * 860 + (1 - a) * 40, y = 460 + row * 82;
      g.globalAlpha = a;
      drawBox(g, x, y - 30, 30, ex.visited ? accent : 'rgba(229,231,235,0.45)', ex.visited);
      if (ex.visited) drawCheck(g, x + 4, y - 26, 22, '#05070c', 4);
      g.fillStyle = ex.visited ? accent : 'rgba(229,231,235,0.85)';
      g.font = `700 36px ${FONT.mono}`;
      g.fillText(ex.data.year, x + 52, y, 120);
      g.fillStyle = ex.visited ? '#e5e7eb' : 'rgba(229,231,235,0.7)';
      g.font = `400 40px ${FONT.ui}`;
      g.fillText(ex.data.title, x + 160, y, 640);
    });

    const st = THREE.MathUtils.clamp(stage - 5, 0, 1);
    g.globalAlpha = st;
    g.font = `700 36px ${FONT.mono}`;
    const ok = this.room.complete;
    const c = ok ? '#4ade80' : '#f87171';
    drawBox(g, 200, 650, 26, c, true);
    g.fillStyle = c;
    g.fillText(ok ? `PORTAL OPEN  //  ${this.room.nextLabel}` : `UNSTABLE BARRIER  //  DISCOVERIES ${this.room.viewed}/4`, 250, 675, 1600);
    g.globalAlpha = 1;
    this.texture.needsUpdate = true;
  }

  boot() {
    if (this.booted) return;
    this.booted = true;
    gsap.to(this, { reveal: 1, duration: 3.2, ease: 'none', onUpdate: () => this.draw() });
  }

  shutdown() { this.booted = false; gsap.killTweensOf(this); this.reveal = 0; this.draw(); }
  refresh() { this.draw(); }
  update() {}
}

// --- "Terre en 2046": painted once, shown with interference until stabilised
function fbm(x, y, seed) {
  const h = (a, b) => { const s = Math.sin(a * 127.1 + b * 311.7 + seed) * 43758.5453; return s - Math.floor(s); };
  const n = (px, py) => {
    const ix = Math.floor(px), iy = Math.floor(py), fx = px - ix, fy = py - iy;
    const ux = fx * fx * (3 - 2 * fx), uy = fy * fy * (3 - 2 * fy);
    return (h(ix, iy) * (1 - ux) + h(ix + 1, iy) * ux) * (1 - uy) + (h(ix, iy + 1) * (1 - ux) + h(ix + 1, iy + 1) * ux) * uy;
  };
  let v = 0, a = 0.5, f = 1;
  for (let i = 0; i < 5; i++) { v += a * n(x * f, y * f); f *= 2; a *= 0.5; }
  return v;
}

function paintEarth2046() {
  const c = document.createElement('canvas');
  c.width = 2048; c.height = 800;
  const g = c.getContext('2d');
  g.fillStyle = '#02040a';
  g.fillRect(0, 0, 2048, 800);
  for (let i = 0; i < 500; i++) {
    g.fillStyle = `rgba(255,255,255,${Math.random() * 0.7})`;
    g.fillRect(Math.random() * 2048, Math.random() * 800, 1.5, 1.5);
  }
  const cx = 640, cy = 400, R = 300;
  // atmosphere glow
  const glow = g.createRadialGradient(cx, cy, R * 0.9, cx, cy, R * 1.35);
  glow.addColorStop(0, 'rgba(110,200,255,0.55)');
  glow.addColorStop(1, 'rgba(110,200,255,0)');
  g.fillStyle = glow;
  g.fillRect(0, 0, 2048, 800);
  // back half of the orbital solar ring
  const ring = (front) => {
    g.save();
    g.translate(cx, cy);
    g.rotate(-0.28);
    g.beginPath();
    g.ellipse(0, 0, R * 1.65, R * 0.33, 0, front ? 0 : Math.PI, front ? Math.PI : Math.PI * 2);
    g.strokeStyle = 'rgba(255,214,120,0.85)';
    g.lineWidth = 7;
    g.stroke();
    g.lineWidth = 2;
    g.strokeStyle = 'rgba(255,240,200,0.6)';
    g.beginPath();
    g.ellipse(0, 0, R * 1.78, R * 0.37, 0, front ? 0 : Math.PI, front ? Math.PI : Math.PI * 2);
    g.stroke();
    // solar collectors on the ring
    for (let i = 0; i < 18; i++) {
      const a = (i / 18) * Math.PI * 2;
      const inFront = Math.sin(a) > 0;
      if (inFront !== front) continue;
      g.fillStyle = '#ffe3a3';
      g.fillRect(Math.cos(a) * R * 1.65 - 6, Math.sin(a) * R * 0.33 - 3, 12, 6);
    }
    g.restore();
  };
  ring(false);
  // planet: oceans, restored continents, green cities
  const img = g.getImageData(cx - R, cy - R, R * 2, R * 2);
  const d = img.data;
  for (let y = 0; y < R * 2; y++) {
    for (let x = 0; x < R * 2; x++) {
      const nx = (x - R) / R, ny = (y - R) / R;
      const r2 = nx * nx + ny * ny;
      if (r2 > 1) continue;
      const z = Math.sqrt(1 - r2);
      const light = Math.max(0.12, nx * -0.55 + ny * -0.35 + z * 0.8);
      const u = Math.atan2(nx, z) * 1.4, v = ny * 1.8;
      const land = fbm(u * 2.2 + 3, v * 2.2 + 1, 7);
      const cloud = fbm(u * 4 + 10, v * 6, 3);
      let col;
      if (land > 0.53) {
        const green = fbm(u * 8, v * 8, 11);
        col = [40 + green * 60, 140 + green * 70, 70 + green * 30]; // reforested
        if (fbm(u * 25, v * 25, 5) > 0.72) col = [180, 255, 170]; // green cities
      } else {
        const depth = (0.53 - land) * 2;
        col = [20, 120 + 60 * (1 - depth), 200 + 40 * (1 - depth)]; // clear oceans
      }
      if (cloud > 0.62) col = col.map((c0) => c0 + (255 - c0) * (cloud - 0.62) * 2.2);
      const rim = Math.pow(1 - z, 3) * 0.8;
      const i = (y * R * 2 + x) * 4;
      d[i] = Math.min(255, col[0] * light + 120 * rim);
      d[i + 1] = Math.min(255, col[1] * light + 200 * rim);
      d[i + 2] = Math.min(255, col[2] * light + 255 * rim);
      d[i + 3] = 255;
    }
  }
  const tmp = document.createElement('canvas');
  tmp.width = tmp.height = R * 2;
  tmp.getContext('2d').putImageData(img, 0, 0);
  g.save();
  g.beginPath();
  g.arc(cx, cy, R, 0, Math.PI * 2);
  g.clip();
  g.drawImage(tmp, cx - R, cy - R);
  g.restore();
  ring(true);
  // right-hand text
  g.fillStyle = '#a8dcff';
  g.font = `700 36px ${FONT.mono}`;
  g.fillText('MNÉMO SANCTUARY // ORBITAL FEED', 1160, 170);
  g.fillStyle = '#f2efe8';
  g.font = `112px ${FONT.display}`;
  g.fillText('EARTH', 1160, 300);
  g.font = `64px ${FONT.display}`;
  g.fillText('YEAR 2046', 1160, 392);
  g.font = `300 36px ${FONT.ui}`;
  g.fillStyle = 'rgba(242,239,232,0.75)';
  EARTH_SCREEN.subtitle.split('•').map((s) => s.trim()).forEach((l, i) => g.fillText(l, 1160, 490 + i * 52));
  return c;
}

class EarthScreen {
  constructor() {
    Object.assign(this, makeScreenCanvas());
    this.earth = paintEarth2046();
    // If the panorama from scenario.js exists (public/images/...), use it.
    if (EARTH_SCREEN.image) {
      const img = new Image();
      img.onload = () => {
        const c = document.createElement('canvas');
        c.width = 2048; c.height = 800;
        const g = c.getContext('2d');
        const s = Math.max(2048 / img.width, 800 / img.height); // cover
        g.drawImage(img, (2048 - img.width * s) / 2, (800 - img.height * s) / 2, img.width * s, img.height * s);
        this.earth = c;
        this.refresh();
      };
      img.src = EARTH_SCREEN.image;
    }
    this.reveal = 1;
    this.glitch = 1; // 1 heavy … 0 none
    this.blur = 4; // px, until borne 4
    this._last = -1;
    this.draw(0);
  }

  draw(t) {
    const { ctx: g, earth } = this;
    const w = 2048, h = 800;
    g.fillStyle = '#000';
    g.fillRect(0, 0, w, h);
    g.filter = this.blur > 0.05 ? `blur(${this.blur.toFixed(1)}px)` : 'none';
    if (this.glitch > 0.01) {
      // horizontal slices shifted at random + RGB ghost
      const slices = 14;
      for (let i = 0; i < slices; i++) {
        const y = (i / slices) * h, sh = h / slices + 1;
        const off = Math.random() < 0.25 * this.glitch ? (Math.random() - 0.5) * 120 * this.glitch : 0;
        g.drawImage(earth, 0, y, w, sh, off, y, w, sh);
      }
      g.globalAlpha = 0.25 * this.glitch;
      g.globalCompositeOperation = 'lighter';
      g.drawImage(earth, 8 * this.glitch, 0);
      g.globalCompositeOperation = 'source-over';
      g.globalAlpha = 1;
    } else {
      g.drawImage(earth, 0, 0);
    }
    g.filter = 'none';
    if (this.glitch > 0.01) {
      for (let i = 0; i < 6 * this.glitch; i++) {
        g.fillStyle = `rgba(255,255,255,${Math.random() * 0.25})`;
        g.fillRect(0, Math.random() * h, w, 1 + Math.random() * 3);
      }
    }
    // caption bar
    g.fillStyle = 'rgba(0,0,0,0.65)';
    g.fillRect(0, 700, w, 100);
    g.font = `700 32px ${FONT.mono}`;
    g.fillStyle = '#f2efe8';
    g.fillText('EARTH — YEAR 2046  //  BIOSPHERE RESTORED  //', 200, 762);
    const blink = Math.floor(t * 2) % 2 === 0 || this.glitch < 0.01;
    g.fillStyle = blink ? '#ff4d6a' : 'rgba(255,77,106,0.35)';
    g.fillText('TEMPORAL INTRUSION: VISITOR FROM 2026', 1110, 762);
    this.texture.needsUpdate = true;
  }

  boot() {}
  shutdown() {}
  refresh() { this.draw(this._t ?? 0); }
  update(t) {
    this._t = t;
    const fps = this.glitch > 0.01 ? 12 : 2;
    const f = Math.floor(t * fps);
    if (f !== this._last) { this._last = f; this.draw(t); }
  }
}

// ---------------------------------------------------------------------------
// Atmosphere: floating dust + vertical neon tubes
// ---------------------------------------------------------------------------
function makeDust(color, count) {
  const pos = new Float32Array(count * 3);
  const speed = new Float32Array(count);
  for (let i = 0; i < count; i++) {
    pos[i * 3] = -3.4 + Math.random() * 11.6;
    pos[i * 3 + 1] = Math.random() * 3.3;
    pos[i * 3 + 2] = -3.7 + Math.random() * 7.4;
    speed[i] = 0.03 + Math.random() * 0.08;
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const pts = new THREE.Points(geo, new THREE.PointsMaterial({
    color, size: 0.022, transparent: true, opacity: 0.75, depthWrite: false, toneMapped: false,
  }));
  pts.userData.speed = speed;
  pts.frustumCulled = false;
  return pts;
}

function updateDust(pts, dt, t) {
  const p = pts.geometry.attributes.position.array, s = pts.userData.speed;
  for (let i = 0; i < s.length; i++) {
    p[i * 3 + 1] += s[i] * dt;
    p[i * 3] += Math.sin(t * 0.3 + i) * 0.002;
    if (p[i * 3 + 1] > 3.3) p[i * 3 + 1] = 0.05;
  }
  pts.geometry.attributes.position.needsUpdate = true;
}

function makeNeons(color) {
  const g = new THREE.Group();
  const mat = new THREE.MeshBasicMaterial({ color, toneMapped: false });
  const geo = new THREE.BoxGeometry(0.05, 3.0, 0.05);
  for (const x of HALL.neons) for (const z of [-3.86, 3.86]) {
    const m = new THREE.Mesh(geo, mat);
    m.position.set(x, 1.65, z);
    g.add(m);
  }
  return g;
}

// ---------------------------------------------------------------------------
// Rooms
// ---------------------------------------------------------------------------
const rooms = [];
const EXHIBIT_ORDER = [2, 3, 0, 1]; // first two by the escalators, last two by the screen

function buildRooms(template) {
  template.updateMatrixWorld(true);
  const box = new THREE.Box3().setFromObject(template);
  roomSpacing = box.max.x - box.min.x + 0.3;
  template.traverse((o) => { if (o.isMesh && !o.geometry.boundsTree) o.geometry.computeBoundsTree(); });

  ROOMS.forEach((data, i) => {
    const group = new THREE.Group();
    group.name = `Room_${i}`;
    group.position.z = -i * roomSpacing;
    group.rotation.y = -Math.PI / 2;
    scene.add(group);

    const hall = cloneWithMaterials(template);
    hall.name = `Hall_${i}`;
    group.add(hall);
    group.updateMatrixWorld(true);

    const colliders = [];
    hall.traverse((o) => { if (o.isMesh) colliders.push(o); });

    const next = ROOMS[i + 1];
    const room = {
      index: i, data, group, hall, colliders,
      viewed: 0, complete: false, visited: false,
      fogColor: new THREE.Color(data.fog.color),
      nextLabel: next ? next.years : '03.12.2026',
    };

    // Doors: back to the future (gold, always open) / onward to the past (shielded)
    room.doors = {
      prev: new Door(hall, 'prev', {
        state: i === 0 ? 'sealed' : 'open',
        portalColor: PREV_PORTAL_COLOR,
        signColor: i === 0 ? 0xff4d6a : PREV_PORTAL_COLOR,
        signLines: data.prevLabel,
      }),
      next: new Door(hall, 'next', {
        state: 'locked',
        portalColor: next ? next.light : RETURN_PORTAL_COLOR,
        signColor: next ? next.light : RETURN_PORTAL_COLOR,
        signLines: data.nextLabel,
      }),
    };
    room.doors.prev.onBump = (d) => onDoorBump(room, d);
    room.doors.next.onBump = (d) => onDoorBump(room, d);

    // Exhibits (era halls) or survival terminals (hall 0)
    room.exhibits = data.discoveries.map((ex, k) => {
      const spot = EXHIBIT_SPOTS[EXHIBIT_ORDER[k] ?? k];
      const e = data.kind === 'stabilization' ? new Borne(ex, data.light, spot) : new Exhibit(ex, data.light, spot);
      hall.add(e.root);
      colliders.push(e.pedestal);
      return e;
    });

    // Wall screen
    const screenMesh = hall.getObjectByName(HALL.screenMesh);
    room.display = data.kind === 'stabilization' ? new EarthScreen() : new EraScreen(room);
    if (screenMesh) {
      screenMesh.material = new THREE.MeshBasicMaterial({ map: room.display.texture, toneMapped: false, side: THREE.DoubleSide });
    } else {
      console.warn(`[musee] Screen mesh "${HALL.screenMesh}" not found in hall.glb`);
    }

    // MNÉMO
    if (data.kind === 'stabilization') {
      room.mnemo = new MnemoFigure(0xa8dcff);
      room.mnemo.root.position.copy(HALL.mnemo);
      room.mnemo.root.rotation.y = Math.PI / 2; // face +X (the visitor coming from the vestibule)
      hall.add(room.mnemo.root);
      colliders.push(room.mnemo.collider);
    } else {
      room.mnemo = new MnemoOrb(0xa8dcff);
      room.mnemo.base.copy(HALL.orb);
      room.mnemo.root.position.copy(HALL.orb);
      hall.add(room.mnemo.root);
    }

    // Atmosphere
    room.dust = makeDust(data.light, data.kind === 'stabilization' ? 900 : 350);
    hall.add(room.dust);
    hall.add(makeNeons(data.light));

    group.visible = false;
    rooms.push(room);
  });
}

// ---------------------------------------------------------------------------
// UI elements
// ---------------------------------------------------------------------------
const $ = (id) => document.getElementById(id);
const ui = {
  hud: $('hud'), chronoYears: $('chrono-years'), chronoTitle: $('chrono-title'), chronoCount: $('chrono-count'),
  sync: $('sync'), syncValue: $('sync-value'), syncFill: $('sync-fill'),
  prompt: $('prompt'), crosshair: $('crosshair'), toast: $('toast'), roomTitle: $('room-title'),
  card: $('card'), tour: $('tour'), tourList: $('tour-list'), mouseHint: $('mouse-hint'),
  flash: $('flash'), fade: $('fade'), interference: $('interference'),
  prologue: $('prologue'), termForm: $('term-form'), termInput: $('term-input'), termScript: $('term-script'),
  enter: $('enter'), loadStatus: $('load-status'),
  finale: $('finale'), finaleWarp: $('finale-warp'), finaleLines: $('finale-lines'), finaleCta: $('finale-cta'),
  timeline: $('timeline'), timelineList: $('timeline-list'),
  soundBtn: $('btn-sound'), controlsHint: $('controls-hint'),
};
const narrator = new Narrator($('subtitles'));

const state = {
  started: false, // spawned in the museum
  awakening: false, // first-spawn eye-opening shot playing
  inIntro: false, // entrance flight playing (our renderer is paused)
  ready: false, // 3D loaded
  room: 0,
  transitioning: false,
  cardOpen: false,
  tourOpen: false,
  finale: false,
  focused: null,
  prompt: '',
  sync: 0, // 0..1, +0.2 per completed era
  shield: false, // borne 3
  protocol: false, // borne 4
};

if (player.touch) document.body.classList.add('touch');
ui.controlsHint.innerHTML = player.touch
  ? 'Left thumb: walk · Right thumb: look · Tap a discovery to examine it'
  : '<kbd>Z</kbd><kbd>Q</kbd><kbd>S</kbd><kbd>D</kbd> / <kbd>W</kbd><kbd>A</kbd><kbd>S</kbd><kbd>D</kbd> or arrows: move · Mouse: look · <kbd>E</kbd> examine · <kbd>V</kbd> guided tour';

let toastTimer;
function toast(text, ms = 3600) {
  ui.toast.textContent = text;
  gsap.to(ui.toast, { opacity: 1, y: 0, duration: 0.3 });
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => gsap.to(ui.toast, { opacity: 0, y: 10, duration: 0.4 }), ms);
}

function setRoomColor(c) { document.documentElement.style.setProperty('--room', hex(c)); }

function updateChrono(room, animateYears = false) {
  const d = room.data;
  if (!animateYears) ui.chronoYears.textContent = d.years;
  ui.chronoTitle.textContent = d.title + (d.subtitle ? ` — ${d.subtitle}` : '');
  updateChronoCount();
}

function updateChronoCount() {
  const r = rooms[state.room];
  if (!r) return;
  const label = r.data.kind === 'stabilization' ? 'TERMINALS ACTIVATED' : 'DISCOVERIES';
  ui.chronoCount.textContent = `${label} ${r.viewed}/4${r.complete ? ' · PORTAL OPEN' : ''}`;
}

/** The year counter rolls quickly between two years during a warp. */
function rollYears(from, to, duration) {
  const o = { y: from };
  gsap.to(o, {
    y: to, duration, ease: 'power1.inOut',
    onUpdate: () => { ui.chronoYears.textContent = String(Math.round(o.y)); },
  });
}

function showRoomTitle(room) {
  const d = room.data;
  ui.roomTitle.innerHTML = `<span>ROOM ${room.index} · ${d.years}</span><strong>${d.title}</strong>${d.subtitle ? `<em>${d.subtitle}</em>` : ''}`;
  gsap.killTweensOf(ui.roomTitle);
  gsap.timeline()
    .fromTo(ui.roomTitle, { opacity: 0, y: 20 }, { opacity: 1, y: 0, duration: REDUCED_MOTION ? 0.3 : 1, ease: 'power3.out' })
    .to(ui.roomTitle, { opacity: 0, y: -10, duration: 0.8, delay: 2 });
}

// --- Synchronisation: CSS filter on the canvas + interference overlay
const fx = { blur: 6, sat: 0.25, con: 1.2, noise: 0.55, bright: 1 };
function applyFx() {
  canvas.style.filter = `blur(${fx.blur.toFixed(2)}px) saturate(${fx.sat.toFixed(3)}) contrast(${fx.con.toFixed(3)}) brightness(${fx.bright.toFixed(3)})`;
  ui.interference.style.opacity = fx.noise.toFixed(3);
}
// The memory blur only exists in the Stabilization Chamber: it starts at
// blur(6px) saturate(.25) contrast(1.2) and each activated terminal clears a
// quarter of it, so the 4th terminal leaves a perfectly sharp image. The era
// halls are always clear; the sync gauge there just tracks progress.
function updateFx(duration = 1.8) {
  const chamber = rooms[0];
  const k = chamber ? chamber.viewed / chamber.exhibits.length : 0; // 0 … 1
  const s = state.sync;
  gsap.to(fx, {
    blur: 6 * (1 - k),
    sat: 0.25 + 0.75 * k,
    con: 1.2 - 0.2 * k,
    noise: 0.55 * (1 - k),
    duration: REDUCED_MOTION ? 0.4 : duration,
    ease: 'power2.inOut',
    onUpdate: applyFx,
  });
  const pct = Math.round(s * 100);
  const shown = { v: parseInt(ui.syncValue.textContent, 10) || 0 };
  gsap.to(shown, { v: pct, duration: 1.2, onUpdate: () => { ui.syncValue.textContent = `${Math.round(shown.v)}%`; } });
  gsap.to(ui.syncFill, { scaleX: s, duration: 1.2, ease: 'power2.out' });
  ui.sync.setAttribute('aria-valuenow', String(pct));
}
applyFx();

function roomFlash(color, strength = 0.55) {
  const bg = ui.flash.style.background;
  ui.flash.style.background = `radial-gradient(circle, #fff 0%, ${hex(color)} 60%, transparent 100%)`;
  gsap.fromTo(ui.flash, { opacity: strength }, {
    opacity: 0, duration: REDUCED_MOTION ? 0.5 : 1.4, ease: 'power2.out',
    onComplete: () => { ui.flash.style.background = bg; },
  });
  gsap.fromTo(lights, { key: 160 }, { key: 40, duration: 1.8, ease: 'power2.out' });
}

// ---------------------------------------------------------------------------
// Progression
// ---------------------------------------------------------------------------
function onDoorBump(room, door) {
  if (room.index !== state.room || state.transitioning) return;
  if (door.state === 'sealed') {
    toast('Sealed. The only way out is backward through time, toward 2006.');
  } else if (door.state === 'locked') {
    audio.crackle();
    toast(room.data.kind === 'stabilization'
      ? `Unstable barrier — activate the 4 stabilization terminals (${room.viewed}/4).`
      : `Unstable barrier — view all 4 discoveries in this hall (${room.viewed}/4).`);
  }
}

/** Mark an exhibit / terminal as consulted and apply its consequences. */
function consult(room, ex) {
  if (ex.visited) return;
  ex.markVisited();
  room.viewed++;
  if (room.index === state.room) audio.blip();

  if (room.data.kind === 'stabilization') {
    updateFx(); // each terminal clears a quarter of the memory blur
    if (ex.data.effect === 'shield') {
      state.shield = true;
      if (room.index === state.room) toast('Neural shield active — your vision is steadying.');
    }
    if (ex.data.effect === 'protocol') {
      state.protocol = true;
      gsap.to(room.display, { blur: 0, duration: 1.5, onUpdate: () => room.display.refresh() });
      if (room.viewed < 4 && room.index === state.room) toast(`Rewind protocol engaged — activate the remaining terminals (${room.viewed}/4).`);
    }
  }
  room.display.refresh();
  updateChronoCount();
  state.focused = null; // refresh the "Examine / Read again" prompt
  if (room.data.kind === 'era' && room.viewed === room.exhibits.length - 1 && !room.hinted && room.index === state.room) {
    room.hinted = true;
    setTimeout(() => { if (state.room === room.index && !room.complete) narrator.say([CUES.oneLeftHint], room.mnemo); }, 1200);
  }
  if (room.viewed >= room.exhibits.length) completeRoom(room);
  renderTour();
}

function completeRoom(room) {
  if (room.complete) return;
  room.complete = true;
  const isCurrent = room.index === state.room;
  const next = ROOMS[room.index + 1];

  if (room.data.kind === 'stabilization') {
    gsap.to(room.display, { glitch: 0, blur: 0, duration: 1.5, onUpdate: () => room.display.refresh() });
  } else {
    state.sync = Math.min(1, state.sync + 0.2);
    updateFx();
  }
  room.doors.next.unlock();
  room.display.refresh();
  updateChronoCount();

  if (isCurrent) {
    audio.unlock();
    roomFlash(next ? next.light : RETURN_PORTAL_COLOR);
    const pct = Math.round(state.sync * 100);
    setTimeout(() => {
      if (room.data.kind === 'stabilization') {
        toast('Consciousness anchored. The portal to 2046 — 2038 is open.', 4500);
        narrator.say([CUES.room0Unlocked], room.mnemo);
      }
      else if (next) toast(`Temporal sync ${pct}% — the portal to ${next.years} is open.`, 4500);
      else toast('Temporal sync 100% — the Return Portal to December 3, 2026 is igniting.', 5000);
    }, 700);
  }
}

// ---------------------------------------------------------------------------
// Exhibit card
// ---------------------------------------------------------------------------
function openCard(room, ex) {
  state.cardOpen = true;
  player.enabled = false;
  const d = ex.data;
  const c = ui.card;
  c.querySelector('.card-year').textContent = d.borne ? `TERMINAL 0${d.borne} · ${d.year}` : d.year;
  c.querySelector('.card-tag').textContent = d.tag ?? '';
  c.querySelector('.card-title').textContent = d.title;
  c.querySelector('.card-text').textContent = d.text;
  c.querySelector('.card-extra').textContent = d.borne === 1 ? `Query intercepted: “${state.prompt}”` : '';
  const img = c.querySelector('.card-img');
  img.hidden = true;
  img.onload = () => { img.hidden = false; };
  img.onerror = () => { img.hidden = true; };
  if (d.image) { img.src = d.image; img.alt = d.title; } else img.removeAttribute('src');
  c.querySelector('.card-close').textContent = player.touch ? 'Tap to close' : 'E, Esc or click to close';
  c.classList.add('open');
  gsap.fromTo(c, { opacity: 0, scale: 0.94, y: 20 }, { opacity: 1, scale: 1, y: 0, duration: REDUCED_MOTION ? 0.15 : 0.45, ease: 'back.out(1.6)' });
  gsap.fromTo(c.querySelectorAll('.card-year, .card-tag, .card-title, .card-text, .card-extra'), { opacity: 0, y: 12 }, { opacity: 1, y: 0, stagger: 0.07, delay: 0.12, duration: 0.35 });
  consult(room, ex);
}

function closeCard() {
  if (!state.cardOpen) return;
  gsap.to(ui.card, { opacity: 0, scale: 0.96, duration: 0.2, onComplete: () => ui.card.classList.remove('open') });
  state.cardOpen = false;
  player.enabled = !state.transitioning && !state.finale && !state.tourOpen;
}
ui.card.addEventListener('click', closeCard);
$('credits-note').textContent = CREDITS_NOTE;
document.querySelector('#subtitles .sub-who').textContent = GUIDE_NAME.toUpperCase();

player.onInteract = () => {
  if (!state.started || state.finale || state.tourOpen) return;
  if (state.cardOpen) { closeCard(); return; }
  if (state.focused) openCard(rooms[state.room], state.focused);
};

player.onLockChange = () => updateMouseHint();
function updateMouseHint() {
  const show = state.started && !player.touch && !player.locked && !state.cardOpen && !state.tourOpen && !state.finale;
  ui.mouseHint.classList.toggle('on', show);
}

// ---------------------------------------------------------------------------
// Guided tour ("Visite guidée rapide") — teleport to / read any reachable hall
// ---------------------------------------------------------------------------
const reachable = (i) => i === 0 || rooms[i - 1]?.complete;

function renderTour() {
  if (!rooms.length) return;
  ui.tourList.innerHTML = '';
  rooms.forEach((r, i) => {
    const li = document.createElement('li');
    li.className = `tour-room${i === state.room ? ' current' : ''}`;
    li.style.setProperty('--c', hex(r.data.light));
    const ok = reachable(i);
    const status = !ok ? 'Locked — complete the previous room first'
      : r.complete ? 'Complete' : `${r.viewed}/4 ${r.data.kind === 'stabilization' ? 'terminals activated' : 'discoveries viewed'}`;
    li.dataset.state = !ok ? 'locked' : r.complete ? 'complete' : 'open';
    li.innerHTML = `
      <span class="tour-idx" aria-hidden="true">${String(i).padStart(2, '0')}</span>
      <div class="tour-body">
        <h3>ROOM ${String(i).padStart(2, '0')} // ${r.data.years}</h3>
        <p class="t">${r.data.title}</p>
        <p class="status">${status}</p>
        <div class="tour-meter" aria-hidden="true">${r.exhibits.map((ex) => `<span class="${ex.visited ? 'on' : ''}"></span>`).join('')}</div>
        <div class="tour-actions">
          <button class="chip" data-go="${i}" ${ok && i !== state.room ? '' : 'disabled'}>${i === state.room ? 'You are here' : 'Go there'}</button>
          <button class="chip" data-read="${i}" ${ok ? '' : 'disabled'} aria-expanded="false">Read plaques</button>
        </div>
        <ul class="tour-items">${r.data.discoveries.map((d) => `<li><b>${d.borne ? `Terminal 0${d.borne} // ` : ''}${d.year} — ${d.title}</b><i>${d.tag}</i><span>${d.text}</span></li>`).join('')}</ul>
      </div>`;
    ui.tourList.append(li);
  });
}

ui.tourList.addEventListener('click', (e) => {
  const go = e.target.closest('[data-go]');
  const read = e.target.closest('[data-read]');
  if (go && !go.disabled) {
    const i = Number(go.dataset.go);
    closeTour();
    warpTo(i, 'entry');
  } else if (read && !read.disabled) {
    const i = Number(read.dataset.read);
    const li = read.closest('.tour-room');
    const open = !li.classList.contains('reading');
    li.classList.toggle('reading', open);
    read.setAttribute('aria-expanded', String(open));
    if (open) {
      // reading the plaques counts as consulting them (skip-the-walk mode)
      const r = rooms[i];
      r.exhibits.forEach((ex) => consult(r, ex));
      // keep this entry open after the re-render
      ui.tourList.children[i]?.classList.add('reading');
    }
  }
});

function openTour() {
  if (!state.started || state.finale) return;
  closeCard();
  state.tourOpen = true;
  player.enabled = false;
  player.unlock();
  renderTour();
  ui.tour.classList.add('open');
  ui.tour.setAttribute('aria-hidden', 'false');
  updateMouseHint();
  ui.tour.querySelector('button:not(:disabled)')?.focus();
}
function closeTour() {
  if (!state.tourOpen) return;
  state.tourOpen = false;
  ui.tour.classList.remove('open');
  ui.tour.setAttribute('aria-hidden', 'true');
  player.enabled = !state.transitioning && !state.cardOpen && !state.finale;
  document.activeElement?.blur?.();
  updateMouseHint();
}
$('btn-tour').addEventListener('click', () => (state.tourOpen ? closeTour() : openTour()));
$('tour-close').addEventListener('click', closeTour);

function toggleSound() {
  const on = !audio.enabled;
  audio.setEnabled(on);
  narrator.voiceOn = on;
  if (!on) narrator.voice.stop();
  ui.soundBtn.setAttribute('aria-pressed', String(on));
}
ui.soundBtn.addEventListener('click', toggleSound);

addEventListener('keydown', (e) => {
  if (e.target instanceof HTMLInputElement) return;
  if (!state.started || state.awakening) return;
  if (e.code === 'KeyV') { state.tourOpen ? closeTour() : openTour(); }
  else if (e.code === 'KeyM') toggleSound();
  else if (e.code === 'Escape') {
    if (ui.timeline.classList.contains('open')) ui.timeline.classList.remove('open');
    else if (state.cardOpen) closeCard();
    else if (state.tourOpen) closeTour();
  }
});

// ---------------------------------------------------------------------------
// Moving between halls
// ---------------------------------------------------------------------------
const tmpLocal = new THREE.Vector3();
const tmpWorld = new THREE.Vector3();

/** Show hall i and drop the player at `arrival` ('entry' | 'prev' | 'next' door). */
function enterRoom(i, arrival) {
  const r = rooms[i];
  rooms.forEach((o) => {
    o.group.visible = o === r;
    o.display.shutdown();
    o.doors.prev.reset();
    o.doors.next.reset();
  });
  state.room = i;
  state.focused = null;

  // Ambience
  fogColor.copy(r.fogColor);
  scene.fog.color.copy(r.fogColor);
  scene.fog.density = r.data.fog.density;
  const c = new THREE.Color(r.data.light);
  hemi.color.copy(c).multiplyScalar(0.6);
  keyLight.color.copy(c);
  screenGlow.color.copy(c);
  hallToWorld(i, HALL.keyLight, keyLight.position);
  hallToWorld(i, HALL.screenGlow, screenGlow.position);
  lights.key = 0; lights.glow = 0;
  gsap.to(lights, { key: 40, duration: 1.6, ease: 'power2.out', delay: 0.2 });
  gsap.to(lights, { glow: 12, duration: 1.2, delay: 0.8 });
  setRoomColor(r.data.light);
  if (state.started) audio.ambience(r.data.sound);

  // Player
  let local, yaw;
  if (arrival === 'prev') { // came from the future: through this hall's "prev" door
    local = new THREE.Vector3(DOOR_X, 0, -3.0); yaw = Math.PI;
    r.doors.prev.forceOpen();
  } else if (arrival === 'next') { // came back from the past: through the "next" door
    local = new THREE.Vector3(DOOR_X, 0, 3.0); yaw = 0;
    r.doors.next.forceOpen();
  } else {
    local = HALL.spawn.clone(); yaw = Math.PI / 2; // face the guide and the big screen
  }
  player.colliders = r.colliders;
  player.teleport(hallToWorld(i, local, tmpWorld), yawToWorld(yaw));

  updateChrono(r);
  // MNÉMO's next lines: the next hall's welcome, or the finale from hall 5
  narrator.prefetch(ROOMS[i + 1]?.mnemo ?? FINALE_LINES);
  if (state.started) {
    if (!state.awakening) showRoomTitle(r);
    // MNÉMO speaks when you first enter an era hall
    if (!r.visited && r.data.kind === 'era') {
      setTimeout(() => { if (state.room === i) narrator.say(r.data.mnemo, r.mnemo); }, 1400);
    }
    r.visited = true;
  }
  if (state.tourOpen) renderTour();
}

/** 0.8 s warp: FOV 75° → 115° → 75°, white/cyan flash, rolling year counter. */
function warpTo(to, arrival) {
  if (state.transitioning) return;
  const fromRoom = rooms[state.room].data;
  const toRoom = rooms[to].data;
  state.transitioning = true;
  player.enabled = false;
  narrator.stop();
  closeCard();
  audio.warp(0.8);
  const forward = to > state.room; // toward the past
  rollYears(forward ? fromRoom.from : fromRoom.to, forward ? toRoom.to : toRoom.from, 0.8);
  const done = () => {
    state.transitioning = false;
    player.enabled = !state.cardOpen && !state.tourOpen && !state.finale;
    updateChrono(rooms[state.room]);
  };

  if (REDUCED_MOTION) {
    gsap.to(ui.fade, {
      opacity: 1, duration: 0.35,
      onComplete: () => { enterRoom(to, arrival); gsap.to(ui.fade, { opacity: 0, duration: 0.5, onComplete: done }); },
    });
    return;
  }
  const lens = { fov: BASE_FOV };
  const setFov = () => { camera.fov = lens.fov; camera.updateProjectionMatrix(); };
  gsap.timeline({ onComplete: done })
    .to(lens, { fov: 115, duration: 0.4, ease: 'power2.in', onUpdate: setFov })
    .to(ui.flash, { opacity: 1, duration: 0.4, ease: 'power2.in' }, 0)
    .add(() => enterRoom(to, arrival))
    .to(lens, { fov: BASE_FOV, duration: 0.45, ease: 'power2.out', onUpdate: setFov })
    .to(ui.flash, { opacity: 0, duration: 0.55, ease: 'power2.out' }, '<');
}

function goThrough(door) {
  if (state.transitioning) return;
  const to = state.room + (door.kind === 'next' ? 1 : -1);
  if (to >= rooms.length) startFinale();
  else warpTo(to, door.kind === 'next' ? 'prev' : 'next');
}

// Keep the player inside the corridor; let them step into an open doorway.
player.constrain = (pos) => {
  const r = rooms[state.room];
  worldToHall(state.room, pos, tmpLocal);
  const b = HALL.bounds;
  tmpLocal.x = THREE.MathUtils.clamp(tmpLocal.x, b.minX, b.maxX);
  const inDoorway = Math.abs(tmpLocal.x - DOOR_X) < 1.15;
  const maxZ = inDoorway && r.doors.next.passable ? 4.4 : b.maxZ;
  const minZ = inDoorway && r.doors.prev.passable ? -4.4 : b.minZ;
  tmpLocal.z = THREE.MathUtils.clamp(tmpLocal.z, minZ, maxZ);
  hallToWorld(state.room, tmpLocal, pos);
};

// ---------------------------------------------------------------------------
// Prologue
// ---------------------------------------------------------------------------
ui.termInput.focus();
ui.prologue.addEventListener('click', () => { if (!ui.termForm.hidden) ui.termInput.focus(); });

function typeLine(el, text, cps = 38) {
  return new Promise((resolve) => {
    const o = { n: 0 };
    let last = 0;
    gsap.to(o, {
      n: text.length, duration: REDUCED_MOTION ? 0.01 : text.length / cps, ease: 'none',
      onUpdate: () => {
        const n = Math.round(o.n);
        if (n !== last) { last = n; el.textContent = text.slice(0, n); if (n % 2) audio.tick(); }
      },
      onComplete: resolve,
    });
  });
}

ui.termForm.addEventListener('submit', async (e) => {
  e.preventDefault();
  state.prompt = ui.termInput.value.trim() || '…';
  audio.init(); // user gesture: we may now play sound
  narrator.prefetch([...ROOMS[0].mnemo, CUES.room0Unlocked, CUES.oneLeftHint]); // MNÉMO's voice, ready for the spawn
  ui.termForm.hidden = true;
  rooms[0]?.exhibits[0]?.setPrompt?.(state.prompt);
  const echo = document.createElement('p');
  echo.textContent = `> ${state.prompt}`;
  echo.style.color = 'rgba(183,247,200,0.55)';
  ui.termScript.append(echo);
  for (const [k, line] of PROLOGUE_SCRIPT.entries()) {
    await new Promise((r) => setTimeout(r, 350));
    const p = document.createElement('p');
    if (k === PROLOGUE_SCRIPT.length - 1) p.className = 'big';
    ui.termScript.append(p);
    await typeLine(p, line);
  }
  // time rupture
  audio.rumble(2.6);
  if (!REDUCED_MOTION) ui.prologue.classList.add('glitch');
  await new Promise((r) => setTimeout(r, 1200));
  ui.prologue.classList.remove('glitch');
  ui.enter.classList.add('show');
  if (!state.ready) ui.loadStatus.classList.add('show');
  ui.enter.focus();
});

// Entrance: prologue → title screen + flight through the procedural museum
// (src/intro) → white flash → spawn, blurred, in the Stabilisation Chamber.
const intro = createIntro();
const INTRO_SOUND = { notes: [73.4, 110, 146.8, 220], wave: 'sine', cutoff: 1400, noise: 0.03, noiseFreq: 1800, pulse: 0 };

ui.enter.addEventListener('click', async () => {
  if (state.started || state.inIntro || !state.ready) return;
  state.inIntro = true;
  ui.enter.blur();
  audio.ambience(INTRO_SOUND);
  const introDone = intro.play();
  gsap.to(ui.prologue, { opacity: 0, duration: REDUCED_MOTION ? 0.3 : 1.2, ease: 'power2.inOut', onComplete: () => { ui.prologue.style.display = 'none'; } });

  await introDone;
  audio.warp(1.0);
  await gsap.to(ui.flash, { opacity: 1, duration: REDUCED_MOTION ? 0.2 : 0.7, ease: 'power2.in' });
  intro.dispose();
  state.inIntro = false;
  spawnInMuseum(); // eyelids close over the flash; the awakening takes it from there
});

async function spawnInMuseum() {
  state.started = true;
  state.awakening = true;
  player.enabled = false;
  audio.ambience(rooms[0].data.sound);
  enterRoom(0, 'entry');
  // the chamber's starting vision (memory blur); the awakening settles into it
  Object.assign(fx, { blur: 6, sat: 0.25, con: 1.2, noise: 0.55, bright: 1 });
  applyFx();
  gsap.set(ui.flash, { opacity: 0 });

  // Cinematic: the visitor's eyes open (first spawn only — "Journey again" reloads)
  await playAwakening({
    player, fx, applyFx, audio,
    reducedMotion: REDUCED_MOTION,
    // Atlas starts talking as the eyes open: "Easy now. Take a breath…"
    onEyesOpening: () => narrator.say(rooms[0].data.mnemo, rooms[0].mnemo),
  });

  state.awakening = false;
  player.enabled = !state.tourOpen && !state.cardOpen;
  player.lock(); // works if the visitor just clicked / pressed a key; otherwise the "click to steer" hint
  gsap.to(ui.hud, { opacity: 1, duration: 1 });
  ui.crosshair.classList.add('on');
  showRoomTitle(rooms[0]);
  gsap.fromTo(ui.controlsHint, { opacity: 0 }, { opacity: 1, duration: 0.6, delay: 1.2 });
  gsap.to(ui.controlsHint, { opacity: 0, duration: 0.8, delay: 10 });
  updateMouseHint();
}

// ---------------------------------------------------------------------------
// Finale: return warp to 3 December 2026
// ---------------------------------------------------------------------------
async function startFinale() {
  state.finale = true;
  state.transitioning = true;
  player.enabled = false;
  player.unlock();
  narrator.stop();
  closeTour();
  updateMouseHint();
  audio.warp(1.6);
  if (audio.current) audio.current.out.gain.setTargetAtTime(0, audio.ctx.currentTime, 0.8);

  // flash to white, then the counter races forward 2006 → 2026
  await gsap.to(ui.flash, { opacity: 1, duration: 0.6 });
  ui.finale.classList.add('open');
  gsap.set(ui.finaleWarp, { opacity: 1 });
  gsap.set(ui.flash, { opacity: 0 });
  const steps = ['2006', '2010', '2015', '2020', '2023', '2025', '2026', 'DECEMBER 3, 2026'];
  for (const s of steps) {
    ui.finaleWarp.textContent = s;
    await new Promise((r) => setTimeout(r, s.length > 4 ? 1400 : 260));
  }
  await gsap.to(ui.finaleWarp, { opacity: 0, duration: 1.2 });

  ui.finaleLines.innerHTML = '';
  for (const line of FINALE_LINES) {
    const p = document.createElement('p');
    p.dataset.who = GUIDE_NAME.toUpperCase();
    ui.finaleLines.append(p);
    const spoken = narrator.speak(line);
    await typeLine(p, line, 32);
    await Promise.race([spoken, new Promise((r) => setTimeout(r, line.length * 110 + 8000))]);
    await new Promise((r) => setTimeout(r, 700));
  }
  gsap.to(ui.finaleCta, { opacity: 1, duration: 1 });
  $('btn-timeline').focus();
}

function renderTimeline() {
  const items = [];
  ROOMS.forEach((r) => {
    if (r.kind !== 'era') return;
    r.discoveries.forEach((d) => items.push({ ...d, color: r.light }));
  });
  items.sort((a, b) => parseInt(a.year, 10) - parseInt(b.year, 10));
  ui.timelineList.innerHTML = items.map((d) => `
    <li style="--c:${hex(d.color)}">
      <span class="y">${d.year}</span><span class="tg">${d.tag}</span>
      <h3>${d.title}</h3>
      <p>${d.text}</p>
    </li>`).join('');
}
$('btn-timeline').addEventListener('click', () => { renderTimeline(); ui.timeline.classList.add('open'); $('timeline-close').focus(); });
$('timeline-close').addEventListener('click', () => ui.timeline.classList.remove('open'));
$('btn-restart').addEventListener('click', () => location.reload());

// ---------------------------------------------------------------------------
// Loop
// ---------------------------------------------------------------------------
const camFwd = new THREE.Vector3();
const toEx = new THREE.Vector3();
let lastTime = performance.now();
let elapsed = 0;

function tick(timestamp = performance.now()) {
  if (state.inIntro) { lastTime = timestamp; return; } // the intro has the GPU
  const dt = Math.min(Math.max((timestamp - lastTime) / 1000, 0), 0.1);
  lastTime = timestamp;
  elapsed += dt;
  const time = elapsed;
  const r = rooms[state.room];

  if (!state.started) {
    // attract mode behind the prologue: slow look around the vestibule
    player.yaw = yawToWorld(Math.PI / 2) + Math.sin(time * 0.15) * 0.2;
    player.pitch = Math.sin(time * 0.11) * 0.08;
    player.applyCamera();
  } else {
    player.update(dt);
  }

  worldToHall(state.room, player.position, tmpLocal);

  // Doors / portals
  for (const door of [r.doors.prev, r.doors.next]) {
    door.update(tmpLocal, time);
    if (state.started && !state.transitioning && !state.finale && door.crossed(tmpLocal)) goThrough(door);
  }

  // Wall screen
  if (state.started && tmpLocal.x < 5.5) r.display.boot();
  r.display.update(time);

  // MNÉMO
  r.mnemo.update(time, dt, camera.position);

  // Atmosphere
  updateDust(r.dust, dt, time);

  // Exhibits / terminals: reveal on approach, focus the one you look at
  camera.getWorldDirection(camFwd);
  let best = null, bestDot = 0.86;
  for (const ex of r.exhibits) {
    const c = ex.worldCenter();
    ex._dist = state.started ? Math.hypot(c.x - player.position.x, c.z - player.position.z) : Infinity;
    const dot = toEx.subVectors(c, camera.position).normalize().dot(camFwd);
    if (ex.revealed && ex._dist < FOCUS_DIST && dot > bestDot && !state.transitioning) { best = ex; bestDot = dot; }
  }
  for (const ex of r.exhibits) ex.update(time, dt, ex._dist, ex === best);
  if (best !== state.focused) {
    state.focused = best;
    if (best) {
      const verb = best.data.borne ? (best.visited ? 'Read again' : 'Activate') : (best.visited ? 'Read again' : 'Examine');
      ui.prompt.innerHTML = `<kbd>${player.touch ? 'Tap' : 'E'}</kbd> ${verb} · <em>${best.data.title}</em>`;
      gsap.to(ui.prompt, { opacity: 1, y: 0, duration: 0.25 });
      ui.crosshair.classList.add('active');
    } else {
      gsap.to(ui.prompt, { opacity: 0, y: 8, duration: 0.25 });
      ui.crosshair.classList.remove('active');
    }
  }

  keyLight.intensity = lights.key * (1 + Math.sin(time * 0.8) * 0.08);
  screenGlow.intensity = lights.glow * (0.4 + 0.6 * r.display.reveal);

  renderer.render(scene, camera);
}

window.addEventListener('resize', () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
});

// ---------------------------------------------------------------------------
// Boot
// ---------------------------------------------------------------------------
(async function boot() {
  // model + web fonts in parallel (canvases must be painted with the real fonts)
  const [template] = await Promise.all([loadHallTemplate(), loadFonts()]);
  logMeshNames(template);
  buildRooms(template);
  if (state.prompt) rooms[0].exhibits[0].setPrompt(state.prompt);

  // Compile every hall's materials up front so walking into a new one doesn't stutter.
  rooms.forEach((r) => { r.group.visible = true; });
  await renderer.compileAsync(scene, camera);
  enterRoom(0, 'entry');

  renderer.setAnimationLoop(tick);
  state.ready = true;
  ui.enter.disabled = false;
  ui.loadStatus.classList.remove('show');
  ui.loadStatus.textContent = '';
  if (import.meta.env.DEV) {
    window.__musee = { scene, camera, rooms, player, state, HALL, hallToWorld, worldToHall, enterRoom, warpTo, consult, completeRoom, tick, gsap, audio, narrator };
  }
  console.info(`[musee] Ready — ${rooms.length} halls, ${roomSpacing.toFixed(2)} m apart`);
})();
