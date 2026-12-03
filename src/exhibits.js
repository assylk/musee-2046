import * as THREE from 'three';
import { gsap } from 'gsap';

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

function labelTexture(ex, color) {
  const c = document.createElement('canvas');
  c.width = 512; c.height = 160;
  const g = c.getContext('2d');
  const accent = '#' + new THREE.Color(color).getHexString();
  g.fillStyle = 'rgba(8,8,12,0.82)';
  g.beginPath();
  g.roundRect(6, 6, 500, 148, 28);
  g.fill();
  g.textAlign = 'center';
  g.fillStyle = accent;
  g.font = '600 40px system-ui, sans-serif';
  g.fillText(ex.year, 256, 56);
  g.fillStyle = '#f2efe8';
  g.font = '44px Georgia, serif';
  g.fillText(ex.title, 256, 118, 490);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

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

    this.labelMat = new THREE.SpriteMaterial({ map: labelTexture(data, color), transparent: true, opacity: 0, depthWrite: false, toneMapped: false });
    const label = new THREE.Sprite(this.labelMat);
    label.scale.set(0.9, 0.28, 1);
    label.position.y = 2.15;
    root.add(label);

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
    this.visited = true;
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
  }
}
