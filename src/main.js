import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { computeBoundsTree, disposeBoundsTree, acceleratedRaycast } from 'three-mesh-bvh';
import { gsap } from 'gsap';
import { ROOMS } from './rooms.js';
import { Player } from './player.js';
import { Door, DOOR_X } from './doors.js';
import { Exhibit, EXHIBIT_SPOTS, FOCUS_DIST } from './exhibits.js';

// Fast raycasts (collision + picking) through a BVH on every geometry.
THREE.BufferGeometry.prototype.computeBoundsTree = computeBoundsTree;
THREE.BufferGeometry.prototype.disposeBoundsTree = disposeBoundsTree;
THREE.Mesh.prototype.raycast = acceleratedRaycast;

const HALL_URL = '/models/hall.glb';

// ---------------------------------------------------------------------------
// hall.glb layout, in the model's own coordinates (metres, as exported from
// Blender). The walkable part is the corridor running along +X: entrance
// vestibule at x ≈ 8.4…12, escalators in the middle (z ≈ -1.5…1), the big
// wall screen at x = -3.56 facing +X, and a sliding door on each side wall
// at x ≈ 0.7 (z = ±4) that leads to the previous / next hall.
// ---------------------------------------------------------------------------
const HALL = {
  screenMesh: 'yang_0220124', // 7.2 × 2.8 m emissive panel, gets the room's content
  screen: new THREE.Vector3(-3.56, 1.74, 0),
  entry: new THREE.Vector3(10.2, 0, 0), // start of the visit, in the vestibule
  keyLight: new THREE.Vector3(3, 3.1, 0),
  screenGlow: new THREE.Vector3(-1.8, 2.2, 0),
  bounds: { minX: -3.2, maxX: 11.6, minZ: -3.62, maxZ: 3.62 },
};
// The rooms are rotated so model +X runs along world +Z; converting a yaw
// measured in hall coordinates to world space just subtracts 90°.
const yawToWorld = (localYaw) => localYaw - Math.PI / 2;

// ---------------------------------------------------------------------------
// Renderer / scene / camera
// ---------------------------------------------------------------------------
const canvas = document.getElementById('webgl');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 0.85;
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.localClippingEnabled = true; // door leaves slide up into the wall

const scene = new THREE.Scene();
const fogColor = new THREE.Color(ROOMS[0].fog.color);
scene.fog = new THREE.FogExp2(fogColor.getHex(), ROOMS[0].fog.density);
scene.background = fogColor;

const pmrem = new THREE.PMREMGenerator(renderer);
scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
scene.environmentIntensity = 0.35;

const hemi = new THREE.HemisphereLight(0xffffff, 0x111118, 0.35);
scene.add(hemi);

// One shared light rig that follows the current room (constant light count:
// no shader recompiles when moving between rooms).
const keyLight = new THREE.PointLight(ROOMS[0].light, 0, 18, 2);
const screenGlow = new THREE.PointLight(ROOMS[0].light, 0, 8, 2);
scene.add(keyLight, screenGlow);
const lights = { key: 0, glow: 0 }; // tweened when entering a hall

const camera = new THREE.PerspectiveCamera(70, window.innerWidth / window.innerHeight, 0.05, 120);
const player = new Player(camera, canvas);

// ---------------------------------------------------------------------------
// Hall model (or placeholder)
// ---------------------------------------------------------------------------
async function loadHallTemplate() {
  try {
    const gltf = await new GLTFLoader().loadAsync(HALL_URL);
    console.info(`[musee] Loaded ${HALL_URL}`);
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
    rows.push({
      name: o.name || '(unnamed)',
      material: mats.map((m) => m?.name || m?.type).join(', '),
      vertices: o.geometry?.attributes?.position?.count ?? 0,
    });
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
    o.material = Array.isArray(o.material)
      ? o.material.map((m) => m.clone())
      : o.material.clone();
  });
  return copy;
}

// ---------------------------------------------------------------------------
// Room placement: each hall is rotated so its corridor (model +X) runs along
// world +Z, and halls are chained one model-length apart along -Z.
// Model (x, y, z) → world (-z, y, x - i·spacing). Only one hall is visible.
// ---------------------------------------------------------------------------
let roomSpacing = 24;

function hallToWorld(i, v, target = new THREE.Vector3()) {
  return target.set(-v.z, v.y, v.x - i * roomSpacing);
}
function worldToHall(i, v, target = new THREE.Vector3()) {
  return target.set(v.z + i * roomSpacing, v.y, -v.x);
}

// ---------------------------------------------------------------------------
// Wall screen: content "boots up" line by line when you approach.
// ---------------------------------------------------------------------------
class ScreenDisplay {
  constructor(room) {
    this.room = room;
    this.canvas = document.createElement('canvas');
    this.canvas.width = 2048; this.canvas.height = 800; // ≈ 7.2 × 2.8 m
    this.ctx = this.canvas.getContext('2d');
    this.texture = new THREE.CanvasTexture(this.canvas);
    this.texture.colorSpace = THREE.SRGBColorSpace;
    this.texture.flipY = false; // glTF UV convention
    this.texture.anisotropy = renderer.capabilities.getMaxAnisotropy();
    this.reveal = 0;
    this.draw();
  }

  draw() {
    const { ctx: g, room } = this;
    const w = 2048, h = 800;
    const accent = '#' + new THREE.Color(room.light).getHexString();
    const stage = this.reveal * (room.items.length + 1.5);

    const bg = g.createLinearGradient(0, 0, w, h);
    bg.addColorStop(0, '#0b0b10');
    bg.addColorStop(1, '#17171f');
    g.fillStyle = bg;
    g.fillRect(0, 0, w, h);

    // idle: faint scanlines + "standby"
    g.globalAlpha = 0.08 + 0.1 * (1 - Math.min(stage, 1));
    g.fillStyle = accent;
    for (let y = 0; y < h; y += 8) g.fillRect(0, y, w, 1);
    g.globalAlpha = 1 - Math.min(stage * 2, 1);
    g.font = '600 40px system-ui, sans-serif';
    g.fillText('MUSÉE 2046 · STANDBY', 200, 420);

    // header: years + title typed out
    const head = THREE.MathUtils.clamp(stage, 0, 1);
    g.globalAlpha = head;
    g.fillStyle = accent;
    g.font = '600 44px system-ui, sans-serif';
    g.fillText(room.years.toUpperCase(), 200, 210);
    g.fillStyle = '#f2efe8';
    g.font = '108px Georgia, serif';
    g.fillText(room.title.slice(0, Math.ceil(room.title.length * head)), 200, 330);
    g.fillStyle = accent;
    g.fillRect(200, 375, 180 * head, 6);

    // items, one after the other
    g.font = '44px system-ui, sans-serif';
    room.items.forEach((line, i) => {
      const a = THREE.MathUtils.clamp(stage - 1 - i, 0, 1);
      if (a <= 0) return;
      const col = i % 2, row = Math.floor(i / 2);
      g.globalAlpha = a;
      g.fillStyle = 'rgba(242,239,232,0.88)';
      g.fillText(line, 200 + col * 860 + (1 - a) * 40, 480 + row * 90, 800);
    });
    g.globalAlpha = 1;
    this.texture.needsUpdate = true;
  }

  boot() {
    if (this.booted) return;
    this.booted = true;
    gsap.to(this, { reveal: 1, duration: 3.2, ease: 'none', onUpdate: () => this.draw() });
  }

  shutdown() {
    this.booted = false;
    gsap.killTweensOf(this);
    this.reveal = 0;
    this.draw();
  }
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

  // Every clone shares the template's geometries, so one BVH each is enough.
  template.traverse((o) => { if (o.isMesh && !o.geometry.boundsTree) o.geometry.computeBoundsTree(); });

  ROOMS.forEach((data, i) => {
    const group = new THREE.Group();
    group.name = `Room_${i + 1}`;
    group.position.z = -i * roomSpacing;
    group.rotation.y = -Math.PI / 2; // model +X → world +Z
    scene.add(group);

    const hall = cloneWithMaterials(template);
    hall.name = `Hall_${i + 1}`;
    group.add(hall);
    group.updateMatrixWorld(true);

    // Collision: every mesh of the hall (door leaves included: they move).
    const colliders = [];
    hall.traverse((o) => { if (o.isMesh) colliders.push(o); });

    // Wall screen
    const screenMesh = hall.getObjectByName(HALL.screenMesh);
    const display = new ScreenDisplay(data);
    if (screenMesh) {
      screenMesh.material = new THREE.MeshBasicMaterial({ map: display.texture, toneMapped: false, side: THREE.DoubleSide });
    } else {
      console.warn(`[musee] Screen mesh "${HALL.screenMesh}" not found in hall.glb`);
    }

    // Doors: "prev" leads back a hall (locked in the first), "next" leads on
    // (in the last hall it leads out to the finale).
    const prevRoom = ROOMS[i - 1], nextRoom = ROOMS[i + 1];
    const doors = {
      prev: new Door(hall, 'prev', {
        locked: !prevRoom,
        portalColor: prevRoom?.light ?? 0xffffff,
        signColor: prevRoom?.light ?? 0xff3355,
        signLines: prevRoom ? ['← PREVIOUS HALL', prevRoom.years, prevRoom.title] : ['ENTRANCE · LOCKED', '2006', 'Where it all began'],
      }),
      next: new Door(hall, 'next', {
        portalColor: nextRoom?.light ?? 0xffe3a3,
        signColor: nextRoom?.light ?? 0xffcf7a,
        signLines: nextRoom ? ['NEXT HALL →', nextRoom.years, nextRoom.title] : ['EXIT →', '2046 and beyond', 'The future'],
      }),
    };

    doors.prev.onLockedBump = () => toast('This is where it all began. The visit continues through the door across the hall.');

    // Exhibits
    const exhibits = data.exhibits.map((ex, k) => {
      const e = new Exhibit(ex, data.light, EXHIBIT_SPOTS[EXHIBIT_ORDER[k] ?? k]);
      hall.add(e.root);
      colliders.push(e.pedestal);
      return e;
    });

    group.visible = false;
    rooms.push({ index: i, data, group, hall, display, doors, exhibits, colliders, fogColor: new THREE.Color(data.fog.color) });
  });
}

// ---------------------------------------------------------------------------
// UI
// ---------------------------------------------------------------------------
const $ = (id) => document.getElementById(id);
const welcome = $('welcome');
const enterBtn = $('enter');
const fadeEl = $('fade');
const hud = $('hud');
const hudYears = $('hud-years');
const hudTitle = $('hud-title');
const counterEl = $('counter');
const promptEl = $('prompt');
const crosshair = $('crosshair');
const pauseEl = $('pause');
const cardEl = $('card');
const toastEl = $('toast');
const roomTitleEl = $('room-title');
const finaleEl = $('finale');

const state = {
  entered: false,
  room: 0,
  transitioning: false,
  cardOpen: false,
  finale: false,
  focused: null,
};
const TOTAL_EXHIBITS = ROOMS.reduce((n, r) => n + r.exhibits.length, 0);
let discovered = 0;

if (player.touch) document.body.classList.add('touch');
$('controls-hint').textContent = player.touch
  ? 'Left thumb: walk · Right thumb: look · Tap an exhibit to examine it'
  : 'WASD / ZQSD: walk · Mouse: look · Shift: run · E or click: examine';

function setHudRoom(i) {
  gsap.to([hudYears, hudTitle], {
    opacity: 0, y: 6, duration: 0.2,
    onComplete: () => {
      hudYears.textContent = `HALL ${i + 1} / ${ROOMS.length} · ${ROOMS[i].years}`;
      hudTitle.textContent = ROOMS[i].title;
      gsap.to([hudYears, hudTitle], { opacity: 1, y: 0, duration: 0.4, stagger: 0.05 });
    },
  });
}

function updateCounter() {
  counterEl.textContent = `${discovered} / ${TOTAL_EXHIBITS} discoveries`;
}

let toastTimer;
function toast(text, ms = 3200) {
  toastEl.textContent = text;
  gsap.to(toastEl, { opacity: 1, y: 0, duration: 0.3 });
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => gsap.to(toastEl, { opacity: 0, y: 10, duration: 0.4 }), ms);
}

function showRoomTitle(i) {
  const r = ROOMS[i];
  roomTitleEl.innerHTML = `<span>HALL ${i + 1} · ${r.years}</span><strong>${r.title}</strong>`;
  roomTitleEl.style.setProperty('--accent-room', '#' + new THREE.Color(r.light).getHexString());
  gsap.timeline()
    .fromTo(roomTitleEl, { opacity: 0, y: 20, letterSpacing: '0.3em' }, { opacity: 1, y: 0, letterSpacing: '0em', duration: 1, ease: 'power3.out' })
    .to(roomTitleEl, { opacity: 0, y: -10, duration: 0.8, delay: 1.8 });
}

function openCard(ex) {
  state.cardOpen = true;
  player.enabled = false;
  const color = '#' + new THREE.Color(ROOMS[state.room].light).getHexString();
  cardEl.style.setProperty('--accent-room', color);
  cardEl.querySelector('.card-year').textContent = ex.data.year;
  cardEl.querySelector('.card-title').textContent = ex.data.title;
  cardEl.querySelector('.card-text').textContent = ex.data.text;
  cardEl.querySelector('.card-close').textContent = player.touch ? 'Tap to close' : 'Press E or click to close';
  cardEl.classList.add('open');
  gsap.fromTo(cardEl, { opacity: 0, scale: 0.92, y: 20 }, { opacity: 1, scale: 1, y: 0, duration: 0.45, ease: 'back.out(1.6)' });
  gsap.fromTo(cardEl.querySelectorAll('.card-year, .card-title, .card-text'), { opacity: 0, y: 12 }, { opacity: 1, y: 0, stagger: 0.08, delay: 0.15, duration: 0.4 });
  if (!ex.visited) {
    ex.markVisited();
    discovered++;
    updateCounter();
    gsap.fromTo(counterEl, { scale: 1.25, color: color }, { scale: 1, color: '#f2efe8', duration: 0.8, ease: 'power2.out' });
    if (discovered === TOTAL_EXHIBITS) setTimeout(() => toast('You found every discovery in the museum!'), 900);
  }
}

function closeCard() {
  if (!state.cardOpen) return;
  gsap.to(cardEl, {
    opacity: 0, scale: 0.95, duration: 0.25,
    onComplete: () => cardEl.classList.remove('open'),
  });
  state.cardOpen = false;
  player.enabled = !state.transitioning && !state.finale;
}

cardEl.addEventListener('click', closeCard);

player.onInteract = () => {
  if (!state.entered || state.finale) return;
  if (state.cardOpen) { closeCard(); return; }
  if (state.focused) openCard(state.focused);
};

player.onLockChange = (locked) => {
  if (!state.entered || state.finale || player.touch) return;
  if (!locked) closeCard();
  pauseEl.classList.toggle('open', !locked);
  player.enabled = locked && !state.transitioning;
};
pauseEl.addEventListener('click', () => player.lock());

enterBtn.addEventListener('click', () => {
  if (state.entered) return;
  state.entered = true;
  player.enabled = true;
  player.lock();
  gsap.to(welcome, { opacity: 0, duration: 1, ease: 'power2.out', onComplete: () => welcome.remove() });
  gsap.to([hud, counterEl], { opacity: 1, duration: 1, delay: 0.6 });
  crosshair.classList.add('on');
  enterRoom(0, 'entry');
  gsap.fromTo('#controls-hint', { opacity: 0 }, { opacity: 1, duration: 0.6, delay: 1.2 });
  gsap.to('#controls-hint', { opacity: 0, duration: 0.8, delay: 8 });
});

$('restart').addEventListener('click', () => {
  state.finale = false;
  gsap.to(finaleEl, { opacity: 0, duration: 0.6, onComplete: () => finaleEl.classList.remove('open') });
  enterRoom(0, 'entry');
  player.enabled = true;
  player.lock();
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
  // lights switch on as you come in
  lights.key = 0; lights.glow = 0;
  gsap.to(lights, { key: 40, duration: 1.6, ease: 'power2.out', delay: 0.2 });
  gsap.to(lights, { glow: 12, duration: 1.2, delay: 0.8 });

  // Player
  let local, yaw;
  if (arrival === 'prev') { // came forward: arrive through this hall's "prev" door
    local = new THREE.Vector3(DOOR_X, 0, -3.0); yaw = Math.PI; // face +Z (into the room)
    r.doors.prev.forceOpen();
  } else if (arrival === 'next') { // came back: arrive through the "next" door
    local = new THREE.Vector3(DOOR_X, 0, 3.0); yaw = 0; // face -Z
    r.doors.next.forceOpen();
  } else {
    local = HALL.entry.clone(); yaw = Math.PI / 2; // face -X (toward the screen)
  }
  player.colliders = r.colliders;
  player.teleport(hallToWorld(i, local, tmpWorld), yawToWorld(yaw));
  setHudRoom(i);
  showRoomTitle(i);
}

function goThrough(door) {
  if (state.transitioning) return;
  const from = state.room;
  const to = from + (door.kind === 'next' ? 1 : -1);
  state.transitioning = true;
  player.enabled = false;
  gsap.to(fadeEl, {
    opacity: 1, duration: 0.5, ease: 'power2.in',
    onComplete: () => {
      if (to >= rooms.length) {
        showFinale();
        state.transitioning = false;
        return;
      }
      enterRoom(to, door.kind === 'next' ? 'prev' : 'next');
      gsap.to(fadeEl, {
        opacity: 0, duration: 0.8, delay: 0.15,
        onComplete: () => {
          state.transitioning = false;
          player.enabled = !state.cardOpen && (player.locked || player.touch);
        },
      });
    },
  });
}

function showFinale() {
  state.finale = true;
  player.enabled = false;
  player.unlock();
  pauseEl.classList.remove('open');
  $('finale-count').textContent = `You found ${discovered} of ${TOTAL_EXHIBITS} discoveries.`;
  finaleEl.classList.add('open');
  gsap.set(fadeEl, { opacity: 0 });
  gsap.fromTo(finaleEl, { opacity: 0 }, { opacity: 1, duration: 1.2 });
  gsap.fromTo('#finale .finale-inner > *', { opacity: 0, y: 24 }, { opacity: 1, y: 0, stagger: 0.15, duration: 0.8, delay: 0.3 });
}

// Keep the player inside the corridor; let them step into an open doorway.
player.constrain = (pos) => {
  const r = rooms[state.room];
  worldToHall(state.room, pos, tmpLocal);
  const b = HALL.bounds;
  tmpLocal.x = THREE.MathUtils.clamp(tmpLocal.x, b.minX, b.maxX);
  const inDoorway = Math.abs(tmpLocal.x - DOOR_X) < 1.15;
  const maxZ = inDoorway && r.doors.next.open > 0.75 ? 4.4 : b.maxZ;
  const minZ = inDoorway && r.doors.prev.open > 0.75 && !r.doors.prev.locked ? -4.4 : b.minZ;
  tmpLocal.z = THREE.MathUtils.clamp(tmpLocal.z, minZ, maxZ);
  hallToWorld(state.room, tmpLocal, pos);
};

// ---------------------------------------------------------------------------
// Loop
// ---------------------------------------------------------------------------
const timer = new THREE.Timer();
timer.connect(document);
const camFwd = new THREE.Vector3();
const toEx = new THREE.Vector3();

function tick(timestamp) {
  timer.update(timestamp);
  const dt = Math.min(timer.getDelta(), 0.1);
  const time = timer.getElapsed();
  const r = rooms[state.room];

  if (!state.entered) {
    // Idle attract mode behind the welcome screen: slow look around the vestibule.
    player.yaw = yawToWorld(Math.PI / 2) + Math.sin(time * 0.15) * 0.5;
    player.pitch = Math.sin(time * 0.11) * 0.08;
    player.applyCamera();
  } else {
    player.update(dt);
  }

  worldToHall(state.room, player.position, tmpLocal);

  // Doors
  for (const door of [r.doors.prev, r.doors.next]) {
    door.update(tmpLocal, time);
    if (state.entered && !state.transitioning && !state.finale && door.crossed(tmpLocal)) goThrough(door);
  }

  // Wall screen boots up when you come within ~9 m of it
  if (state.entered && tmpLocal.x < 5.5) r.display.boot();

  // Exhibits: reveal on approach, focus the one you look at
  camera.getWorldDirection(camFwd);
  let best = null, bestDot = 0.88;
  for (const ex of r.exhibits) {
    const c = ex.worldCenter();
    ex._dist = state.entered ? Math.hypot(c.x - player.position.x, c.z - player.position.z) : Infinity;
    const dot = toEx.subVectors(c, camera.position).normalize().dot(camFwd);
    if (ex.revealed && ex._dist < FOCUS_DIST && dot > bestDot && !state.transitioning) { best = ex; bestDot = dot; }
  }
  for (const ex of r.exhibits) ex.update(time, dt, ex._dist, ex === best);
  if (best !== state.focused) {
    state.focused = best;
    if (best) {
      promptEl.innerHTML = `<kbd>${player.touch ? 'Tap' : 'E'}</kbd> Examine · <em>${best.data.title}</em>`;
      gsap.to(promptEl, { opacity: 1, y: 0, duration: 0.25 });
      crosshair.classList.add('active');
    } else {
      gsap.to(promptEl, { opacity: 0, y: 8, duration: 0.25 });
      crosshair.classList.remove('active');
    }
  }

  // Lights: switched on per hall, gentle breathing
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
  const template = await loadHallTemplate();
  logMeshNames(template);
  buildRooms(template);
  updateCounter();

  // Compile every hall's materials up front so walking into a new one doesn't stutter.
  rooms.forEach((r) => { r.group.visible = true; });
  await renderer.compileAsync(scene, camera);
  enterRoom(0, 'entry');
  gsap.killTweensOf(roomTitleEl);
  gsap.set(roomTitleEl, { opacity: 0 });

  renderer.setAnimationLoop(tick);
  if (import.meta.env.DEV) {
    window.__musee = { scene, camera, rooms, player, state, HALL, hallToWorld, worldToHall, enterRoom, goThrough, tick, gsap };
  }
  enterBtn.disabled = false;
  enterBtn.textContent = 'Enter the museum';
  console.info(`[musee] Ready — ${rooms.length} halls, ${roomSpacing.toFixed(2)} m apart`);
})();
