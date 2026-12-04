import * as THREE from 'three';
import { FONT } from './typeface.js';

// "The real world": the Nuit de l'Info room, 3 December 2026, 02:47 — a dark
// room full of PCs, LED strips, monitors scrolling code and people still
// coding. It's its own little scene, rendered by a 360° cube camera and shown
// through the final door (realWorld.js). Viewer at the origin, eye height,
// looking down -X (the direction you look through the door).
//
// buildHackathonRoom() → { scene, update(t) }

const VIOLET = 0x8b5cf6;
const CYAN = 0x22d3ee;
const PINK = 0xf472b6;

function codeTexture(seed) {
  const c = document.createElement('canvas');
  c.width = 512; c.height = 1024; // tall: scrolled vertically
  const g = c.getContext('2d');
  g.fillStyle = '#0b0f17';
  g.fillRect(0, 0, 512, 1024);
  const palette = ['#c792ea', '#82aaff', '#c3e88d', '#f78c6c', '#89ddff', '#e5e7eb', '#ffcb6b'];
  const words = ['const', 'function', 'return', 'await', 'import', 'gsap.to', 'scene.add', 'new THREE', 'if', 'for', '=>', '{', '}', 'player', 'portal', 'astro', 'rooms', 'fix', 'TODO', 'render()', 'mesh'];
  let r = seed * 9301 + 49297;
  const rnd = () => ((r = (r * 9301 + 49297) % 233280) / 233280);
  g.font = `16px ${FONT.mono}`;
  for (let y = 18; y < 1024; y += 20) {
    let x = 12 + Math.floor(rnd() * 5) * 16;
    const n = 2 + Math.floor(rnd() * 6);
    for (let k = 0; k < n && x < 480; k++) {
      const w = words[Math.floor(rnd() * words.length)];
      g.fillStyle = palette[Math.floor(rnd() * palette.length)];
      g.fillText(w, x, y);
      x += g.measureText(w).width + 8;
    }
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(1, 0.5);
  return t;
}

function textTexture(lines, w, h, color = '#e0e7ff') {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  const g = c.getContext('2d');
  g.fillStyle = '#05060c';
  g.fillRect(0, 0, w, h);
  g.textAlign = 'center';
  lines.forEach(({ text, size, font, y, fill }) => {
    g.font = `${size}px ${font}`;
    g.fillStyle = fill ?? color;
    g.shadowColor = fill ?? color;
    g.shadowBlur = 24;
    g.fillText(text, w / 2, y);
  });
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

export function buildHackathonRoom() {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x030308);
  scene.fog = new THREE.FogExp2(0x07061a, 0.045);
  scene.add(new THREE.AmbientLight(0x2a2450, 0.5));

  const dark = new THREE.MeshStandardMaterial({ color: 0x0d0e16, roughness: 0.85 });
  const desk = new THREE.MeshStandardMaterial({ color: 0x1b1d26, roughness: 0.5, metalness: 0.2 });
  const plastic = new THREE.MeshStandardMaterial({ color: 0x111218, roughness: 0.6 });
  const box = (w, h, d, mat, x, y, z, parent = scene) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
    m.position.set(x, y, z);
    parent.add(m);
    return m;
  };

  // room shell: 18 m deep (toward -X), 12 m wide, 3.2 m high
  const room = new THREE.Mesh(new THREE.BoxGeometry(18, 3.2, 12), new THREE.MeshStandardMaterial({ color: 0x0a0b12, roughness: 0.9, side: THREE.BackSide }));
  room.position.set(-8, 1.6 - 1.65, 0); // floor at y = -1.65 (viewer's eye at 0)
  scene.add(room);
  const FLOOR = -1.65;

  // LED strips along the walls (floor and ceiling edges) + their light
  const strip = (color, z, y) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(18, 0.04, 0.04), new THREE.MeshBasicMaterial({ color, toneMapped: false }));
    m.position.set(-8, y, z);
    scene.add(m);
    return m;
  };
  const strips = [strip(VIOLET, -5.95, FLOOR + 0.05), strip(CYAN, 5.95, FLOOR + 0.05), strip(PINK, -5.95, FLOOR + 3.1), strip(VIOLET, 5.95, FLOOR + 3.1)];
  const leds = [
    new THREE.PointLight(VIOLET, 6, 14, 1.6), new THREE.PointLight(CYAN, 6, 14, 1.6),
    new THREE.PointLight(PINK, 4, 12, 1.6), new THREE.PointLight(VIOLET, 4, 12, 1.6),
  ];
  leds[0].position.set(-6, FLOOR + 0.6, -5); leds[1].position.set(-6, FLOOR + 0.6, 5);
  leds[2].position.set(-13, FLOOR + 2.8, -4); leds[3].position.set(-13, FLOOR + 2.8, 4);
  leds.forEach((l) => scene.add(l));

  // rows of desks with monitors, keyboards, coders
  const screens = [];
  const people = [];
  const personMat = new THREE.MeshStandardMaterial({ color: 0x07070b, roughness: 1 });
  let seed = 1;
  for (let row = 0; row < 3; row++) {
    const x = -4 - row * 4;
    for (const side of [-1, 1]) {
      const z = side * 2.6;
      box(1.0, 0.06, 4.2, desk, x, FLOOR + 0.74, z);
      for (let k = 0; k < 3; k++) {
        const zz = z + (k - 1) * 1.35;
        // monitor (facing +X, toward the coder sitting on the +X side)
        const mon = new THREE.Group();
        box(0.06, 0.42, 0.68, plastic, 0, 0, 0, mon);
        const tex = codeTexture(seed++);
        const scr = new THREE.Mesh(new THREE.PlaneGeometry(0.64, 0.38), new THREE.MeshBasicMaterial({ map: tex, toneMapped: false }));
        scr.rotation.y = Math.PI / 2;
        scr.position.x = 0.035;
        mon.add(scr);
        mon.position.set(x - 0.3, FLOOR + 1.08, zz);
        scene.add(mon);
        screens.push({ tex, speed: 0.02 + Math.random() * 0.05 });
        const glow = new THREE.PointLight(0x7aa2ff, 0.6, 2.2, 2);
        glow.position.set(x + 0.2, FLOOR + 1.0, zz);
        scene.add(glow);
        // RGB keyboard
        const kb = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.02, 0.44), new THREE.MeshBasicMaterial({ color: [VIOLET, CYAN, PINK][(row + k) % 3], toneMapped: false }));
        kb.position.set(x + 0.15, FLOOR + 0.78, zz);
        scene.add(kb);
        // coder silhouette (seated, back to the viewer when they face their screen)
        if (Math.random() < 0.8) {
          const p = new THREE.Group();
          box(0.42, 0.55, 0.42, personMat, 0, 0.28, 0, p); // chair back + torso
          const torso = new THREE.Mesh(new THREE.CapsuleGeometry(0.19, 0.42, 4, 10), personMat);
          torso.position.y = 0.62;
          p.add(torso);
          const head = new THREE.Mesh(new THREE.SphereGeometry(0.12, 14, 10), personMat);
          head.position.y = 1.08;
          p.add(head);
          p.position.set(x + 0.75, FLOOR + 0.25, zz);
          p.rotation.z = 0.08; // leaning in
          scene.add(p);
          people.push({ head, phase: Math.random() * 6 });
        }
        // energy drink / mug
        if (Math.random() < 0.5) {
          const can = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.13, 10), new THREE.MeshStandardMaterial({ color: [0x16a34a, 0x2563eb, 0xe11d48][k % 3], metalness: 0.7, roughness: 0.3 }));
          can.position.set(x + 0.05, FLOOR + 0.84, zz + 0.38);
          scene.add(can);
        }
      }
    }
  }
  // pizza box on the first desk
  box(0.42, 0.05, 0.42, new THREE.MeshStandardMaterial({ color: 0x8a6a45, roughness: 0.9 }), -3.9, FLOOR + 0.8, 4.3);

  // far wall: event banner + clock
  const banner = new THREE.Mesh(new THREE.PlaneGeometry(7.2, 1.4), new THREE.MeshBasicMaterial({
    map: textTexture([
      { text: "NUIT DE L'INFO 2026", size: 112, font: FONT.display, y: 140, fill: '#c4b5fd' },
      { text: '3 → 4 DÉCEMBRE · CODER JUSQU\'AU LEVER DU SOLEIL', size: 40, font: FONT.mono, y: 220, fill: '#67e8f9' },
    ], 1440, 280), toneMapped: false,
  }));
  banner.position.set(-16.9, FLOOR + 2.2, 0);
  banner.rotation.y = Math.PI / 2;
  scene.add(banner);
  const clockTex = textTexture([{ text: '02:47', size: 150, font: FONT.display, y: 165, fill: '#f472b6' }], 512, 220);
  const clock = new THREE.Mesh(new THREE.PlaneGeometry(1.3, 0.56), new THREE.MeshBasicMaterial({ map: clockTex, toneMapped: false }));
  clock.position.set(-16.9, FLOOR + 1.05, -4.4);
  clock.rotation.y = Math.PI / 2;
  scene.add(clock);

  // a projector screen glow on the side wall (someone's demo)
  const demo = new THREE.Mesh(new THREE.PlaneGeometry(3.2, 1.8), new THREE.MeshBasicMaterial({ map: codeTexture(99), toneMapped: false }));
  demo.position.set(-9, FLOOR + 1.9, -5.95);
  scene.add(demo);

  // the museum door you just came through stays behind you: dark wall
  box(0.1, 3.2, 12, dark, 1.0, FLOOR + 1.6, 0);

  return {
    scene,
    update(t) {
      screens.forEach((s) => { s.tex.offset.y = (t * s.speed) % 1; });
      const pulse = (k) => 0.65 + 0.35 * Math.sin(t * 0.8 + k);
      leds.forEach((l, k) => { l.intensity = (k < 2 ? 6 : 4) * pulse(k * 1.7); });
      strips.forEach((s, k) => s.material.color.setHex([VIOLET, CYAN, PINK, VIOLET][k]).multiplyScalar(0.7 + 0.3 * pulse(k)));
      people.forEach((p) => { p.head.position.y = 1.08 + Math.sin(t * 0.9 + p.phase) * 0.012; });
    },
  };
}
