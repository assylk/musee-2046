import * as THREE from 'three';
import { gsap } from 'gsap';
import { buildHackathonRoom } from './hackathonRoom.js';

// The final door (Room 5 → December 3, 2026): instead of a time vortex, the
// doorway opens onto the real world you came from — the Nuit de l'Info room at
// 02:47, PCs glowing in the dark, LED strips, people still coding
// (hackathonRoom.js).
//
// - that room is rendered by a 360° cube camera and sampled by view direction,
//   so the doorway behaves like a window into it (correct perspective as you
//   move), with LED light pouring in around the frame
// - cool violet/cyan light spills into the hall: a soft volumetric shaft, a
//   glow on the floor and dust drifting in the beam
// - `glow` (0…3) is driven by the return cinematic in main.js: it overexposes
//   the doorway until everything turns white
//
// Shown while the door is locked: the normal red shield. On unlock, the
// shield flashes away into the real world.

const vert = /* glsl */ `
  varying vec3 vWorld;
  varying vec2 vUv;
  void main() {
    vUv = uv;
    vec4 w = modelMatrix * vec4(position, 1.0);
    vWorld = w.xyz;
    gl_Position = projectionMatrix * viewMatrix * w;
  }
`;
const frag = /* glsl */ `
  uniform samplerCube uCube;
  uniform float uHasTex, uOpen, uFlash, uGlow, uTime;
  varying vec3 vWorld;
  varying vec2 vUv;
  void main() {
    // look "through" the doorway: sample the 360° render along the view ray
    vec3 dir = normalize(vWorld - cameraPosition);
    vec3 col = uHasTex > 0.5 ? textureCube(uCube, dir).rgb : vec3(0.02, 0.02, 0.05);
    // a touch of lift, then overexpose toward white with uGlow
    col = col * (1.15 + uGlow * 1.4) + vec3(0.85, 0.82, 1.0) * uGlow * 0.5;
    // LED light pouring around the frame (violet → cyan)
    float edge = smoothstep(0.0, 0.14, vUv.x) * smoothstep(0.0, 0.14, 1.0 - vUv.x)
               * smoothstep(0.0, 0.1, vUv.y) * smoothstep(0.0, 0.12, 1.0 - vUv.y);
    vec3 led = mix(vec3(0.62, 0.45, 1.0), vec3(0.3, 0.85, 1.0), vUv.x);
    col = mix(led * (0.9 + uGlow), col, edge);
    col += vec3(1.0, 0.97, 0.9) * uFlash;
    gl_FragColor = vec4(col * uOpen, 1.0);
    #include <colorspace_fragment>
  }
`;

// volumetric shaft: a box whose additive light fades from the doorway inward
const shaftVert = /* glsl */ `
  varying vec3 vLocal;
  void main() { vLocal = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }
`;
const shaftFrag = /* glsl */ `
  uniform float uStrength, uTime;
  uniform vec3 uSize;
  varying vec3 vLocal;
  void main() {
    vec3 p = vLocal / uSize + 0.5;            // 0..1 inside the box; z = 1 at the door
    float along = pow(p.z, 1.6);              // bright at the doorway, fading inward
    float side = smoothstep(0.0, 0.25, p.x) * smoothstep(0.0, 0.25, 1.0 - p.x);
    float vert = smoothstep(0.0, 0.2, p.y) * smoothstep(0.0, 0.15, 1.0 - p.y);
    float flick = 0.92 + 0.08 * sin(uTime * 1.7 + p.x * 9.0);
    float a = along * side * vert * flick * uStrength * 0.22;
    gl_FragColor = vec4(mix(vec3(0.62, 0.5, 1.0), vec3(0.35, 0.85, 1.0), p.x) * a, 1.0);
  }
`;

function floorGlowTexture() {
  const c = document.createElement('canvas');
  c.width = 128; c.height = 256;
  const g = c.getContext('2d');
  const grd = g.createLinearGradient(0, 0, 0, 256);
  grd.addColorStop(0, 'rgba(255,255,255,1)');
  grd.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = grd;
  g.fillRect(0, 0, 128, 256);
  const side = g.createLinearGradient(0, 0, 128, 0);
  side.addColorStop(0, 'rgba(0,0,0,1)');
  side.addColorStop(0.2, 'rgba(0,0,0,0)');
  side.addColorStop(0.8, 'rgba(0,0,0,0)');
  side.addColorStop(1, 'rgba(0,0,0,1)');
  g.globalCompositeOperation = 'destination-out';
  g.fillStyle = side;
  g.fillRect(0, 0, 128, 256);
  return new THREE.CanvasTexture(c);
}

export class RealWorldPortal {
  /**
   * @param {THREE.Object3D} hall  the room's hall (model coordinates)
   * @param {object} door          the Door this portal belongs to
   * @param {string} url           360° daylight panorama (equirectangular JPG)
   * @param {number} doorX         door centre along the corridor
   */
  constructor(hall, door, url, doorX) {
    this.door = door;
    this.url = url;
    this.active = false; // true once the door is unlocked
    this.glow = 0; // 0…3, driven by the return cinematic
    this.loaded = false;

    this.mat = new THREE.ShaderMaterial({
      vertexShader: vert,
      fragmentShader: frag,
      uniforms: {
        uCube: { value: null }, uHasTex: { value: 0 }, uOpen: { value: 0 },
        uFlash: { value: 0 }, uGlow: { value: 0 }, uTime: { value: 0 },
      },
      toneMapped: false,
      fog: false,
    });

    // light spilling into the hall from the doorway (side = +1 → door at z ≈ +4)
    const side = door.side;
    const spill = new THREE.Group();
    spill.visible = false;
    const size = new THREE.Vector3(2.7, 2.5, 4.2);
    this.shaftMat = new THREE.ShaderMaterial({
      vertexShader: shaftVert,
      fragmentShader: shaftFrag,
      uniforms: { uStrength: { value: 0 }, uTime: { value: 0 }, uSize: { value: size } },
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
      fog: false,
    });
    const shaft = new THREE.Mesh(new THREE.BoxGeometry(size.x, size.y, size.z), this.shaftMat);
    // box z runs toward the door: put its door face on the doorway, angled down a little
    shaft.position.set(doorX, 1.2, side * (4.0 - size.z / 2));
    if (side < 0) shaft.rotation.y = Math.PI;
    shaft.rotation.x = side * 0.12;
    spill.add(shaft);

    this.floorMat = new THREE.MeshBasicMaterial({
      color: 0x9f8cff, map: floorGlowTexture(), transparent: true, opacity: 0,
      depthWrite: false, blending: THREE.AdditiveBlending, fog: false, toneMapped: false,
    });
    const floor = new THREE.Mesh(new THREE.PlaneGeometry(3.0, 4.2), this.floorMat);
    floor.rotation.x = -Math.PI / 2;
    if (side > 0) floor.rotation.z = Math.PI; // bright end at the door
    floor.position.set(doorX, 0.025, side * (4.0 - 2.1));
    spill.add(floor);

    // dust drifting in the beam
    const n = 160;
    const pos = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) {
      pos[i * 3] = doorX + (Math.random() - 0.5) * 2.4;
      pos[i * 3 + 1] = Math.random() * 2.4;
      pos[i * 3 + 2] = side * (4.0 - Math.random() * 3.6);
    }
    const dustGeo = new THREE.BufferGeometry();
    dustGeo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    this.dustMat = new THREE.PointsMaterial({
      color: 0xc7d2fe, size: 0.025, transparent: true, opacity: 0, depthWrite: false,
      blending: THREE.AdditiveBlending, fog: false, toneMapped: false,
    });
    this.dust = new THREE.Points(dustGeo, this.dustMat);
    this.dust.frustumCulled = false;
    spill.add(this.dust);

    spill.traverse((o) => { o.userData.noCollide = true; });
    hall.add(spill);
    this.spill = spill;
    this.side = side;
    this.doorX = doorX;
  }

  /** Build the real-world room and its 360° camera (once). */
  load() {
    if (this.loaded) return;
    this.loaded = true;
    this.world = buildHackathonRoom();
    this.cubeRT = new THREE.WebGLCubeRenderTarget(384, { type: THREE.HalfFloatType, generateMipmaps: false });
    this.cubeCam = new THREE.CubeCamera(0.05, 60, this.cubeRT);
    this.mat.uniforms.uCube.value = this.cubeRT.texture;
    this._lastRender = -1;
  }

  /** Re-render the room's 360° view (~10×/s, only while the doorway is open). */
  render(renderer, t) {
    if (!this.world || !this.spill.visible) return;
    if (this._lastRender >= 0 && t - this._lastRender < 0.1) return;
    this._lastRender = t;
    this.world.update(t);
    this.cubeCam.update(renderer, this.world.scene);
    this.mat.uniforms.uHasTex.value = 1;
  }

  /** Door unlocked: the red shield flashes away into the real world. */
  activate() {
    if (this.active) return;
    this.active = true;
    this.load();
    const u = this.mat.uniforms;
    u.uOpen.value = this.door.open;
    gsap.delayedCall(0.3, () => {
      this.door.portal.material = this.mat;
      gsap.fromTo(u.uFlash, { value: 1.6 }, { value: 0, duration: 1.6, ease: 'power2.out' });
    });
  }

  apply(open) {
    this.mat.uniforms.uOpen.value = open;
    this.spill.visible = this.active && open > 0.01;
  }

  update(t) {
    const u = this.mat.uniforms;
    u.uTime.value = t;
    u.uGlow.value = this.glow;
    if (!this.spill.visible) return;
    const k = this.door.open * (1 + this.glow * 1.2);
    this.shaftMat.uniforms.uTime.value = t;
    this.shaftMat.uniforms.uStrength.value = k;
    this.floorMat.opacity = Math.min(1, 0.35 * k);
    this.dustMat.opacity = Math.min(1, 0.6 * k);
    const p = this.dust.geometry.attributes.position.array;
    for (let i = 0; i < p.length; i += 3) {
      p[i + 1] += Math.sin(t * 0.6 + i) * 0.0015;
      p[i + 2] -= this.side * 0.002; // drift inward with the light
      if (Math.abs(p[i + 2]) < 0.4) p[i + 2] = this.side * 4.0;
    }
    this.dust.geometry.attributes.position.needsUpdate = true;
  }
}
