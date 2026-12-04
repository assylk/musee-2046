import * as THREE from 'three';
import { gsap } from 'gsap';
import { FONT, drawCheck, drawBox, drawChevron, drawBrackets } from './typeface.js';

// Exhibit pedestals with holographic objects. Each one is dormant until the
// player walks close: then the ring lights up, a light beam fades in and the
// hologram assembles. Look at it from close by and press E / tap to examine.

const REVEAL_DIST = 5.5;
export const FOCUS_DIST = 2.8;

// Pedestal spots in hall.glb's own coordinates (metres): two in front of the
// screen, two in the aisles beside the escalators.
export const EXHIBIT_SPOTS = [
  new THREE.Vector3(-2.0, 0, -2.4),
  new THREE.Vector3(-2.0, 0, 2.4),
  new THREE.Vector3(6.9, 0, -2.65),
  new THREE.Vector3(6.9, 0, 2.65),
];

// ---------------------------------------------------------------- materials
function holoMats(color) {
  const c = new THREE.Color(color);
  return {
    wire: new THREE.MeshBasicMaterial({
      color: c, wireframe: true, transparent: true, opacity: 1,
      depthWrite: false, toneMapped: false,
    }),
    solid: new THREE.MeshBasicMaterial({
      color: c, transparent: true, opacity: 0.35,
      depthWrite: false, toneMapped: false, side: THREE.DoubleSide,
    }),
    line: new THREE.LineBasicMaterial({
      color: c, transparent: true, opacity: 1,
      depthWrite: false, toneMapped: false,
    }),
    dark: new THREE.MeshBasicMaterial({ color: 0x000000 }),
  };
}

function edges(geo, mat) { return new THREE.LineSegments(new THREE.EdgesGeometry(geo, 20), mat); }
function both(geo, m) {
  const g = new THREE.Group();
  g.add(new THREE.Mesh(geo, m.solid), edges(geo, m.line));
  return g;
}

// ---------------------------------------------------------------- holograms
// Each returns { object, update(t) } and fits in roughly a 0.7 m box.
const HOLOGRAMS = {
  phone(m) {
    const g = new THREE.Group();
    g.add(both(new THREE.BoxGeometry(0.3, 0.56, 0.035), m));
    const screen = new THREE.Mesh(new THREE.PlaneGeometry(0.25, 0.46, 5, 9), m.wire);
    screen.position.z = 0.02;
    g.add(screen);
    return { object: g, update: (t) => { g.rotation.y = t * 0.8; } };
  },
  ring(m) {
    const g = new THREE.Group();
    g.add(new THREE.Mesh(new THREE.TorusGeometry(0.3, 0.03, 8, 64), m.wire));
    const dots = [];
    for (let i = 0; i < 2; i++) {
      const d = new THREE.Mesh(new THREE.SphereGeometry(0.03, 8, 8), m.solid.clone());
      d.material.opacity = 1;
      g.add(d); dots.push(d);
    }
    g.rotation.x = 1.1;
    return {
      object: g,
      update: (t) => {
        dots[0].position.set(Math.cos(t * 3) * 0.3, Math.sin(t * 3) * 0.3, 0);
        dots[1].position.set(Math.cos(-t * 3 + 1) * 0.3, Math.sin(-t * 3 + 1) * 0.3, 0);
        g.rotation.z = t * 0.3;
      },
    };
  },
  atom(m) {
    const g = new THREE.Group();
    g.add(new THREE.Mesh(new THREE.IcosahedronGeometry(0.07, 1), m.wire));
    const orbits = [];
    for (let i = 0; i < 3; i++) {
      const o = new THREE.Group();
      o.add(new THREE.Mesh(new THREE.TorusGeometry(0.3, 0.006, 6, 80), m.wire));
      const e = new THREE.Mesh(new THREE.SphereGeometry(0.025, 8, 8), m.solid);
      e.position.x = 0.3;
      o.add(e);
      o.rotation.set(i * 1.05, i * 0.6, 0);
      g.add(o); orbits.push(o);
    }
    return { object: g, update: (t) => orbits.forEach((o, i) => { o.children[1].position.set(Math.cos(t * (2 + i)) * 0.3, Math.sin(t * (2 + i)) * 0.3, 0); }) };
  },
  dna(m) {
    const g = new THREE.Group();
    const sphere = new THREE.SphereGeometry(0.022, 6, 6);
    const pts = [];
    for (let i = 0; i < 18; i++) {
      const y = (i / 17 - 0.5) * 0.7, a = i * 0.55;
      const p1 = new THREE.Vector3(Math.cos(a) * 0.14, y, Math.sin(a) * 0.14);
      const p2 = p1.clone().setX(-p1.x).setZ(-p1.z);
      for (const p of [p1, p2]) { const s = new THREE.Mesh(sphere, m.solid); s.position.copy(p); s.material = m.wire; g.add(s); }
      pts.push(p1, p2);
    }
    g.add(new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(pts), m.line));
    return { object: g, update: (t) => { g.rotation.y = t * 0.9; } };
  },
  wave(m) {
    const geo = new THREE.PlaneGeometry(0.8, 0.8, 24, 24);
    geo.rotateX(-Math.PI / 2);
    const base = geo.attributes.position.array.slice();
    const mesh = new THREE.Mesh(geo, m.wire);
    return {
      object: mesh,
      update: (t) => {
        const p = geo.attributes.position.array;
        for (let i = 0; i < p.length; i += 3) {
          const r = Math.hypot(base[i], base[i + 2]);
          p[i + 1] = Math.sin(r * 22 - t * 4) * 0.05 * Math.max(0, 1 - r * 2);
        }
        geo.attributes.position.needsUpdate = true;
        mesh.rotation.y = t * 0.2;
      },
    };
  },
  rocket(m) {
    const g = new THREE.Group();
    const body = new THREE.CylinderGeometry(0.07, 0.07, 0.45, 12);
    g.add(both(body, m));
    const nose = new THREE.ConeGeometry(0.07, 0.16, 12);
    const n = both(nose, m); n.position.y = 0.305; g.add(n);
    for (let i = 0; i < 3; i++) {
      const fin = both(new THREE.BoxGeometry(0.005, 0.12, 0.09), m);
      fin.position.set(Math.cos(i * 2.09) * 0.08, -0.18, Math.sin(i * 2.09) * 0.08);
      fin.rotation.y = -i * 2.09;
      g.add(fin);
    }
    const flame = new THREE.Mesh(new THREE.ConeGeometry(0.05, 0.18, 10, 1, true), m.wire);
    flame.rotation.x = Math.PI; flame.position.y = -0.32;
    g.add(flame);
    return { object: g, update: (t) => { g.rotation.y = t * 0.6; g.position.y = Math.sin(t * 1.5) * 0.04; flame.scale.y = 0.8 + Math.sin(t * 25) * 0.2; } };
  },
  blackhole(m) {
    const g = new THREE.Group();
    g.add(new THREE.Mesh(new THREE.SphereGeometry(0.12, 24, 16), m.dark));
    const disk = new THREE.Mesh(new THREE.RingGeometry(0.16, 0.36, 48, 3), m.wire);
    disk.rotation.x = -Math.PI / 2 + 0.25;
    g.add(disk);
    const halo = new THREE.Mesh(new THREE.TorusGeometry(0.15, 0.012, 8, 48), m.solid.clone());
    halo.material.opacity = 0.8;
    g.add(halo);
    return { object: g, update: (t) => { disk.rotation.z = t * 0.8; } };
  },
  protein(m) {
    const mesh = new THREE.Mesh(new THREE.TorusKnotGeometry(0.2, 0.045, 120, 8, 2, 3), m.wire);
    return { object: mesh, update: (t) => { mesh.rotation.set(t * 0.3, t * 0.5, 0); } };
  },
  mirror(m) {
    const g = new THREE.Group();
    const hex = new THREE.CircleGeometry(0.075, 6);
    const centres = [[0, 0]];
    for (let i = 0; i < 6; i++) centres.push([Math.cos(i * Math.PI / 3 + Math.PI / 6) * 0.135, Math.sin(i * Math.PI / 3 + Math.PI / 6) * 0.135]);
    for (let i = 0; i < 6; i++) centres.push([Math.cos(i * Math.PI / 3) * 0.234, Math.sin(i * Math.PI / 3) * 0.234]);
    const tiles = centres.map(([x, y]) => {
      const t = both(hex, m);
      t.rotation.z = Math.PI / 6;
      t.position.set(x, y, 0);
      g.add(t);
      return t;
    });
    return { object: g, update: (t) => { g.rotation.y = Math.sin(t * 0.5) * 0.6; tiles.forEach((tile, i) => { tile.position.z = Math.sin(t * 2 + i) * 0.01; }); } };
  },
  sun(m) {
    const g = new THREE.Group();
    const core = new THREE.Mesh(new THREE.IcosahedronGeometry(0.2, 2), m.wire);
    const shell = new THREE.Mesh(new THREE.IcosahedronGeometry(0.27, 1), m.solid);
    g.add(core, shell);
    return { object: g, update: (t) => { core.rotation.y = t * 0.4; shell.rotation.x = -t * 0.3; shell.scale.setScalar(1 + Math.sin(t * 3) * 0.06); } };
  },
  brain(m) {
    const g = new THREE.Group();
    const geo = new THREE.IcosahedronGeometry(0.26, 2);
    g.add(new THREE.Mesh(geo, m.wire));
    const pts = new THREE.Points(geo, new THREE.PointsMaterial({ color: m.line.color, size: 0.03, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false }));
    g.add(pts);
    return { object: g, update: (t) => { g.rotation.y = t * 0.5; pts.material.size = 0.025 + Math.sin(t * 4) * 0.01; } };
  },
  solar(m) {
    const g = new THREE.Group();
    const panel = new THREE.Group();
    for (let i = 0; i < 3; i++) {
      const p = both(new THREE.PlaneGeometry(0.5, 0.14, 6, 1), m);
      p.position.y = (i - 1) * 0.15;
      panel.add(p);
    }
    panel.rotation.x = -0.7;
    g.add(panel);
    const sun = new THREE.Mesh(new THREE.IcosahedronGeometry(0.05, 1), m.wire);
    g.add(sun);
    return { object: g, update: (t) => { sun.position.set(Math.cos(t) * 0.35, 0.3, Math.sin(t) * 0.35); panel.rotation.z = Math.sin(t) * 0.2; } };
  },
  wind(m) {
    const g = new THREE.Group();
    const pole = both(new THREE.CylinderGeometry(0.012, 0.02, 0.5, 8), m);
    pole.position.y = -0.1;
    g.add(pole);
    const rotor = new THREE.Group();
    rotor.position.set(0, 0.15, 0.03);
    for (let i = 0; i < 3; i++) {
      const blade = both(new THREE.BoxGeometry(0.03, 0.26, 0.006), m);
      blade.position.y = 0.13;
      const arm = new THREE.Group();
      arm.rotation.z = i * 2.094;
      arm.add(blade);
      rotor.add(arm);
    }
    g.add(rotor);
    return { object: g, update: (t) => { rotor.rotation.z = -t * 2.5; g.rotation.y = Math.sin(t * 0.3) * 0.8; } };
  },
  moon(m) {
    const g = new THREE.Group();
    g.add(new THREE.Mesh(new THREE.SphereGeometry(0.24, 18, 12), m.wire));
    const dome = new THREE.Mesh(new THREE.SphereGeometry(0.06, 12, 6, 0, Math.PI * 2, 0, Math.PI / 2), m.solid.clone());
    dome.material.opacity = 0.6;
    dome.position.y = 0.235;
    g.add(dome);
    return { object: g, update: (t) => { g.rotation.y = t * 0.35; g.rotation.z = 0.3; } };
  },
  planet(m) {
    const g = new THREE.Group();
    g.add(new THREE.Mesh(new THREE.SphereGeometry(0.2, 20, 14), m.wire));
    const ship = new THREE.Mesh(new THREE.ConeGeometry(0.025, 0.07, 6), m.solid.clone());
    ship.material.opacity = 1;
    g.add(ship);
    return { object: g, update: (t) => { g.rotation.y = t * 0.25; const a = t * 1.3; ship.position.set(Math.cos(a) * 0.32, Math.sin(a * 0.5) * 0.05, Math.sin(a) * 0.32); ship.rotation.set(Math.PI / 2, 0, -a); } };
  },
  heart(m) {
    const s = new THREE.Shape();
    s.moveTo(0, -0.18);
    s.bezierCurveTo(-0.32, 0.02, -0.18, 0.26, 0, 0.12);
    s.bezierCurveTo(0.18, 0.26, 0.32, 0.02, 0, -0.18);
    const geo = new THREE.ExtrudeGeometry(s, { depth: 0.06, bevelEnabled: false, curveSegments: 16 });
    geo.center();
    const g = both(geo, m);
    return { object: g, update: (t) => { g.rotation.y = t * 0.7; const b = 1 + Math.max(0, Math.sin(t * 5)) * 0.08; g.scale.setScalar(b); } };
  },
  spark(m) {
    const g = new THREE.Group();
    const a = new THREE.Mesh(new THREE.OctahedronGeometry(0.22, 0), m.wire);
    const b = new THREE.Mesh(new THREE.OctahedronGeometry(0.14, 0), m.solid.clone());
    b.material.opacity = 0.5;
    g.add(a, b);
    return { object: g, update: (t) => { a.rotation.y = t; b.rotation.y = -t * 1.5; b.rotation.x = t; } };
  },
};

// Holograms for the scenario's inventions (SCENARIO.md, halls 1–5).
Object.assign(HOLOGRAMS, {
  dome(m) { // Le Sanctuaire MNÉMO
    const g = new THREE.Group();
    g.add(new THREE.Mesh(new THREE.SphereGeometry(0.28, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2), m.wire));
    const base = both(new THREE.CylinderGeometry(0.3, 0.32, 0.04, 24), m);
    g.add(base);
    const spire = new THREE.Mesh(new THREE.ConeGeometry(0.03, 0.2, 6), m.solid);
    spire.position.y = 0.37;
    g.add(spire);
    g.position.y = -0.12;
    return { object: g, update: (t) => { g.rotation.y = t * 0.3; spire.material.opacity = 0.4 + Math.sin(t * 3) * 0.3; } };
  },
  bolt(m) { // supraconducteur : aimant en lévitation au-dessus d'un disque
    const g = new THREE.Group();
    const disk = both(new THREE.CylinderGeometry(0.26, 0.26, 0.05, 32), m);
    disk.position.y = -0.2;
    g.add(disk);
    const cube = both(new THREE.BoxGeometry(0.16, 0.16, 0.16), m);
    g.add(cube);
    const field = [];
    for (let i = 0; i < 3; i++) {
      const r = new THREE.Mesh(new THREE.TorusGeometry(0.14 + i * 0.06, 0.004, 6, 48), m.wire);
      r.rotation.x = Math.PI / 2;
      r.position.y = -0.17;
      g.add(r); field.push(r);
    }
    return { object: g, update: (t) => { cube.position.y = 0.02 + Math.sin(t * 2) * 0.04; cube.rotation.y = t; field.forEach((r, i) => { r.position.y = -0.17 + ((t * 0.3 + i / 3) % 1) * 0.15; }); } };
  },
  tree(m) { // La Ceinture verte
    const g = new THREE.Group();
    const trunk = both(new THREE.CylinderGeometry(0.02, 0.035, 0.3, 8), m);
    trunk.position.y = -0.18;
    g.add(trunk);
    const crowns = [];
    [[0, 0.05, 0, 0.16], [-0.1, -0.02, 0.05, 0.11], [0.1, 0, -0.04, 0.12], [0, 0.17, 0, 0.1]].forEach(([x, y, z, r]) => {
      const c = new THREE.Mesh(new THREE.IcosahedronGeometry(r, 1), m.wire);
      c.position.set(x, y, z);
      g.add(c); crowns.push(c);
    });
    return { object: g, update: (t) => { g.rotation.y = t * 0.4; crowns.forEach((c, i) => c.scale.setScalar(1 + Math.sin(t * 2 + i) * 0.05)); } };
  },
  signal(m) { // Le Signal égaré : antenne + ondes
    const g = new THREE.Group();
    const mast = both(new THREE.CylinderGeometry(0.01, 0.03, 0.45, 6), m);
    mast.position.y = -0.1;
    g.add(mast);
    const dish = new THREE.Mesh(new THREE.SphereGeometry(0.1, 12, 6, 0, Math.PI * 2, 0, Math.PI / 3), m.wire);
    dish.position.y = 0.13;
    dish.rotation.x = Math.PI;
    g.add(dish);
    const waves = [];
    for (let i = 0; i < 3; i++) {
      const w = new THREE.Mesh(new THREE.TorusGeometry(0.1, 0.004, 6, 40, Math.PI), m.solid.clone());
      w.material.opacity = 1;
      w.position.y = 0.2;
      g.add(w); waves.push(w);
    }
    return { object: g, update: (t) => { waves.forEach((w, i) => { const k = (t * 0.6 + i / 3) % 1; w.scale.setScalar(0.5 + k * 2.2); w.material.opacity = 1 - k; }); g.rotation.y = t * 0.3; } };
  },
  whale(m) { // L'Oreille des baleines
    const g = new THREE.Group();
    const body = new THREE.Mesh(new THREE.SphereGeometry(0.12, 16, 10), m.wire);
    body.scale.set(2.4, 0.9, 1);
    g.add(body);
    const tail = both(new THREE.ConeGeometry(0.09, 0.18, 3), m);
    tail.rotation.z = Math.PI / 2;
    tail.position.x = -0.34;
    tail.scale.set(1, 1, 0.25);
    g.add(tail);
    const song = [];
    for (let i = 0; i < 4; i++) {
      const s = new THREE.Mesh(new THREE.TorusGeometry(0.05, 0.003, 4, 24), m.solid.clone());
      s.material.opacity = 1;
      s.position.set(0.32, 0.02, 0);
      s.rotation.y = Math.PI / 2;
      g.add(s); song.push(s);
    }
    return { object: g, update: (t) => { g.rotation.y = t * 0.5; g.position.y = Math.sin(t) * 0.04; tail.rotation.y = Math.sin(t * 3) * 0.4; song.forEach((s, i) => { const k = (t * 0.5 + i / 4) % 1; s.position.x = 0.32 + k * 0.3; s.scale.setScalar(1 + k * 2); s.material.opacity = 1 - k; }); } };
  },
  tablet(m) { // Le Tuteur de chaque enfant
    const g = new THREE.Group();
    g.add(both(new THREE.BoxGeometry(0.5, 0.34, 0.025), m));
    const lines = [];
    for (let i = 0; i < 4; i++) {
      const l = new THREE.Mesh(new THREE.PlaneGeometry(0.36, 0.025), m.solid.clone());
      l.material.opacity = 0.8;
      l.position.set(0, 0.1 - i * 0.065, 0.02);
      g.add(l); lines.push(l);
    }
    const sun = new THREE.Mesh(new THREE.IcosahedronGeometry(0.04, 1), m.wire);
    sun.position.set(0.2, 0.25, 0);
    g.add(sun);
    g.rotation.x = -0.3;
    return { object: g, update: (t) => { g.rotation.y = Math.sin(t * 0.5) * 0.7; lines.forEach((l, i) => { l.scale.x = 0.3 + 0.7 * (((t * 0.5 - i * 0.25) % 1 + 1) % 1); }); } };
  },
  bike(m) { // Le Vélo-pompe
    const g = new THREE.Group();
    const wheels = [];
    for (const x of [-0.2, 0.2]) {
      const w = new THREE.Mesh(new THREE.TorusGeometry(0.12, 0.008, 6, 32), m.wire);
      const spokes = new THREE.Mesh(new THREE.CircleGeometry(0.12, 8), m.wire);
      const wg = new THREE.Group();
      wg.add(w, spokes);
      wg.position.x = x;
      g.add(wg); wheels.push(wg);
    }
    const pts = [new THREE.Vector3(-0.2, 0, 0), new THREE.Vector3(0, 0, 0), new THREE.Vector3(-0.05, 0.18, 0), new THREE.Vector3(-0.2, 0, 0),
      new THREE.Vector3(0, 0, 0), new THREE.Vector3(0.12, 0.18, 0), new THREE.Vector3(-0.05, 0.18, 0), new THREE.Vector3(0.12, 0.18, 0), new THREE.Vector3(0.2, 0, 0)];
    g.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), m.line));
    const drops = [];
    for (let i = 0; i < 5; i++) {
      const d = new THREE.Mesh(new THREE.SphereGeometry(0.015, 6, 6), m.solid.clone());
      d.material.opacity = 1;
      g.add(d); drops.push(d);
    }
    g.position.y = -0.05;
    return { object: g, update: (t) => { wheels.forEach((w) => { w.rotation.z = -t * 3; }); g.rotation.y = t * 0.4; drops.forEach((d, i) => { const k = (t * 0.8 + i / 5) % 1; d.position.set(0.25 + k * 0.1, 0.05 - k * k * 0.3, 0); d.material.opacity = 1 - k; }); } };
  },
  drone(m) { // Le Grand Nettoyage : drone marin
    const g = new THREE.Group();
    g.add(both(new THREE.BoxGeometry(0.34, 0.06, 0.18), m));
    const rotors = [];
    for (const [x, z] of [[-0.2, -0.13], [0.2, -0.13], [-0.2, 0.13], [0.2, 0.13]]) {
      const r = new THREE.Mesh(new THREE.CircleGeometry(0.08, 12), m.wire);
      r.rotation.x = -Math.PI / 2;
      r.position.set(x, 0.05, z);
      g.add(r); rotors.push(r);
    }
    const sea = new THREE.Mesh(new THREE.PlaneGeometry(0.7, 0.7, 10, 10), m.wire);
    sea.rotation.x = -Math.PI / 2;
    sea.position.y = -0.25;
    sea.material = sea.material.clone();
    sea.material.opacity = 0.4;
    g.add(sea);
    return { object: g, update: (t) => { rotors.forEach((r) => { r.rotation.z = t * 20; }); g.rotation.y = t * 0.5; g.children[0].position.y = Math.sin(t * 2) * 0.03; } };
  },
  bone(m) { // La Colle ratée
    const g = new THREE.Group();
    const half = (s) => {
      const h = new THREE.Group();
      const shaft = both(new THREE.CylinderGeometry(0.035, 0.035, 0.22, 10), m);
      shaft.position.y = s * 0.11;
      const knob1 = new THREE.Mesh(new THREE.SphereGeometry(0.05, 10, 8), m.wire);
      const knob2 = knob1.clone();
      knob1.position.set(-0.035, s * 0.24, 0);
      knob2.position.set(0.035, s * 0.24, 0);
      h.add(shaft, knob1, knob2);
      return h;
    };
    const top = half(1), bottom = half(-1);
    g.add(top, bottom);
    const glue = new THREE.Mesh(new THREE.TorusGeometry(0.05, 0.01, 6, 24), m.solid.clone());
    glue.material.opacity = 0.9;
    glue.rotation.x = Math.PI / 2;
    g.add(glue);
    g.rotation.z = 0.5;
    return { object: g, update: (t) => { const k = Math.max(0, Math.sin(t * 0.8)); top.position.y = (1 - k) * 0.06; bottom.position.y = -(1 - k) * 0.06; glue.scale.setScalar(0.6 + k * 0.6); g.rotation.y = t * 0.4; } };
  },
  leaf(m) { // La Plante de bureau
    const g = new THREE.Group();
    const pot = both(new THREE.CylinderGeometry(0.1, 0.07, 0.12, 12), m);
    pot.position.y = -0.22;
    g.add(pot);
    const fronds = [];
    for (let i = 0; i < 5; i++) {
      const s = new THREE.Shape();
      s.moveTo(0, 0);
      s.quadraticCurveTo(0.06, 0.15, 0, 0.32);
      s.quadraticCurveTo(-0.06, 0.15, 0, 0);
      const f = both(new THREE.ShapeGeometry(s, 6), m);
      const pivot = new THREE.Group();
      pivot.position.y = -0.16;
      pivot.rotation.set(0, i * 1.26, 0.35);
      pivot.add(f);
      g.add(pivot); fronds.push(pivot);
    }
    const spark = new THREE.Mesh(new THREE.OctahedronGeometry(0.03), m.solid.clone());
    spark.material.opacity = 1;
    g.add(spark);
    return { object: g, update: (t) => { g.rotation.y = t * 0.3; fronds.forEach((f, i) => { f.rotation.z = 0.35 + Math.sin(t + i) * 0.08; }); spark.position.set(Math.cos(t * 2) * 0.15, 0.1 + Math.sin(t * 3) * 0.05, Math.sin(t * 2) * 0.15); } };
  },
  band(m) { // Le Pansement qui parle
    const g = new THREE.Group();
    g.add(both(new THREE.BoxGeometry(0.46, 0.14, 0.01), m));
    const pad = new THREE.Mesh(new THREE.PlaneGeometry(0.14, 0.1), new THREE.MeshBasicMaterial({ color: 0xff3355, transparent: true, opacity: 0.2, toneMapped: false, side: THREE.DoubleSide }));
    pad.position.z = 0.007;
    g.add(pad);
    return { object: g, update: (t) => { g.rotation.y = Math.sin(t * 0.6) * 1.2; g.rotation.z = 0.3; pad.material.opacity = 0.15 + Math.max(0, Math.sin(t * 1.5)) * 0.8; } };
  },
  petri(m) { // Le Moisi guérisseur
    const g = new THREE.Group();
    g.add(both(new THREE.CylinderGeometry(0.25, 0.25, 0.05, 32, 1, true), m));
    const lid = new THREE.Mesh(new THREE.CircleGeometry(0.25, 32), m.solid);
    lid.rotation.x = -Math.PI / 2;
    lid.position.y = -0.024;
    g.add(lid);
    const spots = [];
    for (let i = 0; i < 9; i++) {
      const s = new THREE.Mesh(new THREE.CircleGeometry(0.02 + Math.random() * 0.03, 10), m.wire);
      s.rotation.x = -Math.PI / 2;
      s.position.set((Math.random() - 0.5) * 0.3, -0.02, (Math.random() - 0.5) * 0.3);
      g.add(s); spots.push(s);
    }
    g.rotation.x = 0.5;
    return { object: g, update: (t) => { g.rotation.y = t * 0.4; spots.forEach((s, i) => s.scale.setScalar(0.6 + Math.sin(t + i) * 0.4 + 0.4)); } };
  },
  map(m) { // La Carte ouverte
    const g = new THREE.Group();
    const panels = [];
    for (let i = 0; i < 3; i++) {
      const p = both(new THREE.PlaneGeometry(0.16, 0.36, 3, 6), m);
      p.position.x = (i - 1) * 0.165;
      p.rotation.y = (i - 1) * 0.35;
      g.add(p); panels.push(p);
    }
    const pts = [];
    for (let i = 0; i < 8; i++) pts.push(new THREE.Vector3((Math.random() - 0.5) * 0.44, (Math.random() - 0.5) * 0.3, 0.02));
    const route = new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), m.line);
    g.add(route);
    const pin = new THREE.Mesh(new THREE.ConeGeometry(0.025, 0.06, 8), m.solid.clone());
    pin.material.opacity = 1;
    pin.rotation.x = Math.PI;
    g.add(pin);
    return { object: g, update: (t) => { g.rotation.y = Math.sin(t * 0.5) * 0.6; const k = Math.floor(t) % pts.length; pin.position.copy(pts[k]).setZ(0.05); pin.position.y += 0.05 + Math.abs(Math.sin(t * 3)) * 0.03; } };
  },
  bottle(m) { // La Gourde purificatrice
    const g = new THREE.Group();
    const pts = [];
    for (let i = 0; i <= 10; i++) {
      const y = i / 10;
      const r = y < 0.75 ? 0.1 : 0.1 - (y - 0.75) * 0.24;
      pts.push(new THREE.Vector2(Math.max(r, 0.03), y * 0.5 - 0.25));
    }
    g.add(new THREE.Mesh(new THREE.LatheGeometry(pts, 16), m.wire));
    const water = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 1, 16), m.solid.clone());
    g.add(water);
    return { object: g, update: (t) => { g.rotation.y = t * 0.5; const lvl = 0.2 + (Math.sin(t * 0.7) * 0.5 + 0.5) * 0.3; water.scale.y = lvl; water.position.y = -0.24 + lvl / 2; water.material.opacity = 0.25 + (Math.sin(t * 0.7) * 0.5 + 0.5) * 0.5; } };
  },
});

// Holograms for the milestone-based script (rooms.js ICONS).
Object.assign(HOLOGRAMS, {
  satellite(m) { // Challenge One: cube-sat with solar wings, orbiting a small planet
    const g = new THREE.Group();
    const planet = new THREE.Mesh(new THREE.SphereGeometry(0.11, 16, 10), m.wire);
    planet.position.y = -0.12;
    g.add(planet);
    const sat = new THREE.Group();
    sat.add(both(new THREE.BoxGeometry(0.07, 0.07, 0.07), m));
    for (const s of [-1, 1]) {
      const wing = both(new THREE.BoxGeometry(0.14, 0.005, 0.06, 4, 1, 1), m);
      wing.position.x = s * 0.11;
      sat.add(wing);
    }
    g.add(sat);
    return { object: g, update: (t) => { const a = t * 0.9; sat.position.set(Math.cos(a) * 0.3, 0.06 + Math.sin(a) * 0.08, Math.sin(a) * 0.3); sat.rotation.y = -a; planet.rotation.y = t * 0.3; } };
  },
  go(m) { // AlphaGo: a 9×9 board with stones appearing one by one
    const g = new THREE.Group();
    const board = new THREE.Mesh(new THREE.PlaneGeometry(0.48, 0.48, 8, 8), m.wire);
    board.rotation.x = -Math.PI / 2;
    g.add(board);
    const stoneGeo = new THREE.CylinderGeometry(0.022, 0.022, 0.012, 16);
    const stones = [];
    for (let i = 0; i < 24; i++) {
      const s = new THREE.Mesh(stoneGeo, i % 2 ? m.wire : m.solid.clone());
      if (!(i % 2)) s.material.opacity = 0.9;
      s.position.set((Math.floor(Math.random() * 9) - 4) * 0.06, 0.008, (Math.floor(Math.random() * 9) - 4) * 0.06);
      g.add(s); stones.push(s);
    }
    g.rotation.x = 0.5;
    return { object: g, update: (t) => { g.rotation.y = t * 0.25; const shown = Math.floor(t * 3) % (stones.length + 6); stones.forEach((s, i) => { s.visible = i < shown; }); } };
  },
  globe(m) { // Paris Agreement: a globe ringed by 196 signatory points
    const g = new THREE.Group();
    g.add(new THREE.Mesh(new THREE.SphereGeometry(0.2, 18, 12), m.wire));
    const pts = [];
    for (let i = 0; i < 196; i++) {
      const a = (i / 196) * Math.PI * 2;
      pts.push(new THREE.Vector3(Math.cos(a) * 0.3, Math.sin(a * 3) * 0.02, Math.sin(a) * 0.3));
    }
    const ring = new THREE.Points(new THREE.BufferGeometry().setFromPoints(pts), new THREE.PointsMaterial({ color: m.line.color, size: 0.012, transparent: true, depthWrite: false, toneMapped: false }));
    ring.rotation.x = 0.35;
    g.add(ring);
    return { object: g, update: (t) => { g.children[0].rotation.y = t * 0.3; ring.rotation.y = -t * 0.15; } };
  },
  network(m) { // decentralised networks: nodes linked peer-to-peer, pulses travelling
    const g = new THREE.Group();
    const nodes = [];
    for (let i = 0; i < 9; i++) {
      const p = new THREE.Vector3((Math.random() - 0.5) * 0.5, (Math.random() - 0.5) * 0.4, (Math.random() - 0.5) * 0.3);
      const n = new THREE.Mesh(new THREE.IcosahedronGeometry(0.025, 0), m.solid.clone());
      n.material.opacity = 0.95;
      n.position.copy(p);
      g.add(n); nodes.push(p);
    }
    const links = [];
    nodes.forEach((a, i) => nodes.forEach((b, j) => { if (j > i && a.distanceTo(b) < 0.32) links.push(a, b); }));
    g.add(new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(links), m.line));
    const pulse = new THREE.Mesh(new THREE.SphereGeometry(0.015, 8, 6), m.solid.clone());
    pulse.material.opacity = 1;
    g.add(pulse);
    return {
      object: g,
      update: (t) => {
        g.rotation.y = t * 0.35;
        if (links.length) {
          const k = Math.floor(t * 1.5) % (links.length / 2);
          const f = (t * 1.5) % 1;
          pulse.position.lerpVectors(links[k * 2], links[k * 2 + 1], f);
        }
      },
    };
  },
});

// ---------------------------------------------------------------- helpers
let beamAlpha;
function beamAlphaMap() {
  if (beamAlpha) return beamAlpha;
  const c = document.createElement('canvas');
  c.width = 4; c.height = 128;
  const g = c.getContext('2d');
  const grd = g.createLinearGradient(0, 0, 0, 128);
  grd.addColorStop(0, '#000');
  grd.addColorStop(1, '#fff');
  g.fillStyle = grd;
  g.fillRect(0, 0, 4, 128);
  beamAlpha = new THREE.CanvasTexture(c);
  return beamAlpha;
}

function makeLabel() {
  const c = document.createElement('canvas');
  c.width = 640; c.height = 200;
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function drawLabel(tex, ex, color, visited) {
  const c = tex.image;
  const g = c.getContext('2d');
  const accent = '#' + new THREE.Color(color).getHexString();
  g.clearRect(0, 0, c.width, c.height);
  g.fillStyle = 'rgba(5,7,12,0.86)';
  g.fillRect(8, 8, 624, 184);
  g.strokeStyle = visited ? accent : 'rgba(148,163,184,0.35)';
  g.lineWidth = 2;
  g.strokeRect(9, 9, 622, 182);
  drawBrackets(g, 8, 8, 624, 184, 22, accent, 4);
  g.textAlign = 'center';
  g.fillStyle = accent;
  g.font = `700 32px ${FONT.mono}`;
  const head = `${ex.year}${ex.tag ? `  //  ${ex.tag.toUpperCase()}` : ''}`;
  g.fillText(head, 320, 66, 560);
  if (visited) {
    const wHead = Math.min(g.measureText(head).width, 560);
    drawCheck(g, 320 - wHead / 2 - 40, 40, 28, accent, 5);
  }
  g.fillStyle = '#e5e7eb';
  g.font = `500 46px ${FONT.ui}`;
  g.fillText(ex.title, 320, 142, 590);
  tex.needsUpdate = true;
}

// Ceiling spot cone ("emplacements éclairés par un spot")
const spotGeo = new THREE.CylinderGeometry(0.08, 0.55, 2.45, 32, 1, true);
spotGeo.translate(0, -1.225, 0);

const pedestalGeo = new THREE.CylinderGeometry(0.32, 0.38, 0.95, 32);
const pedestalMat = new THREE.MeshStandardMaterial({ color: 0x1a1a20, metalness: 0.7, roughness: 0.35 });
const ringGeo = new THREE.TorusGeometry(0.33, 0.012, 8, 64);
const beamGeo = new THREE.CylinderGeometry(0.3, 0.3, 1.25, 32, 1, true);

// ---------------------------------------------------------------- Exhibit
export class Exhibit {
  /**
   * @param {object} data   exhibit content from rooms.js
   * @param {number} color  room light color
   * @param {THREE.Vector3} spot  position in hall coordinates
   */
  constructor(data, color, spot) {
    this.data = data;
    this.revealed = false;
    this.visited = false;
    this.focus = 0;
    this.beam = 0; // 0..1, tweened

    const root = new THREE.Group();
    root.name = `Exhibit_${data.title}`;
    root.position.copy(spot);
    this.root = root;

    this.pedestal = new THREE.Mesh(pedestalGeo, pedestalMat);
    this.pedestal.position.y = 0.475;
    root.add(this.pedestal);

    const col = new THREE.Color(color);
    this.ringMat = new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: 0.15, toneMapped: false });
    const ring = new THREE.Mesh(ringGeo, this.ringMat);
    ring.rotation.x = Math.PI / 2;
    ring.position.y = 0.96;
    root.add(ring);

    this.beamMat = new THREE.MeshBasicMaterial({
      color: col, transparent: true, opacity: 0, alphaMap: beamAlphaMap(),
      depthWrite: false, side: THREE.DoubleSide, toneMapped: false,
    });
    const beam = new THREE.Mesh(beamGeo, this.beamMat);
    beam.position.y = 0.95 + 0.625;
    root.add(beam);

    const make = HOLOGRAMS[data.icon] ?? HOLOGRAMS.spark;
    const holo = make(holoMats(color));
    this.holo = holo;
    this.holoPivot = new THREE.Group();
    this.holoPivot.position.y = 1.5;
    this.holoPivot.scale.setScalar(0.001);
    this.holoPivot.add(holo.object);
    root.add(this.holoPivot);

    this.color = color;
    this.labelTex = makeLabel();
    drawLabel(this.labelTex, data, color, false);
    this.labelMat = new THREE.SpriteMaterial({ map: this.labelTex, transparent: true, opacity: 0, depthWrite: false, toneMapped: false });
    const label = new THREE.Sprite(this.labelMat);
    label.scale.set(1.0, 0.3125, 1);
    label.position.y = 2.2;
    root.add(label);

    // Spot from the ceiling onto the pedestal
    this.spotMat = new THREE.MeshBasicMaterial({
      color: col, transparent: true, opacity: 0, alphaMap: beamAlphaMap(),
      depthWrite: false, side: THREE.DoubleSide, toneMapped: false,
    });
    const spotCone = new THREE.Mesh(spotGeo, this.spotMat);
    spotCone.position.y = 3.4;
    root.add(spotCone);

    this._world = new THREE.Vector3();
  }

  worldCenter() {
    return this.holoPivot.getWorldPosition(this._world);
  }

  reveal() {
    if (this.revealed) return;
    this.revealed = true;
    const tl = gsap.timeline();
    tl.to(this.ringMat, { opacity: 1, duration: 0.4, ease: 'power2.out' })
      .to(this, { beam: 1, duration: 0.6 }, '<0.1')
      .to(this.holoPivot.scale, { x: 1, y: 1, z: 1, duration: 1.1, ease: 'elastic.out(1, 0.6)' }, '<0.15')
      .fromTo(this.holoPivot.position, { y: 1.1 }, { y: 1.5, duration: 0.9, ease: 'power3.out' }, '<')
      .to(this.labelMat, { opacity: 1, duration: 0.5 }, '<0.4');
  }

  hide() {
    if (!this.revealed) return;
    this.revealed = false;
    gsap.killTweensOf([this, this.ringMat, this.holoPivot.scale, this.holoPivot.position, this.labelMat]);
    gsap.to(this.holoPivot.scale, { x: 0.001, y: 0.001, z: 0.001, duration: 0.5, ease: 'power2.in' });
    gsap.to(this, { beam: 0, duration: 0.5 });
    gsap.to(this.labelMat, { opacity: 0, duration: 0.5 });
    gsap.to(this.ringMat, { opacity: this.visited ? 0.5 : 0.15, duration: 0.5 });
  }

  markVisited() {
    if (this.visited) return;
    this.visited = true;
    drawLabel(this.labelTex, this.data, this.color, true);
    const c = new THREE.Color(this.color);
    gsap.fromTo(this.ringMat.color, { r: 1, g: 1, b: 1 }, { r: c.r, g: c.g, b: c.b, duration: 1.2 });
    gsap.fromTo(this.ringMat, { opacity: 1 }, { opacity: 1, duration: 0.1 });
  }

  update(t, dt, distance, focused) {
    if (distance < REVEAL_DIST) this.reveal();
    else if (distance > REVEAL_DIST + 1.5) this.hide();
    this.focus = THREE.MathUtils.lerp(this.focus, focused ? 1 : 0, 1 - Math.exp(-dt * 8));
    if (this.revealed || this.beam > 0) {
      this.holo.update(t * (1 + this.focus * 1.5));
      this.holoPivot.rotation.y += dt * this.focus * 1.2;
      const s = 1 + this.focus * 0.18;
      this.holo.object.scale.setScalar(s);
    }
    this.beamMat.opacity = this.beam * (0.16 + this.focus * 0.1 + Math.sin(t * 6) * 0.02);
    // the spot is always faintly on (draws the eye), brighter once revealed
    this.spotMat.opacity = 0.05 + this.beam * 0.07 + (this.visited ? 0.03 : 0);
  }
}

// ---------------------------------------------------------------- Borne
// Stabilization terminal of the Stabilization Chamber (hall 0). Same interface
// as Exhibit. Built from public/models/terminal.glb ("Scifi terminal" by
// lorib2306, CC-BY — see terminal.js) when it loaded, else a simple kiosk.
// Each terminal (and its spotlight) glows cyan until activated, flashes gold,
// then settles emerald;
// its live status (number, year, title, "press E") is drawn on its screen.
const kioskMat = new THREE.MeshStandardMaterial({ color: 0x15151b, metalness: 0.75, roughness: 0.3 });
const kioskBodyGeo = new THREE.BoxGeometry(0.56, 1.0, 0.36);
const kioskHeadGeo = new THREE.BoxGeometry(0.72, 0.06, 0.5);
const colliderMat = new THREE.MeshBasicMaterial({ visible: false }); // invisible, still hit by raycasts

const TERMINAL_IDLE = '#38bdf8'; // cyan: waiting to be activated
const TERMINAL_DONE = '#10b981'; // emerald: activated
const TERMINAL_FLASH = '#fbbf24'; // gold: the moment of activation
const SPOT_IDLE = 0.14; // spotlight opacity at rest

let terminalModel = null; // prepared template from terminal.js (loadTerminal)
/** Use the loaded terminal.glb for every Borne created after this call. */
export function setTerminalModel(template) { terminalModel = template; }

export class Borne {
  /**
   * @param {object} data
   * @param {number} color  room light colour (unused by the model, kept for the interface)
   * @param {THREE.Vector3} spot  position in hall coordinates
   * @param {THREE.Vector3} [faceTo]  point the terminal turns toward (hall coordinates)
   */
  constructor(data, color, spot, faceTo = null) {
    this.data = data;
    this.color = color;
    this.promptText = '';
    this.revealed = false;
    this.visited = false;
    this.focus = 0;

    const root = new THREE.Group();
    root.name = `Borne_${data.borne}`;
    root.position.copy(spot);
    // face the given point (the middle of the chamber), else across the corridor
    root.rotation.y = faceTo ? Math.atan2(faceTo.x - spot.x, faceTo.z - spot.z) : (spot.z > 0 ? Math.PI : 0);
    this.root = root;

    // live status canvas (wide on the model's screen, 3:2 on the kiosk)
    const wide = !!terminalModel?.screen;
    this.wide = wide;
    this.canvas = document.createElement('canvas');
    this.canvas.width = wide ? 1024 : 640;
    this.canvas.height = wide ? 520 : 420;
    this.tex = new THREE.CanvasTexture(this.canvas);
    this.tex.colorSpace = THREE.SRGBColorSpace;
    this.tex.anisotropy = 4;
    this.screenMat = new THREE.MeshBasicMaterial({ map: this.tex, toneMapped: false });

    this.glowMats = []; // the model's emissive materials, tinted per state
    if (terminalModel) {
      const body = terminalModel.root.clone(true);
      body.traverse((o) => {
        if (!o.isMesh) return;
        o.material = Array.isArray(o.material) ? o.material.map((m) => m.clone()) : o.material.clone();
        for (const m of Array.isArray(o.material) ? o.material : [o.material]) {
          if (m.emissive) { m.emissive.set(TERMINAL_IDLE); m.emissiveIntensity = 1.4; this.glowMats.push(m); }
        }
      });
      root.add(body);
      const f = terminalModel.footprint;
      this.pedestal = new THREE.Mesh(new THREE.BoxGeometry(f.x, f.y, f.z), colliderMat);
      this.pedestal.position.y = f.y / 2;
      root.add(this.pedestal);

      const sc = terminalModel.screen;
      if (sc) {
        // lay the status display on the screen face, a little inside its bezel
        const w = sc.width * 0.9, h = Math.min(sc.height * 0.86, w * (this.canvas.height / this.canvas.width));
        this.screen = new THREE.Mesh(new THREE.PlaneGeometry(w, h), this.screenMat);
        this.screen.position.copy(sc.center);
        const m = new THREE.Matrix4().makeBasis(new THREE.Vector3().crossVectors(sc.up, sc.normal), sc.up, sc.normal);
        this.screen.quaternion.setFromRotationMatrix(m);
      } else {
        this.screen = new THREE.Mesh(new THREE.PlaneGeometry(0.64, 0.42), this.screenMat);
        this.screen.position.set(0, f.y + 0.05, 0);
      }
      root.add(this.screen);
    } else {
      this.pedestal = new THREE.Mesh(kioskBodyGeo, kioskMat);
      this.pedestal.position.y = 0.5;
      root.add(this.pedestal);
      const head = new THREE.Mesh(kioskHeadGeo, kioskMat);
      head.position.set(0, 1.03, 0.04);
      head.rotation.x = -0.6;
      root.add(head);
      this.screen = new THREE.Mesh(new THREE.PlaneGeometry(0.64, 0.42), this.screenMat);
      this.screen.position.set(0, 1.07, 0.08);
      this.screen.rotation.x = -0.6;
      root.add(this.screen);
    }

    // spot from the ceiling: its colour shows the terminal's state
    this.spotMat = new THREE.MeshBasicMaterial({
      color: new THREE.Color(TERMINAL_IDLE), transparent: true, opacity: SPOT_IDLE, alphaMap: beamAlphaMap(),
      depthWrite: false, side: THREE.DoubleSide, toneMapped: false,
    });
    const spotMesh = new THREE.Mesh(spotGeo, this.spotMat);
    spotMesh.position.y = 3.4;
    root.add(spotMesh);

    this._world = new THREE.Vector3();
    this._t = 0;
    this.draw(0);
  }

  worldCenter() { return this.screen.getWorldPosition(this._world); }

  /** Facing direction in hall coordinates (x, z) — where a visitor stands to use it. */
  facing(out = new THREE.Vector3()) { return out.set(Math.sin(this.root.rotation.y), 0, Math.cos(this.root.rotation.y)); }

  draw(t) {
    const g = this.canvas.getContext('2d');
    const w = this.canvas.width, h = this.canvas.height;
    const ok = this.visited;
    const accent = ok ? TERMINAL_DONE : TERMINAL_IDLE;
    g.fillStyle = '#05070c';
    g.fillRect(0, 0, w, h);
    g.globalAlpha = 0.12;
    g.fillStyle = accent;
    for (let y = (t * 40) % 6; y < h; y += 6) g.fillRect(0, y, w, 2);
    g.globalAlpha = 1;
    g.strokeStyle = 'rgba(148,163,184,0.35)';
    g.lineWidth = 2;
    g.strokeRect(14, 14, w - 28, h - 28);
    drawBrackets(g, 14, 14, w - 28, h - 28, 36, accent, 5);
    const x = this.wide ? 56 : 40, tw = w - 2 * x;
    const ys = this.wide ? [84, 190, 268, 334, 450, 422] : [66, 156, 222, 280, 370, 344];
    g.fillStyle = accent;
    g.font = `700 ${this.wide ? 30 : 24}px ${FONT.mono}`;
    g.fillText(`TERMINAL DE STABILISATION // 0${this.data.borne}`, x, ys[0], tw);
    g.font = `${this.wide ? 72 : 54}px ${FONT.display}`;
    g.fillStyle = '#e5e7eb';
    g.fillText(this.data.year, x, ys[1], tw);
    g.font = `500 ${this.wide ? 46 : 34}px ${FONT.ui}`;
    g.fillText(this.data.title, x, ys[2], tw);
    g.font = `400 ${this.wide ? 28 : 24}px ${FONT.mono}`;
    g.fillStyle = 'rgba(229,231,235,0.65)';
    if (this.data.borne === 1 && this.promptText) {
      const max = this.wide ? 52 : 34;
      const p = this.promptText.length > max ? `${this.promptText.slice(0, max - 1)}…` : this.promptText;
      g.fillText(`> "${p}"`, x, ys[3], tw);
    } else {
      g.fillText(this.data.tag.toUpperCase(), x, ys[3], tw);
    }
    g.fillStyle = accent;
    g.font = `700 ${this.wide ? 36 : 28}px ${FONT.mono}`;
    const box = this.wide ? 38 : 30;
    if (ok) {
      drawBox(g, x, ys[5], box, accent, true);
      drawCheck(g, x + 4, ys[5] + 4, box - 8, '#05070c', 4);
      g.fillText('ACTIVÉ', x + box + 16, ys[4]);
    } else {
      if (Math.floor(t * 2) % 2 === 0) drawChevron(g, x, ys[5] + 2, box - 4, accent);
      g.fillText('APPUYEZ SUR E POUR ACTIVER', x + box + 6, ys[4], tw - box);
    }
    this.tex.needsUpdate = true;
  }

  setPrompt(text) { this.promptText = text; this.draw(this._t); }

  reveal() { this.revealed = true; }
  hide() { this.revealed = false; }

  markVisited() {
    if (this.visited) return;
    this.visited = true;
    // gold flash at activation, settling to emerald
    const flash = new THREE.Color(TERMINAL_FLASH), done = new THREE.Color(TERMINAL_DONE);
    const k = { t: 0 };
    const apply = () => {
      for (const m of this.glowMats) m.emissive.copy(flash).lerp(done, k.t);
      this.spotMat.color.copy(flash).lerp(done, k.t);
    };
    apply();
    gsap.to(k, { t: 1, duration: 1.4, delay: 0.35, ease: 'power2.inOut', onUpdate: apply });
    for (const m of this.glowMats) gsap.fromTo(m, { emissiveIntensity: 3 }, { emissiveIntensity: 1.4, duration: 1.6, ease: 'power2.out' });
    gsap.fromTo(this.spotMat, { opacity: 0.5 }, { opacity: SPOT_IDLE, duration: 1.2 });
    this.draw(this._t);
  }

  update(t, dt, distance, focused) {
    this._t = t;
    if (distance < REVEAL_DIST) this.reveal(); else this.hide();
    this.focus = THREE.MathUtils.lerp(this.focus, focused ? 1 : 0, 1 - Math.exp(-dt * 8));
    // redraw ~8×/s while nearby (scanlines / blinking)
    if (distance < REVEAL_DIST + 3 && Math.floor(t * 8) !== this._lastDraw) {
      this._lastDraw = Math.floor(t * 8);
      this.draw(t);
    }
    this.screen.scale.setScalar(1 + this.focus * 0.04);
  }
}
