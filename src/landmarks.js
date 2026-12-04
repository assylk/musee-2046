import * as THREE from 'three';

// Era-specific 3D landmarks outside the smart-glass walls (rooms 1–5), placed
// 16–26 m from the corridor so the outside illustrates the exhibits inside.
// Coordinates are the hall's own (corridor along +X, centred near x = 2;
// side walls at z = ±4, outer shell at |z| ≤ 9.8, roof at y ≈ 3.8; eye 1.65).
// Things "on the horizon" stay below ~19° of elevation so they sit against
// the panorama photo; things "in the sky" can go higher, over the sky cap.
//
// makeLandmarks(id) → { group, update(t, dt) } or null for unknown ids.

const C = new THREE.Vector3(2, 0, 0); // corridor centre
const at = (angleDeg, r, y) => {
  const a = THREE.MathUtils.degToRad(angleDeg);
  return new THREE.Vector3(C.x + Math.cos(a) * r, y, C.z + Math.sin(a) * r);
};

// ------------------------------------------------------------ shared helpers
let glowTex;
function glowTexture() {
  if (glowTex) return glowTex;
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const g = c.getContext('2d');
  const grd = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  grd.addColorStop(0, 'rgba(255,255,255,1)');
  grd.addColorStop(0.25, 'rgba(255,255,255,0.55)');
  grd.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = grd;
  g.fillRect(0, 0, 128, 128);
  glowTex = new THREE.CanvasTexture(c);
  return glowTex;
}

function glow(color, size, opacity = 1) {
  const s = new THREE.Sprite(new THREE.SpriteMaterial({
    map: glowTexture(), color, transparent: true, opacity, depthWrite: false,
    blending: THREE.AdditiveBlending, fog: false, toneMapped: false,
  }));
  s.scale.setScalar(size);
  return s;
}

/** obj placed at pos (Object3D.position is read-only, so copy into it). */
const placed = (obj, pos) => { obj.position.copy(pos); return obj; };

const basic = (color, extra = {}) => new THREE.MeshBasicMaterial({ color, fog: false, toneMapped: false, ...extra });

/** Procedural planet surface (canvas noise), for the Moon and Mars. */
function planetTexture(base, dark, light, craters) {
  const c = document.createElement('canvas');
  c.width = 512; c.height = 256;
  const g = c.getContext('2d');
  g.fillStyle = base;
  g.fillRect(0, 0, 512, 256);
  for (let i = 0; i < 2600; i++) {
    g.fillStyle = Math.random() < 0.5 ? dark : light;
    g.globalAlpha = Math.random() * 0.25;
    const r = Math.random() * 18 + 2;
    g.beginPath();
    g.arc(Math.random() * 512, Math.random() * 256, r, 0, Math.PI * 2);
    g.fill();
  }
  g.globalAlpha = 1;
  for (let i = 0; i < craters; i++) {
    const x = Math.random() * 512, y = 30 + Math.random() * 196, r = 3 + Math.random() * 12;
    g.strokeStyle = 'rgba(255,255,255,0.18)';
    g.lineWidth = 1.5;
    g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.stroke();
    g.fillStyle = 'rgba(0,0,0,0.22)';
    g.beginPath(); g.arc(x + r * 0.2, y + r * 0.2, r * 0.8, 0, Math.PI * 2); g.fill();
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

/** Lit-looking sphere without scene lights: texture + a terminator shading pass. */
function planet(radius, texture, sunDir = new THREE.Vector3(-1, 0.4, 0.6)) {
  const mat = new THREE.MeshBasicMaterial({ map: texture, fog: false, toneMapped: false });
  mat.onBeforeCompile = (shader) => {
    shader.uniforms.uSun = { value: sunDir.clone().normalize() };
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vWN;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvWN = normalize(mat3(modelMatrix) * normal);');
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', '#include <common>\nuniform vec3 uSun;\nvarying vec3 vWN;')
      .replace('#include <map_fragment>', '#include <map_fragment>\ndiffuseColor.rgb *= 0.12 + 0.95 * smoothstep(-0.15, 0.6, dot(vWN, uSun));');
  };
  return new THREE.Mesh(new THREE.SphereGeometry(radius, 48, 32), mat);
}

/** Points that drift upward (or around) inside a ring band, recycled at the top. */
function motes({ count, rMin, rMax, yMin, yMax, color, size, speed }) {
  const pos = new Float32Array(count * 3);
  const v = new Float32Array(count);
  for (let i = 0; i < count; i++) {
    const a = Math.random() * Math.PI * 2, r = rMin + Math.random() * (rMax - rMin);
    pos[i * 3] = C.x + Math.cos(a) * r;
    pos[i * 3 + 1] = yMin + Math.random() * (yMax - yMin);
    pos[i * 3 + 2] = C.z + Math.sin(a) * r;
    v[i] = speed * (0.5 + Math.random());
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const pts = new THREE.Points(geo, new THREE.PointsMaterial({
    color, size, map: glowTexture(), transparent: true, depthWrite: false,
    blending: THREE.AdditiveBlending, fog: false, toneMapped: false, sizeAttenuation: true,
  }));
  pts.frustumCulled = false;
  return {
    object: pts,
    update(t, dt) {
      const p = geo.attributes.position.array;
      for (let i = 0; i < count; i++) {
        p[i * 3 + 1] += v[i] * dt;
        p[i * 3] += Math.sin(t * 0.4 + i) * dt * 0.15;
        if (p[i * 3 + 1] > yMax) p[i * 3 + 1] = yMin;
      }
      geo.attributes.position.needsUpdate = true;
    },
  };
}

// ------------------------------------------------------------ the five worlds
const BUILDERS = {
  // Room 1 — Fulfillment: orbital solar ring, Mars, rising fusion light
  'fusion-solar-mars'() {
    const group = new THREE.Group();
    const gold = 0xfbbf24;
    const ring = new THREE.Group();
    ring.position.set(C.x, 7, C.z);
    ring.rotation.set(Math.PI / 2 - 0.42, 0.2, 0);
    ring.add(new THREE.Mesh(new THREE.TorusGeometry(22, 0.22, 12, 220), basic(gold)));
    ring.add(new THREE.Mesh(new THREE.TorusGeometry(22, 1.1, 8, 220), basic(gold, { transparent: true, opacity: 0.08, depthWrite: false, blending: THREE.AdditiveBlending })));
    const panelGeo = new THREE.BoxGeometry(1.6, 0.08, 0.7);
    const panelMat = basic(0xfde68a);
    for (let i = 0; i < 36; i++) {
      const a = (i / 36) * Math.PI * 2;
      const p = new THREE.Mesh(panelGeo, panelMat);
      p.position.set(Math.cos(a) * 22, Math.sin(a) * 22, 0);
      p.rotation.z = a;
      ring.add(p);
    }
    group.add(ring);

    const mars = planet(2.4, planetTexture('#b5451b', '#5a1a08', '#e07a3f', 40), new THREE.Vector3(1, 0.3, -0.4));
    mars.position.copy(at(-58, 24, 8.5));
    group.add(mars, placed(glow(0xff7a45, 9, 0.35), mars.position.clone()));

    const fusion = motes({ count: 420, rMin: 16, rMax: 25, yMin: -2, yMax: 14, color: 0xfcd34d, size: 0.35, speed: 0.9 });
    group.add(fusion.object);
    return {
      group,
      update(t, dt) {
        ring.rotation.z = t * 0.02;
        mars.rotation.y = t * 0.05;
        fusion.update(t, dt);
      },
    };
  },

  // Room 2 — Renewal: the Moon low on the horizon, Artemis beacon, relay satellites
  'artemis-moon-outpost'() {
    const group = new THREE.Group();
    const moon = planet(4.2, planetTexture('#9aa0a6', '#4b5056', '#d7dbe0', 90), new THREE.Vector3(-0.6, 0.35, 1));
    moon.position.copy(at(62, 25, 5.2));
    group.add(moon, placed(glow(0xfde7c8, 16, 0.18), moon.position.clone()));

    const beacon = new THREE.Mesh(new THREE.SphereGeometry(0.22, 12, 8), basic(0xffb347));
    beacon.position.copy(moon.position).add(new THREE.Vector3(0, -4.25, 0));
    const beaconGlow = glow(0xff9d2e, 3.2, 0.9);
    beaconGlow.position.copy(beacon.position);
    group.add(beacon, beaconGlow);

    const sats = [0, 1].map((k) => {
      const s = new THREE.Group();
      s.add(new THREE.Mesh(new THREE.BoxGeometry(0.35, 0.35, 0.35), basic(0xd1d5db)));
      for (const d of [-1, 1]) {
        const w = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.03, 0.4), basic(0x3b82f6));
        w.position.x = d * 0.75;
        s.add(w);
      }
      s.add(glow(0xffb347, 0.9, 0.9));
      s.userData.phase = k * Math.PI;
      group.add(s);
      return s;
    });
    return {
      group,
      update(t) {
        moon.rotation.y = t * 0.02;
        const pulse = 0.55 + 0.45 * Math.sin(t * 2.4);
        beaconGlow.material.opacity = pulse;
        beaconGlow.scale.setScalar(2.6 + pulse * 1.4);
        sats.forEach((s, k) => {
          const a = t * 0.18 + s.userData.phase;
          s.position.copy(moon.position).add(new THREE.Vector3(Math.cos(a) * 7.5, Math.sin(a * 0.7) * 1.6 + (k ? 1 : -0.5), Math.sin(a) * 7.5));
          s.rotation.y = -a;
        });
      },
    };
  },

  // Room 3 — Turning Point: sanctuary buoys, launch tower + booster catch, Webb mirror
  'high-seas-webb-booster'() {
    const group = new THREE.Group();
    const cyan = 0x22d3ee;

    const buoys = [];
    for (let i = 0; i < 12; i++) {
      const b = new THREE.Group();
      b.add(new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.3, 0.7, 10), basic(0x0e7490)));
      const light = new THREE.Mesh(new THREE.SphereGeometry(0.14, 10, 8), basic(cyan));
      light.position.y = 0.5;
      b.add(light, placed(glow(cyan, 1.4, 0.8), new THREE.Vector3(0, 0.5, 0)));
      b.position.copy(at(30 + i * 11 + Math.random() * 4, 18 + Math.random() * 7, 0.6));
      b.userData.phase = Math.random() * 6;
      group.add(b);
      buoys.push(b);
    }

    // coastal launch tower (silhouette) with catch arms, and a descending booster
    const tower = new THREE.Group();
    tower.position.copy(at(-35, 24, 0));
    const dark = basic(0x0b1215);
    const mast = new THREE.Mesh(new THREE.BoxGeometry(1.1, 13, 1.1), dark);
    mast.position.y = 6.5;
    tower.add(mast);
    for (let y = 1; y < 13; y += 1.2) {
      const brace = new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.06, 1.3), dark);
      brace.position.y = y;
      tower.add(brace);
    }
    const arms = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.25, 0.3), dark);
    arms.position.set(1.3, 9, 0);
    tower.add(arms);
    const booster = new THREE.Group();
    booster.add(new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 4.2, 14), basic(0xcbd5e1)));
    const flame = glow(0xffa84a, 2.4, 1);
    flame.position.y = -2.4;
    booster.add(flame);
    const trail = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.55, 7, 12, 1, true), basic(0xffc46b, { transparent: true, opacity: 0.35, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide }));
    trail.position.y = 1.4;
    booster.add(trail);
    booster.position.set(2.2, 9, 0);
    tower.add(booster);
    group.add(tower);

    // James Webb: golden hexagonal mirror, high in the sky, facing the hall
    const webb = new THREE.Group();
    const hex = new THREE.CircleGeometry(0.62, 6);
    const goldMat = basic(0xf5c451, { side: THREE.DoubleSide });
    const cells = [[0, 0]];
    for (let i = 0; i < 6; i++) cells.push([Math.cos(i * Math.PI / 3 + Math.PI / 6) * 1.1, Math.sin(i * Math.PI / 3 + Math.PI / 6) * 1.1]);
    for (let i = 0; i < 6; i++) cells.push([Math.cos(i * Math.PI / 3) * 1.92, Math.sin(i * Math.PI / 3) * 1.92]);
    const tiles = cells.map(([x, y]) => {
      const m = new THREE.Mesh(hex, goldMat.clone());
      m.rotation.z = Math.PI / 6;
      m.position.set(x, y, 0);
      webb.add(m);
      return m;
    });
    webb.position.copy(at(150, 23, 12));
    webb.lookAt(C.x, 1.65, C.z);
    webb.add(glow(0xfde68a, 9, 0.25));
    group.add(webb);

    return {
      group,
      update(t) {
        buoys.forEach((b) => { b.position.y = 0.6 + Math.sin(t * 1.3 + b.userData.phase) * 0.12; });
        // descend, settle in the arms, hold, reset
        const k = (t % 12) / 12;
        const y = k < 0.6 ? THREE.MathUtils.lerp(17, 9.2, 1 - Math.pow(1 - k / 0.6, 2.2)) : 9.2;
        booster.position.y = y;
        const burning = k < 0.62;
        flame.visible = trail.visible = burning;
        flame.material.opacity = burning ? 0.7 + Math.random() * 0.3 : 0;
        tiles.forEach((m, i) => { m.material.color.setHSL(0.12, 0.85, 0.55 + 0.12 * Math.sin(t * 1.6 + i * 0.9)); });
      },
    };
  },

  // Room 4 — Awakening: Challenge One CubeSat over the hills + botanical motes
  'challenge-one-biosphere'() {
    const group = new THREE.Group();
    const sat = new THREE.Group();
    const body = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.9, 0.9), new THREE.MeshStandardMaterial({ color: 0xb8c0c8, metalness: 0.9, roughness: 0.3, fog: false }));
    sat.add(body);
    for (const d of [-1, 1]) {
      const wing = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.05, 0.85), basic(0x1d4ed8));
      wing.position.x = d * 1.85;
      sat.add(wing);
      const grid = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.BoxGeometry(2.6, 0.05, 0.85, 6, 1, 2)), new THREE.LineBasicMaterial({ color: 0x93c5fd, fog: false }));
      grid.position.copy(wing.position);
      sat.add(grid);
    }
    const antenna = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 1.2, 6), basic(0xe5e7eb));
    antenna.position.y = 1;
    sat.add(antenna);
    const beacon = glow(0xef4444, 1.6, 1); // red: Tunisian flag colour
    beacon.position.y = 1.65;
    sat.add(beacon);
    group.add(sat);

    const bio = motes({ count: 360, rMin: 14, rMax: 25, yMin: -1, yMax: 9, color: 0xa3e635, size: 0.3, speed: 0.35 });
    group.add(bio.object);
    return {
      group,
      update(t, dt) {
        const a = t * 0.12;
        sat.position.set(C.x + Math.cos(a) * 19, 8.5 + Math.sin(t * 0.5) * 0.8, C.z + Math.sin(a) * 19);
        sat.rotation.set(0.3, -a + Math.PI / 2, Math.sin(t * 0.4) * 0.2);
        const p = 0.5 + 0.5 * Math.sin(t * 4);
        beacon.material.opacity = 0.35 + 0.65 * p;
        beacon.scale.setScalar(1.1 + p * 0.9);
        bio.update(t, dt);
      },
    };
  },

  // Room 5 — Spark: constellation network (p2p links / particle tracks), pulses travelling
  'quantum-constellation'() {
    const group = new THREE.Group();
    const blue = 0x60a5fa;
    const nodes = [];
    for (let i = 0; i < 46; i++) {
      const a = Math.random() * 360;
      nodes.push(at(a, 16 + Math.random() * 10, 2 + Math.random() * 13));
    }
    const links = [];
    nodes.forEach((p, i) => {
      const near = nodes.map((q, j) => [j, p.distanceTo(q)]).filter(([j]) => j !== i).sort((x, y) => x[1] - y[1]).slice(0, 2);
      near.forEach(([j, d]) => { if (j > i && d < 14) links.push([p, nodes[j]]); });
    });
    const lineGeo = new THREE.BufferGeometry().setFromPoints(links.flat());
    group.add(new THREE.LineSegments(lineGeo, new THREE.LineBasicMaterial({ color: blue, transparent: true, opacity: 0.45, fog: false, depthWrite: false, blending: THREE.AdditiveBlending })));
    const nodeGlows = nodes.map((p) => {
      const g = glow(0x93c5fd, 0.9 + Math.random() * 0.8, 0.85);
      g.position.copy(p);
      group.add(g);
      return g;
    });
    // pulses running along random links (data packets / particle tracks)
    const pulses = Array.from({ length: 14 }, () => {
      const s = glow(0xe0f2fe, 0.8, 1);
      s.userData = { link: links[Math.floor(Math.random() * links.length)], t: Math.random(), speed: 0.25 + Math.random() * 0.5 };
      group.add(s);
      return s;
    });
    return {
      group,
      update(t, dt) {
        nodeGlows.forEach((g, i) => { g.material.opacity = 0.55 + 0.4 * Math.sin(t * 1.5 + i); });
        for (const s of pulses) {
          const u = s.userData;
          u.t += dt * u.speed;
          if (u.t >= 1) { u.t = 0; u.link = links[Math.floor(Math.random() * links.length)]; }
          if (u.link) s.position.lerpVectors(u.link[0], u.link[1], u.t);
        }
        group.rotation.y = Math.sin(t * 0.03) * 0.08;
      },
    };
  },
};

export function makeLandmarks(id) {
  const build = BUILDERS[id];
  if (!build) return null;
  const lm = build();
  lm.group.name = `Landmarks_${id}`;
  lm.group.traverse((o) => { o.userData.noCollide = true; o.castShadow = false; });
  return lm;
}
