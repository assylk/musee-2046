import * as THREE from 'three';
import { gsap } from 'gsap';
import { MnemoVoice } from './voice.js';
import { subtitleFor } from './rooms.js';

// MNÉMO — the museum's guide. A translucent blue-white hologram (scanlines,
// slow levitation) in the Stabilisation Chamber, and a floating orb in every
// era hall. `Narrator` shows its lines as cinematic subtitles, typed out
// letter by letter, and reads them with the browser's speech synthesis.

const holoVert = /* glsl */ `
  varying vec3 vN;
  varying vec3 vV;
  varying float vY;
  void main() {
    vec4 mv = modelViewMatrix * vec4(position, 1.0);
    vN = normalize(normalMatrix * normal);
    vV = normalize(-mv.xyz);
    vY = (modelMatrix * vec4(position, 1.0)).y;
    gl_Position = projectionMatrix * mv;
  }
`;
const holoFrag = /* glsl */ `
  uniform float uTime;
  uniform float uTalk;
  uniform float uOpacity;
  uniform vec3 uColor;
  varying vec3 vN;
  varying vec3 vV;
  varying float vY;
  void main() {
    float fres = pow(1.0 - abs(dot(normalize(vN), normalize(vV))), 2.0);
    float scan = 0.55 + 0.45 * sin(vY * 140.0 - uTime * 7.0);
    float band = smoothstep(0.0, 0.05, abs(fract(vY * 0.6 - uTime * 0.35) - 0.5));
    float flick = 0.92 + 0.08 * sin(uTime * 47.0) + uTalk * 0.15 * sin(uTime * 23.0);
    vec3 col = uColor * (0.35 + fres * 1.6 + uTalk * 0.3) * scan * flick;
    float a = (0.18 + fres * 0.75) * scan * (0.75 + 0.25 * band) * uOpacity;
    gl_FragColor = vec4(col, a);
  }
`;

export function makeHoloMaterial(color = 0xa8dcff) {
  return new THREE.ShaderMaterial({
    vertexShader: holoVert,
    fragmentShader: holoFrag,
    uniforms: { uTime: { value: 0 }, uTalk: { value: 0 }, uOpacity: { value: 1 }, uColor: { value: new THREE.Color(color) } },
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    toneMapped: false,
  });
}

/** Humanoid hologram on a floor projector. ~1.75 m tall. */
export class MnemoFigure {
  constructor(color = 0xa8dcff) {
    this.mat = makeHoloMaterial(color);
    this.root = new THREE.Group();
    this.root.name = 'MNEMO';
    const body = new THREE.Group();
    this.body = body;
    this.root.add(body);

    // robe / torso silhouette
    const prof = [
      [0.0, 0.0], [0.26, 0.02], [0.24, 0.3], [0.2, 0.6], [0.17, 0.85], [0.19, 1.05],
      [0.23, 1.22], [0.2, 1.3], [0.08, 1.36], [0.05, 1.4],
    ].map(([r, y]) => new THREE.Vector2(r, y));
    body.add(new THREE.Mesh(new THREE.LatheGeometry(prof, 32), this.mat));
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.115, 24, 16), this.mat);
    head.scale.set(0.9, 1.1, 1);
    head.position.y = 1.53;
    body.add(head);
    this.head = head;
    for (const s of [-1, 1]) {
      const arm = new THREE.Mesh(new THREE.CapsuleGeometry(0.045, 0.55, 4, 12), this.mat);
      arm.position.set(s * 0.25, 0.98, 0.02);
      arm.rotation.z = s * 0.18;
      body.add(arm);
    }
    // halo ring
    const halo = new THREE.Mesh(new THREE.TorusGeometry(0.2, 0.006, 6, 48), this.mat);
    halo.rotation.x = Math.PI / 2;
    halo.position.y = 1.78;
    body.add(halo);
    this.halo = halo;
    body.position.y = 0.25; // floating

    // floor projector + light cone
    const discMat = new THREE.MeshBasicMaterial({ color, toneMapped: false });
    const disc = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.38, 0.06, 40), new THREE.MeshStandardMaterial({ color: 0x111116, metalness: 0.8, roughness: 0.3 }));
    disc.position.y = 0.03;
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.3, 0.012, 6, 48), discMat);
    ring.rotation.x = Math.PI / 2;
    ring.position.y = 0.065;
    this.root.add(disc, ring);
    this.collider = disc;
    const cone = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.3, 2.0, 32, 1, true), makeHoloMaterial(color));
    cone.material.uniforms.uOpacity.value = 0.18;
    cone.position.y = 1.0;
    this.root.add(cone);
    this.cone = cone;
    this.talk = 0;
  }

  update(t, dt, lookAt) {
    this.mat.uniforms.uTime.value = t;
    this.cone.material.uniforms.uTime.value = t;
    this.mat.uniforms.uTalk.value = this.talk;
    this.body.position.y = 0.25 + Math.sin(t * 0.9) * 0.05;
    this.halo.rotation.z = t * 0.5;
    this.head.position.y = 1.53 + this.talk * Math.sin(t * 14) * 0.004;
    if (lookAt) {
      // turn (body only, around Y) toward the visitor
      const p = this.root.worldToLocal(lookAt.clone());
      const target = Math.atan2(p.x, p.z);
      this.body.rotation.y += (target - this.body.rotation.y) * (1 - Math.exp(-dt * 2));
    }
  }
}

/** Floating orb of MNÉMO at the entrance of each era hall. */
export class MnemoOrb {
  constructor(color = 0xa8dcff) {
    this.mat = makeHoloMaterial(color);
    this.root = new THREE.Group();
    this.root.name = 'MNEMO_Orb';
    const shell = new THREE.Mesh(new THREE.SphereGeometry(0.2, 32, 20), this.mat);
    this.root.add(shell);
    const core = new THREE.Mesh(new THREE.SphereGeometry(0.07, 16, 12), new THREE.MeshBasicMaterial({ color: 0xffffff, toneMapped: false }));
    this.root.add(core);
    this.rings = [0, 1].map((i) => {
      const r = new THREE.Mesh(new THREE.TorusGeometry(0.28 + i * 0.06, 0.005, 6, 64), this.mat);
      r.rotation.x = Math.PI / 2 + (i ? 0.5 : -0.4);
      this.root.add(r);
      return r;
    });
    this.base = new THREE.Vector3();
    this.talk = 0;
  }

  update(t) {
    this.mat.uniforms.uTime.value = t;
    this.mat.uniforms.uTalk.value = this.talk;
    this.root.position.y = this.base.y + Math.sin(t * 1.2) * 0.08;
    this.rings[0].rotation.z = t * 0.8;
    this.rings[1].rotation.y = t * 0.6;
    const s = 1 + this.talk * 0.12 * Math.abs(Math.sin(t * 9));
    this.root.scale.setScalar(s);
  }
}

// ---------------------------------------------------------------- Narrator
export class Narrator {
  constructor(el) {
    this.el = el;
    this.textEl = el.querySelector('.sub-text');
    this.queue = [];
    this.busy = false;
    this.voiceOn = true;
    this.speaker = null; // object with a .talk property (0..1) animated while speaking
    this._token = 0;
    // custom Inworld voice via /api/tts, browser speech synthesis as fallback
    this.voice = new MnemoVoice();
  }

  /** Speak a line without subtitles (finale). Resolves when done. */
  speak(line) {
    return this.voiceOn ? this.voice.speak(line) : Promise.resolve();
  }

  /** Fetch upcoming lines ahead of time so they play without delay. */
  prefetch(lines) {
    if (this.voiceOn) this.voice.prefetch(lines);
  }

  /**
   * Silence the guide while something else has the sound (an iframe console).
   * What was being said, and anything asked for meanwhile, waits for release().
   */
  hold() {
    if (this.held) return;
    const interrupted = this.current ? [this.current, ...this.queue] : [];
    this.pending = interrupted.length ? { lines: interrupted, speaker: this.speaker } : null;
    this.stop();
    this.held = true;
  }

  /** End hold(): say `lines` first, then whatever was interrupted or asked for while held. */
  release(lines = [], speaker = null) {
    if (!this.held) return lines.length ? this.say(lines, speaker) : Promise.resolve();
    this.held = false;
    const pending = this.pending;
    this.pending = null;
    const all = [...lines, ...(pending?.lines ?? [])].filter((l, i, a) => a.indexOf(l) === i);
    return all.length ? this.say(all, speaker ?? pending?.speaker) : Promise.resolve();
  }

  /** Queue lines; resolves when they've all been shown. Replaces anything pending. */
  say(lines, speaker = null) {
    if (this.held) { // keep it for release(), after the console closes
      const prev = this.pending?.lines ?? [];
      this.pending = { lines: [...prev, ...lines], speaker: speaker ?? this.pending?.speaker };
      return Promise.resolve();
    }
    this.stop();
    const token = ++this._token;
    this.speaker = speaker;
    this.queue = [...lines];
    return this._next(token);
  }

  stop() {
    this._token++;
    this.queue = [];
    this.current = null;
    this.voice.stop();
    gsap.killTweensOf(this.el);
    gsap.to(this.el, { opacity: 0, duration: 0.3 });
    if (this.speaker) this.speaker.talk = 0;
  }

  async _next(token) {
    while (this.queue.length && token === this._token) {
      const line = this.queue.shift();
      this.current = line;
      await this._show(line, token);
      if (token === this._token) this.current = null;
    }
    if (token === this._token) {
      gsap.to(this.el, { opacity: 0, duration: 0.6, delay: 0.2 });
      if (this.speaker) gsap.to(this.speaker, { talk: 0, duration: 0.4 });
    }
  }

  _show(line, token) {
    return new Promise((resolve) => {
      this.textEl.textContent = '';
      gsap.to(this.el, { opacity: 1, duration: 0.3 });
      if (this.speaker) gsap.to(this.speaker, { talk: 1, duration: 0.3 });

      let spoken = !this.voiceOn;
      if (!spoken) {
        this.voice.speak(line).then(() => { spoken = true; });
        // never hold the subtitles hostage to a stalled audio stream
        setTimeout(() => { spoken = true; }, line.length * 110 + 8000);
      }

      const typed = { n: 0 };
      const shown = subtitleFor(line); // French on screen, English in the voice
      const typeDur = Math.min(shown.length * 0.028, 3.2);
      gsap.to(typed, {
        n: shown.length, duration: typeDur, ease: 'none',
        onUpdate: () => { if (token === this._token) this.textEl.textContent = shown.slice(0, Math.round(typed.n)); },
      });
      const minShow = typeDur * 1000 + 1400 + shown.length * 25;
      const start = performance.now();
      const wait = () => {
        if (token !== this._token) return resolve();
        if (spoken && performance.now() - start > minShow) return resolve();
        setTimeout(wait, 120);
      };
      wait();
    });
  }
}
