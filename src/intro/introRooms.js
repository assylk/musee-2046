import * as THREE from 'three';
import { buildArmillary, makeSkyChart, makeWalkwayMap } from './observatory.js';

export const ROOM_SIZE = Object.freeze({ width: 12, depth: 20 });
export const CORRIDOR_LENGTH = 4;
export const ROOM_SPACING = ROOM_SIZE.depth + CORRIDOR_LENGTH;

const WALL_THICKNESS = 0.12;
const STRIP_DEPTH = 0.045;

function addMesh(group, geometry, material, position, rotation = null) {
  const mesh = new THREE.Mesh(geometry, material);
  mesh.position.copy(position);
  if (rotation) mesh.rotation.set(rotation.x, rotation.y, rotation.z);
  group.add(mesh);
  return mesh;
}

function registerObjectResources(root, resources) {
  root.traverse((object) => {
    if (object.geometry) resources.geometries.add(object.geometry);
    const materials = Array.isArray(object.material) ? object.material : [object.material];
    materials.filter(Boolean).forEach((material) => resources.materials.add(material));
  });
}

function seededRandom(seed) {
  let state = seed >>> 0;
  return () => {
    state = (state * 1664525 + 1013904223) >>> 0;
    return state / 4294967296;
  };
}

function stringSeed(value) {
  let seed = 2166136261;
  for (const character of value) {
    seed ^= character.charCodeAt(0);
    seed = Math.imul(seed, 16777619);
  }
  return seed >>> 0;
}

export function createHero(type, accent) {
  const hero = new THREE.Group();
  hero.name = `Hero_${type}`;
  hero.position.set(0.65, 0, -2);

  const glowColor = new THREE.Color(accent).multiplyScalar(3);
  const base = new THREE.Mesh(
    new THREE.CylinderGeometry(1.25, 1.4, 0.65, 48),
    new THREE.MeshStandardMaterial({ color: '#080a0e', roughness: 0.25, metalness: 0.92 }),
  );
  base.position.y = 0.325;
  hero.add(base);

  const baseRing = new THREE.Mesh(
    new THREE.TorusGeometry(1.12, 0.035, 10, 96),
    new THREE.MeshBasicMaterial({ color: glowColor }),
  );
  baseRing.position.y = 0.68;
  baseRing.rotation.x = Math.PI / 2;
  hero.add(baseRing);

  const beam = new THREE.Mesh(
    new THREE.ConeGeometry(1.35, 3.4, 40, 1, true),
    new THREE.MeshBasicMaterial({
      color: glowColor,
      transparent: true,
      opacity: 0.07,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: THREE.DoubleSide,
    }),
  );
  beam.position.y = 2.35;
  hero.add(beam);

  const hologram = new THREE.Group();
  hologram.name = `${type}_Hologram`;
  hologram.position.y = 2.55;
  hero.add(hologram);

  const hologramMaterial = new THREE.MeshBasicMaterial({
    color: glowColor,
    wireframe: true,
    transparent: true,
    opacity: 0.78,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const orbiters = [];

  if (type === 'sphere') {
    hologram.add(new THREE.Mesh(new THREE.SphereGeometry(0.92, 28, 18), hologramMaterial));
    const orbitGeometry = new THREE.TorusGeometry(1.22, 0.018, 8, 96);
    const orbitA = new THREE.Mesh(orbitGeometry, hologramMaterial);
    const orbitB = new THREE.Mesh(orbitGeometry, hologramMaterial);
    orbitA.rotation.x = Math.PI / 3;
    orbitB.rotation.y = Math.PI / 2.6;
    hologram.add(orbitA, orbitB);
    orbiters.push(orbitA, orbitB);
  } else if (type === 'icosahedron') {
    hologram.add(new THREE.Mesh(new THREE.IcosahedronGeometry(1.08, 1), hologramMaterial));
  } else {
    hologram.add(new THREE.Mesh(new THREE.TorusKnotGeometry(0.78, 0.22, 112, 14), hologramMaterial));
  }

  hero.userData.update = (elapsed, reducedMotion = false) => {
    hologram.rotation.y = reducedMotion ? 0.35 : elapsed * 0.28;
    hologram.rotation.x = reducedMotion ? 0.08 : Math.sin(elapsed * 0.31) * 0.12;
    hologram.position.y = 2.55 + (reducedMotion ? 0 : Math.sin(elapsed * 0.9) * 0.12);
    if (orbiters.length) {
      orbiters[0].rotation.x = Math.PI / 3 + (reducedMotion ? 0 : elapsed * 0.24);
      orbiters[1].rotation.y = Math.PI / 2.6 - (reducedMotion ? 0 : elapsed * 0.2);
    }
  };

  return hero;
}

function createParticleField(config, particleBudget) {
  const moodRatio = THREE.MathUtils.clamp(config.mood.particles / 500, 0.25, 1);
  const count = Math.max(48, Math.round(particleBudget * moodRatio));
  const positions = new Float32Array(count * 3);
  const random = seededRandom(stringSeed(config.id));

  for (let index = 0; index < count; index += 1) {
    const offset = index * 3;
    positions[offset] = (random() - 0.5) * (ROOM_SIZE.width - 1);
    positions[offset + 1] = 0.45 + random() * (config.mood.height - 0.9);
    positions[offset + 2] = (random() - 0.5) * (ROOM_SIZE.depth - 1);
  }

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geometry.computeBoundingSphere();
  const material = new THREE.PointsMaterial({
    color: config.mood.accent2,
    size: 0.04,
    sizeAttenuation: true,
    transparent: true,
    opacity: 0.7,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const particles = new THREE.Points(geometry, material);
  particles.name = `${config.id}_Particles`;
  particles.userData.count = count;
  particles.userData.update = (elapsed, reducedMotion = false) => {
    particles.rotation.y = reducedMotion ? 0 : elapsed * 0.006;
    particles.position.y = reducedMotion ? 0 : Math.sin(elapsed * 0.16 + count) * 0.06;
  };
  return particles;
}

function drawWrappedText(context, text, x, y, maxWidth, lineHeight, maxLines) {
  const words = text.split(/\s+/);
  const lines = [];
  let line = '';

  for (const word of words) {
    const candidate = line ? `${line} ${word}` : word;
    if (context.measureText(candidate).width <= maxWidth || !line) {
      line = candidate;
    } else {
      lines.push(line);
      line = word;
    }
  }
  if (line) lines.push(line);

  const visibleLines = lines.slice(0, maxLines);
  if (lines.length > maxLines) {
    let finalLine = visibleLines[maxLines - 1];
    while (context.measureText(`${finalLine}…`).width > maxWidth && finalLine.includes(' ')) {
      finalLine = finalLine.slice(0, finalLine.lastIndexOf(' '));
    }
    visibleLines[maxLines - 1] = `${finalLine}…`;
  }

  visibleLines.forEach((visibleLine, index) => {
    context.fillText(visibleLine, x, y + index * lineHeight);
  });
  return y + visibleLines.length * lineHeight;
}

function createScreenTexture(item, config, maxAnisotropy) {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 512;
  const context = canvas.getContext('2d');
  if (!context) throw new Error('Le contexte 2D nécessaire aux écrans est indisponible.');

  context.fillStyle = config.mood.base;
  context.fillRect(0, 0, canvas.width, canvas.height);

  const gradient = context.createLinearGradient(0, 0, canvas.width, canvas.height);
  gradient.addColorStop(0, `${config.mood.accent}24`);
  gradient.addColorStop(0.55, 'rgba(255, 255, 255, 0.015)');
  gradient.addColorStop(1, `${config.mood.accent}0a`);
  context.fillStyle = gradient;
  context.fillRect(0, 0, canvas.width, canvas.height);

  context.strokeStyle = config.mood.accent;
  context.globalAlpha = 0.55;
  context.lineWidth = 3;
  context.strokeRect(24, 24, 976, 464);
  context.globalAlpha = 1;

  context.fillStyle = config.mood.accent;
  context.font = '700 96px ui-sans-serif, system-ui, sans-serif';
  context.fillText(String(item.year), 64, 126);

  context.fillStyle = config.mood.accent2;
  context.font = '650 44px ui-sans-serif, system-ui, sans-serif';
  const bodyStart = drawWrappedText(context, item.title, 64, 204, 880, 52, 2) + 24;

  context.fillStyle = '#dce7e8';
  context.font = '400 28px ui-sans-serif, system-ui, sans-serif';
  drawWrappedText(context, item.text, 64, bodyStart, 890, 39, 4);

  context.globalAlpha = 0.075;
  context.fillStyle = '#ffffff';
  for (let y = 32; y < 488; y += 6) context.fillRect(32, y, 960, 1);
  context.globalAlpha = 1;

  const texture = new THREE.CanvasTexture(canvas);
  texture.name = `${config.id}_${item.year}_ScreenTexture`;
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.minFilter = THREE.LinearMipmapLinearFilter;
  texture.magFilter = THREE.LinearFilter;
  texture.generateMipmaps = true;
  texture.anisotropy = maxAnisotropy;
  return texture;
}

function createExhibitScreens(config, maxAnisotropy, resources, entrance) {
  const screens = [];
  const screenGeometry = new THREE.PlaneGeometry(3.5, 1.75);
  const frameGeometry = new THREE.PlaneGeometry(3.72, 1.97);
  const poolGeometry = new THREE.CircleGeometry(1.35, 48);
  resources.geometries.add(screenGeometry);
  resources.geometries.add(frameGeometry);
  resources.geometries.add(poolGeometry);

  config.items.forEach((item, index) => {
    const side = index % 2 === 0 ? -1 : 1;
    // Keep each screen and its pool wholly on the gallery side of the facade.
    const z = entrance ? -3.65 - Math.floor(index / 2) * 4.3 : 5 - index * 5;
    const texture = createScreenTexture(item, config, maxAnisotropy);
    const screenMaterial = new THREE.MeshBasicMaterial({
      map: texture,
      toneMapped: false,
    });
    const frameMaterial = new THREE.MeshBasicMaterial({
      color: new THREE.Color(config.mood.accent).multiplyScalar(3),
      transparent: true,
      opacity: 0.18,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const poolMaterial = new THREE.MeshBasicMaterial({
      color: new THREE.Color(config.mood.accent).multiplyScalar(3),
      transparent: true,
      opacity: 0.12,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: THREE.DoubleSide,
    });
    resources.textures.add(texture);
    resources.materials.add(screenMaterial);
    resources.materials.add(frameMaterial);
    resources.materials.add(poolMaterial);

    const display = new THREE.Group();
    display.name = `${config.id}_${item.year}_Display`;
    display.position.set(side * 5.78, Math.min(config.mood.height - 1.25, 3.35), z);
    display.rotation.y = -side * (entrance ? Math.PI / 2 : Math.PI / 2 - 0.16);
    if (!entrance && index === 0) display.rotation.y -= 0.08;
    display.userData.item = item;

    const frame = new THREE.Mesh(frameGeometry, frameMaterial);
    frame.position.z = -0.035;
    display.add(frame);

    const screen = new THREE.Mesh(screenGeometry, screenMaterial);
    screen.name = `${config.id}_${item.year}_Screen`;
    screen.userData.item = item;
    display.add(screen);

    const pool = new THREE.Mesh(poolGeometry, poolMaterial);
    pool.name = `${config.id}_${item.year}_LightPool`;
    pool.position.set(side * 4.4, 0.025, z);
    pool.rotation.x = -Math.PI / 2;
    pool.scale.set(1.6, 0.75, 1);

    screens.push(display);
    screens.push(pool);
  });

  return screens;
}

function createLightStrips(config, resources) {
  const { height, accent } = config.mood;
  const zRhythm = [-8, -4, 0, 4, 8];
  const instanceCount = 3 + zRhythm.length * 2;
  const geometry = new THREE.BoxGeometry(1, 1, 1);
  const material = new THREE.MeshBasicMaterial({
    color: new THREE.Color(accent).multiplyScalar(3),
    transparent: true,
    opacity: 0.9,
    depthWrite: false,
    toneMapped: true,
  });
  const strips = new THREE.InstancedMesh(geometry, material, instanceCount);
  strips.name = `${config.id}_LightStrips`;

  const dummy = new THREE.Object3D();
  let index = 0;

  const addStrip = (position, scale) => {
    dummy.position.copy(position);
    dummy.scale.copy(scale);
    dummy.updateMatrix();
    strips.setMatrixAt(index, dummy.matrix);
    index += 1;
  };

  addStrip(new THREE.Vector3(-5.72, 0.055, 0), new THREE.Vector3(0.055, 0.035, 19.5));
  addStrip(new THREE.Vector3(5.72, 0.055, 0), new THREE.Vector3(0.055, 0.035, 19.5));
  addStrip(new THREE.Vector3(0, height - 0.055, 0), new THREE.Vector3(0.075, 0.035, 19.5));

  for (const z of zRhythm) {
    addStrip(
      new THREE.Vector3(-5.92, height * 0.5, z),
      new THREE.Vector3(STRIP_DEPTH, height * 0.68, 0.06),
    );
    addStrip(
      new THREE.Vector3(5.92, height * 0.5, z),
      new THREE.Vector3(STRIP_DEPTH, height * 0.68, 0.06),
    );
  }

  strips.instanceMatrix.needsUpdate = true;
  strips.computeBoundingSphere();
  resources.geometries.add(geometry);
  resources.materials.add(material);
  return strips;
}

function createEntrancePortal(config, resources) {
  const portal = new THREE.Group();
  portal.name = `${config.id}_EntrancePortal`;
  portal.position.z = -0.5;

  const stone = new THREE.MeshStandardMaterial({ color: '#25333b', roughness: 0.56, metalness: 0.38 });
  const bronze = new THREE.MeshStandardMaterial({ color: '#c59b63', roughness: 0.38, metalness: 0.68 });
  const inlay = new THREE.MeshBasicMaterial({ color: '#ffda97' });
  const walkwayMap = makeWalkwayMap();
  resources.textures.add(walkwayMap);
  const slate = new THREE.MeshStandardMaterial({ map: walkwayMap, roughness: 0.54, metalness: 0.18 });
  const spring = 2.45; // Height where the vertical jambs curve into the vault.
  const atlas = makeSkyChart();
  resources.textures.add(atlas);
  const facade = new THREE.Mesh(new THREE.PlaneGeometry(12, 6),
    new THREE.MeshBasicMaterial({ map: atlas, alphaTest: 0.5 }));
  facade.position.set(0, 3, -0.05);
  portal.add(facade);

  function addArch(inner, thickness, depth, z, material) {
    const outer = inner + thickness;
    const profile = new THREE.Shape();
    profile.moveTo(outer, 0);
    profile.lineTo(outer, spring);
    profile.absarc(0, spring, outer, 0, Math.PI, false);
    profile.lineTo(-outer, 0);
    profile.lineTo(-inner, 0);
    profile.lineTo(-inner, spring);
    profile.absarc(0, spring, inner, Math.PI, 0, true);
    profile.lineTo(inner, 0);
    profile.closePath();
    const geometry = new THREE.ExtrudeGeometry(profile, { depth, curveSegments: 32, bevelEnabled: false });
    const arch = new THREE.Mesh(geometry, material);
    arch.position.z = z;
    portal.add(arch);
  }

  // Recessed reveals alternate matte stone, brass and a fine illuminated lip.
  for (let tier = 0; tier < 3; tier++) {
    const radius = 2.28 - tier * 0.15;
    const z = -tier * 0.48;
    addArch(radius, tier === 0 ? 0.62 : 0.3, 0.46, z, stone);
    addArch(radius, 0.09, 0.025, z + 0.46, bronze);
    addArch(radius, 0.016, 0.008, z + 0.485, inlay);
  }

  // Brass flutes on the front archivolt pick up the light from the approach.
  const block = new THREE.BoxGeometry(1, 1, 1);
  // Mirrored vestibule bays terminate at the sky chart. Each finish is one draw.
  const bays = 4;
  const bayDepth = 3.75;
  const innerWall = (ROOM_SIZE.width - WALL_THICKNESS) / 2;
  const panels = new THREE.InstancedMesh(block, stone, bays * 2);
  const moldings = new THREE.InstancedMesh(block, bronze, bays * 6);
  const sconces = new THREE.InstancedMesh(block, inlay, bays * 2);
  const fitting = new THREE.Object3D();
  function fit(batch, slot, x, y, z, w, h, d) {
    fitting.position.set(x, y, z);
    fitting.scale.set(w, h, d);
    fitting.updateMatrix();
    batch.setMatrixAt(slot, fitting.matrix);
  }
  for (const side of [-1, 1]) {
    for (let bay = 0; bay < bays; bay++) {
      const slot = bay + (side > 0 ? bays : 0);
      const z = (bay + 0.5) * bayDepth - 0.05;
      fit(panels, slot, side * (innerWall - 0.032), 3, z, 0.06, 5.96, bayDepth - 0.035);
      const x = side * (innerWall - 0.085);
      fit(moldings, slot * 3, x, 3, z - bayDepth / 2 + 0.03, 0.07, 5.98, 0.055);
      fit(moldings, slot * 3 + 1, x, 0.23, z, 0.065, 0.04, bayDepth);
      fit(moldings, slot * 3 + 2, x, 5.71, z, 0.065, 0.045, bayDepth);
      fit(sconces, slot, side * (innerWall - 0.135), 2.8, z, 0.055, 1.05, 0.045);
    }
  }
  portal.add(panels, moldings, sconces);
  const flutes = new THREE.InstancedMesh(block, bronze, 41);
  const stamp = new THREE.Object3D();
  for (let i = 0; i < flutes.count; i++) {
    const angle = Math.PI * i / (flutes.count - 1);
    stamp.position.set(2.6 * Math.cos(angle), spring + 2.6 * Math.sin(angle), 0.47);
    stamp.rotation.z = angle;
    stamp.scale.set(i % 5 === 0 ? 0.51 : 0.32, 0.033, 0.065);
    stamp.updateMatrix();
    flutes.setMatrixAt(i, stamp.matrix);
  }
  portal.add(flutes);

  const runner = new THREE.Mesh(block, slate);
  runner.scale.set(3.05, 0.04, 12);
  runner.position.set(0, 0.025, 3.8);
  portal.add(runner);
  // A flush meridian rose gives the approach a foreground landmark and scale.
  const rose = new THREE.Group();
  rose.position.set(0, 0.054, 3.2);
  rose.rotation.x = -Math.PI / 2;
  for (const radius of [0.78, 1.07, 1.12]) {
    rose.add(new THREE.Mesh(new THREE.RingGeometry(radius - 0.012, radius, 96), bronze));
  }
  const needle = new THREE.Shape();
  needle.moveTo(0, 1.05); needle.lineTo(0.105, 0);
  needle.lineTo(0, -0.74); needle.lineTo(-0.105, 0); needle.closePath();
  const pointer = new THREE.Mesh(new THREE.ShapeGeometry(needle), bronze);
  pointer.rotation.z = -0.22;
  rose.add(pointer);
  portal.add(rose);
  for (const side of [-1, 1]) {
    const seam = new THREE.Mesh(block, bronze);
    seam.scale.set(0.035, 0.012, 12);
    seam.position.set(side * 1.44, 0.05, 3.8);
    portal.add(seam);
  }

  const wash = new THREE.PointLight('#ffd6a1', 64, 13);
  wash.position.set(-1.4, 3.9, 3.2);
  portal.add(wash);
  const rim = new THREE.PointLight('#77cde2', 42, 9);
  rim.position.set(1.9, 3.6, -4.2);
  portal.add(rim);
  return portal;
}

/** Build one open-ended procedural room centered on its local origin. */
export function buildRoom(config, zOffset = 0, options = {}) {
  if (!config?.mood) throw new TypeError('buildRoom attend une configuration avec une propriété mood.');

  const { width, depth } = ROOM_SIZE;
  const { height } = config.mood;
  const room = new THREE.Group();
  room.name = `Room_${config.id}`;
  room.position.z = zOffset;
  room.userData.config = config;

  const resources = {
    geometries: new Set(),
    materials: new Set(),
    textures: new Set(),
  };

  // Portrait framing can pull the opening camera behind the usual room shell.
  // Extend only the approach end, keeping the corridor at its original position.
  const extension = options.entrance ? 4.5 : 0;
  const shellDepth = depth + extension;
  const floorGeometry = new THREE.PlaneGeometry(width, shellDepth);
  const wallGeometry = new THREE.PlaneGeometry(shellDepth, height);
  const ceilingGeometry = new THREE.PlaneGeometry(width, shellDepth);
  resources.geometries.add(floorGeometry);
  resources.geometries.add(wallGeometry);
  resources.geometries.add(ceilingGeometry);

  const floorMaterial = new THREE.MeshStandardMaterial({
    color: '#05070f',
    roughness: 0.12,
    metalness: 0.85,
  });
  const wallMaterial = new THREE.MeshStandardMaterial({
    color: config.mood.base,
    roughness: 0.6,
    metalness: 0.3,
  });
  resources.materials.add(floorMaterial);
  resources.materials.add(wallMaterial);

  const floor = addMesh(
    room,
    floorGeometry,
    floorMaterial,
    new THREE.Vector3(0, 0, extension / 2),
    new THREE.Euler(-Math.PI / 2, 0, 0),
  );
  floor.name = `${config.id}_Floor`;

  const ceiling = addMesh(
    room,
    ceilingGeometry,
    wallMaterial,
    new THREE.Vector3(0, height, extension / 2),
    new THREE.Euler(Math.PI / 2, 0, 0),
  );
  ceiling.name = `${config.id}_Ceiling`;

  const leftWall = addMesh(
    room,
    wallGeometry,
    wallMaterial,
    new THREE.Vector3(-width / 2 + WALL_THICKNESS / 2, height / 2, extension / 2),
    new THREE.Euler(0, Math.PI / 2, 0),
  );
  leftWall.name = `${config.id}_LeftWall`;

  const rightWall = addMesh(
    room,
    wallGeometry,
    wallMaterial,
    new THREE.Vector3(width / 2 - WALL_THICKNESS / 2, height / 2, extension / 2),
    new THREE.Euler(0, -Math.PI / 2, 0),
  );
  rightWall.name = `${config.id}_RightWall`;

  // Front and back remain open, forming a continuous doorway for the camera rail.
  const strips = createLightStrips(config, resources);
  strips.visible = !options.entrance;
  room.add(strips);

  const screens = createExhibitScreens(config, options.maxAnisotropy ?? 1, resources, options.entrance);
  room.add(...screens);
  room.userData.screens = screens.filter((object) => object.isGroup);

  const hero = createHero(config.mood.hero, config.mood.accent);
  const particles = createParticleField(config, options.particleBudget ?? 500);
  registerObjectResources(hero, resources);
  registerObjectResources(particles, resources);
  room.add(hero, particles);
  room.userData.hero = hero;
  room.userData.particles = particles;
  room.userData.particleCount = particles.userData.count;

  const entrancePortal = options.entrance ? createEntrancePortal(config, resources) : null;
  const instrument = options.entrance ? buildArmillary(resources) : null;
  if (entrancePortal) {
    hero.position.set(4.25, 0, -5);
    hero.scale.setScalar(0.72);
    entrancePortal.add(instrument);
    registerObjectResources(entrancePortal, resources);
    room.add(entrancePortal);
  }

  room.userData.update = (elapsed, reducedMotion = false, cameraZ = 8.5) => {
    instrument?.userData.update(elapsed, reducedMotion, cameraZ);
    strips.material.opacity = reducedMotion ? 0.9 : 0.82 + Math.sin(elapsed * 0.65) * 0.08;
    hero.userData.update(elapsed, reducedMotion);
    particles.userData.update(elapsed, reducedMotion);
  };

  room.userData.dispose = () => {
    room.traverse((child) => child.dispose?.());
    resources.geometries.forEach((geometry) => geometry.dispose());
    resources.materials.forEach((material) => material.dispose());
    resources.textures.forEach((texture) => texture.dispose());
    resources.geometries.clear();
    resources.materials.clear();
    resources.textures.clear();
  };

  return room;
}
