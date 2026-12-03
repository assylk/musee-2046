import * as THREE from 'three';
import { gsap } from 'gsap';

// hall.glb has one sliding door on each side wall of the corridor (model ±Z).
// The leaf meshes are regrouped so they can slide straight up into the wall;
// a clipping plane hides the part that would poke out above the frame.
// Behind each door sits a "time portal" that leads to the neighbouring hall.

export const DOOR_X = 0.68; // door centre along the corridor (model X)
const OPEN_DIST = 2.7; // metres from the door at which it opens
const LIFT = 2.6; // how far the leaf slides up
const TOP_Y = 2.52; // top of the opening: leaf is clipped above this

export const DOOR_DEFS = {
  // side: -1 = wall at model z ≈ -4, +1 = wall at z ≈ +4
  prev: {
    side: -1,
    z: -3.99,
    leaf: ['yang_0220325', 'yang_0220326', 'yang_0220327', 'yang_0220328', 'yang_0220329'],
    strips: ['yang_0220319', 'yang_0220320', 'yang_0220322'],
  },
  next: {
    side: 1,
    z: 4.0,
    leaf: ['yang_0220341', 'yang_0220342', 'yang_0220343', 'yang_0220344', 'yang_0220345'],
    strips: ['yang_0220337', 'yang_0220334', 'yang_0220335'],
  },
};

const OPEN_COLOR = new THREE.Color(0x6dffb0);
const LOCKED_COLOR = new THREE.Color(0xff3355);
const clipPlane = new THREE.Plane(new THREE.Vector3(0, -1, 0), TOP_Y);

// ------------------------------------------------------------ portal shader
const portalVert = /* glsl */ `
  varying vec2 vUv;
  void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }
`;
const portalFrag = /* glsl */ `
  uniform float uTime;
  uniform float uOpen;
  uniform vec3 uColor;
  varying vec2 vUv;
  void main() {
    vec2 p = vUv - 0.5;
    p.x *= 1.1;
    float r = length(p);
    float a = atan(p.y, p.x);
    float swirl = sin(a * 5.0 + r * 28.0 - uTime * 2.5) * 0.5 + 0.5;
    float rings = sin(r * 46.0 - uTime * 5.0) * 0.5 + 0.5;
    float core = smoothstep(0.32, 0.0, r);
    vec3 col = uColor * (0.25 + 0.9 * swirl * rings) + vec3(1.0) * core * 0.9;
    col *= smoothstep(0.75, 0.2, r);
    gl_FragColor = vec4(col * uOpen, 1.0);
  }
`;

// Wall plaque beside the door: [kicker, years, title]
function signTexture(lines, color) {
  const c = document.createElement('canvas');
  c.width = 640; c.height = 400;
  const g = c.getContext('2d');
  const accent = '#' + new THREE.Color(color).getHexString();
  g.fillStyle = 'rgba(8,8,12,0.9)';
  g.beginPath();
  g.roundRect(0, 0, c.width, c.height, 24);
  g.fill();
  g.fillStyle = accent;
  g.fillRect(0, 0, 10, c.height);
  g.fillStyle = accent;
  g.font = '600 34px system-ui, sans-serif';
  g.fillText(lines[0], 48, 84, 560);
  g.fillStyle = 'rgba(242,239,232,0.7)';
  g.font = '600 38px system-ui, sans-serif';
  g.fillText(lines[1], 48, 170, 560);
  g.fillStyle = '#f2efe8';
  g.font = '56px Georgia, serif';
  // wrap the title on two lines if needed
  const words = lines[2].split(' ');
  let line = '', y = 260;
  for (const w of words) {
    const test = line ? `${line} ${w}` : w;
    if (g.measureText(test).width > 560 && line) { g.fillText(line, 48, y); line = w; y += 66; }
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
   * @param {object} opts { locked, portalColor, signLines, signColor }
   */
  constructor(hall, kind, { locked = false, portalColor = 0xffffff, signLines, signColor = 0xffffff }) {
    const def = DOOR_DEFS[kind];
    this.kind = kind;
    this.side = def.side;
    this.locked = locked;
    this.open = 0; // 0 closed … 1 fully open (tweened)
    this.wantOpen = false;
    this.onLockedBump = null;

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
      o.traverse((m) => {
        if (!m.isMesh) return;
        m.material.clippingPlanes = [clipPlane];
      });
    }

    // --- light strips around the frame: show the door's state
    this.stripMats = [];
    for (const name of def.strips) {
      const o = hall.getObjectByName(name);
      o?.traverse((m) => { if (m.isMesh && m.material.emissive) this.stripMats.push(m.material); });
    }
    this.baseStrip = new THREE.Color(signColor);
    this.stripColor = this.baseStrip.clone();

    // --- portal behind the door
    this.portalMat = new THREE.ShaderMaterial({
      vertexShader: portalVert,
      fragmentShader: portalFrag,
      uniforms: { uTime: { value: 0 }, uOpen: { value: 0 }, uColor: { value: new THREE.Color(portalColor) } },
      toneMapped: false,
    });
    const portal = new THREE.Mesh(new THREE.PlaneGeometry(2.8, 2.55), this.portalMat);
    portal.position.set(DOOR_X, 1.27, this.side * 4.12);
    if (this.side > 0) portal.rotation.y = Math.PI; // face into the room
    portal.visible = false;
    portal.userData.noCollide = true;
    this.portal = portal;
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
    this._bumped = false;
    this.setStrips(locked ? LOCKED_COLOR : this.baseStrip, locked ? 0.6 : 1);
  }

  setStrips(color, intensity = 1) {
    for (const m of this.stripMats) { m.emissive.copy(color); m.emissiveIntensity = intensity; }
  }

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
  }

  /** @param {THREE.Vector3} local player position in hall coordinates */
  update(local, time) {
    this.portalMat.uniforms.uTime.value = time;
    const dist = this._center.distanceTo(new THREE.Vector2(local.x, local.z));
    const near = dist < OPEN_DIST;

    if (this.locked) {
      if (near && !this._bumped) {
        this._bumped = true;
        this.onLockedBump?.(this);
        // little "access denied" shake
        gsap.fromTo(this.leaf.position, { x: -0.03 }, { x: 0, duration: 0.5, ease: 'elastic.out(3, 0.2)' });
        gsap.fromTo(this, { flash: 3 }, { flash: 0.6, duration: 0.8, onUpdate: () => this.setStrips(LOCKED_COLOR, this.flash) });
      } else if (!near) this._bumped = false;
      return;
    }

    if (near !== this.wantOpen) {
      this.wantOpen = near;
      gsap.killTweensOf(this);
      gsap.to(this, {
        open: near ? 1 : 0,
        duration: near ? 1.2 : 0.9,
        ease: near ? 'power3.inOut' : 'power2.in',
        onUpdate: () => this._apply(),
      });
      this.setStrips(near ? OPEN_COLOR : this.baseStrip, near ? 2 : 1);
    }
  }

  /** True when the player has walked into the open doorway. */
  crossed(local) {
    return !this.locked && this.open > 0.75
      && Math.abs(local.x - DOOR_X) < 1.2
      && local.z * this.side > 3.95;
  }
}
