import * as THREE from 'three';
import { gsap } from 'gsap';
import { FONT, drawBrackets } from './typeface.js';
import { RealWorldPortal } from './realWorld.js';

// hall.glb has one sliding door on each side wall of the corridor (model ±Z).
// The leaf meshes are regrouped so they can slide straight up into the wall;
// a clipping plane hides the part that would poke out above the frame.
// Behind each door sits a temporal portal (vortex shader) to the neighbouring
// hall. A portal can be:
//   'open'   – vortex in the destination's colour, you can walk through
//   'locked' – red unstable shield: the door opens on it but it blocks you
//   'sealed' – the door never opens (back wall of the Stabilisation Chamber)

export const DOOR_X = 0.68; // door centre along the corridor (model X)
const OPEN_DIST = 2.7; // metres from the door at which it opens
const BUMP_DIST = 1.5; // closer than this to a locked/sealed door → "bump"
const LIFT = 2.6; // how far the leaf slides up
const TOP_Y = 2.52; // top of the opening: leaf is clipped above this

export const DOOR_DEFS = {
  // side: -1 = wall at model z ≈ -4, +1 = wall at z ≈ +4
  prev: {
    side: -1,
    leaf: ['yang_0220325', 'yang_0220326', 'yang_0220327', 'yang_0220328', 'yang_0220329'],
    strips: ['yang_0220319', 'yang_0220320', 'yang_0220322'],
  },
  next: {
    side: 1,
    leaf: ['yang_0220341', 'yang_0220342', 'yang_0220343', 'yang_0220344', 'yang_0220345'],
    strips: ['yang_0220337', 'yang_0220334', 'yang_0220335'],
  },
};

const LOCK_COLOR = new THREE.Color(0xff2a4a);
const clipPlane = new THREE.Plane(new THREE.Vector3(0, -1, 0), TOP_Y);

// ------------------------------------------------------------ portal shader
const portalVert = /* glsl */ `
  varying vec2 vUv;
  void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }
`;
const portalFrag = /* glsl */ `
  uniform float uTime;
  uniform float uOpen;
  uniform float uLock;   // 1 = red unstable shield, 0 = calm vortex
  uniform float uFlash;  // unlock flash
  uniform vec3 uColor;
  uniform vec3 uLockColor;
  varying vec2 vUv;

  float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
  float noise(vec2 p) {
    vec2 i = floor(p), f = fract(p);
    vec2 u = f * f * (3.0 - 2.0 * f);
    return mix(mix(hash(i), hash(i + vec2(1, 0)), u.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), u.x), u.y);
  }

  void main() {
    vec2 p = vUv - 0.5;
    p.x *= 1.1;
    float r = length(p);
    float a = atan(p.y, p.x);

    // calm vortex
    float swirl = sin(a * 5.0 + r * 28.0 - uTime * 2.5) * 0.5 + 0.5;
    float rings = sin(r * 46.0 - uTime * 5.0) * 0.5 + 0.5;
    float core = smoothstep(0.32, 0.0, r);
    vec3 vortex = uColor * (0.25 + 0.9 * swirl * rings) + vec3(1.0) * core * 0.9;
    vortex *= smoothstep(0.75, 0.2, r);

    // unstable shield: pulsing hex-ish grid + electric arcs
    float pulse = 0.55 + 0.45 * sin(uTime * 6.0);
    vec2 g = vUv * vec2(14.0, 13.0);
    float gx = abs(fract(g.x + 0.5 * floor(g.y)) - 0.5);
    float gy = abs(fract(g.y) - 0.5);
    float grid = smoothstep(0.42, 0.5, max(gx, gy));
    float n = noise(vec2(vUv.x * 6.0, uTime * 3.0)) ;
    float arc = smoothstep(0.03, 0.0, abs(vUv.y - (0.2 + n * 0.6) + 0.15 * sin(vUv.x * 20.0 + uTime * 9.0)));
    float crackle = step(0.985, hash(floor(vUv * 60.0) + floor(uTime * 20.0)));
    vec3 shield = uLockColor * (0.25 + 0.35 * pulse + 0.5 * grid) + vec3(1.0, 0.8, 0.85) * (arc * 0.9 + crackle);

    vec3 col = mix(vortex, shield, uLock) + vec3(1.0) * uFlash;
    gl_FragColor = vec4(col * uOpen, 1.0);
  }
`;

// Wall plaque beside the door: [kicker, years, title]
function signTexture(lines, color) {
  const c = document.createElement('canvas');
  c.width = 640; c.height = 400;
  const g = c.getContext('2d');
  const accent = '#' + new THREE.Color(color).getHexString();
  g.fillStyle = 'rgba(5,7,12,0.92)';
  g.fillRect(0, 0, c.width, c.height);
  g.strokeStyle = 'rgba(148,163,184,0.35)';
  g.lineWidth = 2;
  g.strokeRect(1, 1, c.width - 2, c.height - 2);
  drawBrackets(g, 1, 1, c.width - 2, c.height - 2, 28, accent, 5);
  g.fillStyle = accent;
  g.fillRect(48, 100, 64, 4);
  g.font = `700 30px ${FONT.mono}`;
  g.fillText(lines[0], 48, 78, 560);
  g.fillStyle = '#e5e7eb';
  g.font = `40px ${FONT.display}`;
  g.fillText(lines[1], 48, 172, 560);
  g.fillStyle = 'rgba(229,231,235,0.8)';
  g.font = `400 40px ${FONT.ui}`;
  const words = lines[2].split(' ');
  let line = '', y = 260;
  for (const w of words) {
    const test = line ? `${line} ${w}` : w;
    if (g.measureText(test).width > 560 && line) { g.fillText(line, 48, y); line = w; y += 62; }
    else line = test;
  }
  g.fillText(line, 48, y);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export class Door {
  /**
   * @param {THREE.Object3D} hall  the room's hall clone (model coordinates)
   * @param {'prev'|'next'} kind
   * @param {object} opts { state, portalColor, signLines, signColor }
   */
  constructor(hall, kind, { state = 'open', portalColor = 0xffffff, signLines, signColor = 0xffffff, realWorld = null }) {
    const def = DOOR_DEFS[kind];
    this.kind = kind;
    this.side = def.side;
    this.state = state;
    this.open = 0; // 0 closed … 1 fully open (tweened)
    this.wantOpen = false;
    this.onBump = null; // (door) => void — walked into a locked / sealed door
    this.portalColor = new THREE.Color(portalColor);

    // --- leaf: regroup the leaf meshes under one pivot we can lift
    hall.updateMatrixWorld(true);
    this.leaf = new THREE.Group();
    this.leaf.name = `DoorLeaf_${kind}`;
    hall.add(this.leaf);
    this.leaf.updateMatrixWorld(true);
    for (const name of def.leaf) {
      const o = hall.getObjectByName(name);
      if (!o) { console.warn(`[musee] door mesh ${name} missing`); continue; }
      this.leaf.attach(o);
      o.traverse((m) => { if (m.isMesh) m.material.clippingPlanes = [clipPlane]; });
    }

    // --- light strips around the frame show the door's state
    this.stripMats = [];
    for (const name of def.strips) {
      hall.getObjectByName(name)?.traverse((m) => { if (m.isMesh && m.material.emissive) this.stripMats.push(m.material); });
    }

    // --- portal behind the door
    this.portalMat = new THREE.ShaderMaterial({
      vertexShader: portalVert,
      fragmentShader: portalFrag,
      uniforms: {
        uTime: { value: 0 },
        uOpen: { value: 0 },
        uLock: { value: state === 'open' ? 0 : 1 },
        uFlash: { value: 0 },
        uColor: { value: this.portalColor.clone() },
        uLockColor: { value: LOCK_COLOR.clone() },
      },
      toneMapped: false,
    });
    const portal = new THREE.Mesh(new THREE.PlaneGeometry(2.8, 2.55), this.portalMat);
    portal.position.set(DOOR_X, 1.27, this.side * 4.12);
    if (this.side > 0) portal.rotation.y = Math.PI; // face into the room
    portal.visible = false;
    portal.userData.noCollide = true;
    this.portal = portal;
    // final door: opens onto the real, present-day world instead of a vortex
    this.realWorld = realWorld ? new RealWorldPortal(hall, this, realWorld, DOOR_X) : null;
    hall.add(portal);

    // --- plaque on the wall beside the door (above it is a dropped ceiling)
    if (signLines) {
      const sign = new THREE.Mesh(
        new THREE.PlaneGeometry(1.1, 0.69),
        new THREE.MeshBasicMaterial({ map: signTexture(signLines, signColor), transparent: true, toneMapped: false }),
      );
      sign.position.set(DOOR_X + 2.15, 1.55, this.side * 3.92);
      if (this.side > 0) sign.rotation.y = Math.PI;
      sign.userData.noCollide = true;
      hall.add(sign);
    }

    this._center = new THREE.Vector2(DOOR_X, this.side * 3.6);
    this._v2 = new THREE.Vector2();
    this._bumped = false;
    this._refreshStrips();
  }

  get passable() { return this.state === 'open' && this.open > 0.75; }

  _refreshStrips(intensity) {
    let color, k;
    if (this.state === 'open') { color = this.portalColor; k = this.wantOpen ? 2.2 : 1.2; }
    else if (this.state === 'locked') { color = LOCK_COLOR; k = 1; }
    else { color = LOCK_COLOR; k = 0.35; }
    for (const m of this.stripMats) { m.emissive.copy(color); m.emissiveIntensity = intensity ?? k; }
  }

  /** Locked → open: the shield collapses into a vortex of the next era's colour. */
  unlock() {
    if (this.state === 'open') return;
    this.state = 'open';
    const u = this.portalMat.uniforms;
    gsap.timeline()
      .to(u.uFlash, { value: 1.5, duration: 0.25, ease: 'power2.out' })
      .to(u.uLock, { value: 0, duration: 1.2, ease: 'power2.inOut' }, '<')
      .to(u.uFlash, { value: 0, duration: 1.4, ease: 'power2.out' }, '>-0.6');
    this._refreshStrips(4);
    gsap.to({}, { duration: 1.2, onComplete: () => this._refreshStrips() });
    this.wantOpen = false; // re-evaluate opening on next update
    this.realWorld?.activate();
  }

  /** Prefetch the real-world panorama (final door only). */
  loadRealWorld() { this.realWorld?.load(); }

  /** Snap fully open (used when the player arrives through this door). */
  forceOpen() {
    gsap.killTweensOf(this);
    this.open = 1;
    this.wantOpen = true;
    this._apply();
  }

  /** Close instantly (used when leaving a hall). */
  reset() {
    gsap.killTweensOf(this);
    this.open = 0;
    this.wantOpen = false;
    this._apply();
  }

  _apply() {
    this.leaf.position.y = this.open * LIFT;
    this.portal.visible = this.open > 0.01;
    this.portalMat.uniforms.uOpen.value = this.open;
    this.realWorld?.apply(this.open);
  }

  /** @param {THREE.Vector3} local player position in hall coordinates */
  update(local, time) {
    this.portalMat.uniforms.uTime.value = time;
    this.realWorld?.update(time);
    const dist = this._center.distanceTo(this._v2.set(local.x, local.z));
    const near = dist < OPEN_DIST && this.state !== 'sealed';

    // walking into a door you can't pass
    if (this.state !== 'open' && dist < BUMP_DIST) {
      if (!this._bumped) {
        this._bumped = true;
        this.onBump?.(this);
        if (this.state === 'sealed') {
          gsap.fromTo(this.leaf.position, { x: -0.03 }, { x: 0, duration: 0.5, ease: 'elastic.out(3, 0.2)' });
        }
        const u = this.portalMat.uniforms;
        gsap.fromTo(u.uFlash, { value: 0.6 }, { value: 0, duration: 0.5 });
        this._refreshStrips(3);
        gsap.to({}, { duration: 0.6, onComplete: () => this._refreshStrips() });
      }
    } else if (dist > BUMP_DIST + 0.5) this._bumped = false;

    if (near !== this.wantOpen) {
      this.wantOpen = near;
      gsap.killTweensOf(this);
      gsap.to(this, {
        open: near ? 1 : 0,
        duration: near ? 1.2 : 0.9,
        ease: near ? 'power3.inOut' : 'power2.in',
        onUpdate: () => this._apply(),
      });
      this._refreshStrips();
    }
  }

  /** True when the player has walked into the open doorway. */
  crossed(local) {
    return this.passable && Math.abs(local.x - DOOR_X) < 1.2 && local.z * this.side > 3.95;
  }
}
