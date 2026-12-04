// Synthesised sound: one ambience per hall (cross-faded) and a few effects.
// No audio files — everything is generated with the Web Audio API.
// The AudioContext is created on the first user gesture (prologue input).

export class AudioFX {
  constructor() {
    this.ctx = null;
    this.enabled = true;
    this.current = null;
  }

  init() {
    if (this.ctx) { this.ctx.resume?.(); return; }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    const ctx = new AC();
    this.ctx = ctx;
    this.master = ctx.createGain();
    this.master.gain.value = this.enabled && !this.ducked ? 0.7 : 0;
    this.master.connect(ctx.destination);
    // 2 s of white noise, reused by every noise source
    const buf = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    this.noiseBuf = buf;
  }

  setEnabled(on) {
    this.enabled = on;
    this._applyMaster(0.15);
  }

  /** Fade the museum's ambience and effects out while an embedded site (iframe) has the sound. */
  duck(on) {
    this.ducked = on;
    this._applyMaster(on ? 0.12 : 0.4);
  }

  _applyMaster(tau) {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    this.master.gain.cancelScheduledValues(t);
    this.master.gain.setTargetAtTime(this.enabled && !this.ducked ? 0.7 : 0, t, tau);
  }

  _noise(loop = true) {
    const s = this.ctx.createBufferSource();
    s.buffer = this.noiseBuf;
    s.loop = loop;
    return s;
  }

  /** Cross-fade to a new hall ambience. params: { notes, wave, cutoff, noise, noiseFreq, pulse } */
  ambience(p) {
    if (!this.ctx || !p) return;
    const ctx = this.ctx, t = ctx.currentTime;
    const out = ctx.createGain();
    out.gain.value = 0;
    out.connect(this.master);
    const nodes = [];

    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.value = p.cutoff;
    lp.Q.value = 0.7;
    const amp = ctx.createGain();
    amp.gain.value = 1;
    lp.connect(amp).connect(out);

    for (const f of p.notes) {
      for (const det of [-6, 6]) {
        const o = ctx.createOscillator();
        o.type = p.wave;
        o.frequency.value = f;
        o.detune.value = det;
        const g = ctx.createGain();
        g.gain.value = (p.wave === 'sawtooth' ? 0.035 : 0.07) / p.notes.length;
        o.connect(g).connect(lp);
        o.start();
        nodes.push(o);
      }
    }
    // slow filter breathing
    const lfo = ctx.createOscillator();
    lfo.frequency.value = 0.07;
    const lfoGain = ctx.createGain();
    lfoGain.gain.value = p.cutoff * 0.35;
    lfo.connect(lfoGain).connect(lp.frequency);
    lfo.start();
    nodes.push(lfo);

    // heartbeat-like pulse (hall 2: "pulsation grave régulière")
    if (p.pulse) {
      const pl = ctx.createOscillator();
      pl.frequency.value = p.pulse;
      const pg = ctx.createGain();
      pg.gain.value = 0.45;
      amp.gain.value = 0.55;
      pl.connect(pg).connect(amp.gain);
      pl.start();
      nodes.push(pl);
    }

    // texture: wind / ocean / electric hum
    if (p.noise) {
      const n = this._noise();
      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.value = p.noiseFreq;
      bp.Q.value = 0.8;
      const ng = ctx.createGain();
      ng.gain.value = p.noise;
      const nl = ctx.createOscillator();
      nl.frequency.value = 0.11;
      const nlg = ctx.createGain();
      nlg.gain.value = p.noise * 0.6;
      nl.connect(nlg).connect(ng.gain);
      n.connect(bp).connect(ng).connect(out);
      n.start();
      nl.start();
      nodes.push(n, nl);
    }

    out.gain.setTargetAtTime(1, t, 1.0);
    if (this.current) {
      const old = this.current;
      old.out.gain.cancelScheduledValues(t);
      old.out.gain.setTargetAtTime(0, t, 0.6);
      setTimeout(() => { old.nodes.forEach((o) => { try { o.stop(); } catch { /* already stopped */ } }); old.out.disconnect(); }, 4000);
    }
    this.current = { out, nodes };
  }

  _env(node, peak, attack, decay, t0 = this.ctx.currentTime) {
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(peak, t0 + attack);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + attack + decay);
    node.connect(g).connect(this.master);
    return g;
  }

  /** Short rising blip: terminal / discovery activated. */
  blip() {
    if (!this.ctx) return;
    const ctx = this.ctx, t = ctx.currentTime;
    const o = ctx.createOscillator();
    o.type = 'sine';
    o.frequency.setValueAtTime(660, t);
    o.frequency.exponentialRampToValueAtTime(1320, t + 0.18);
    this._env(o, 0.25, 0.01, 0.4);
    o.start(t); o.stop(t + 0.5);
    const o2 = ctx.createOscillator();
    o2.type = 'triangle';
    o2.frequency.setValueAtTime(990, t + 0.12);
    this._env(o2, 0.12, 0.01, 0.5, t + 0.12);
    o2.start(t + 0.12); o2.stop(t + 0.7);
  }

  /** Deep boom + shimmer: portal unlocked. */
  unlock() {
    if (!this.ctx) return;
    const ctx = this.ctx, t = ctx.currentTime;
    const o = ctx.createOscillator();
    o.type = 'sine';
    o.frequency.setValueAtTime(70, t);
    o.frequency.exponentialRampToValueAtTime(28, t + 1.6);
    this._env(o, 0.9, 0.02, 1.8);
    o.start(t); o.stop(t + 2);
    const n = this._noise(false);
    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.value = 300;
    n.connect(lp);
    this._env(lp, 0.5, 0.01, 1.0);
    n.start(t); n.stop(t + 1.2);
    [1318.5, 1760, 2637].forEach((f, i) => {
      const s = ctx.createOscillator();
      s.type = 'sine';
      s.frequency.value = f;
      this._env(s, 0.06, 0.3, 2.2, t + 0.1 + i * 0.08);
      s.start(t); s.stop(t + 3);
    });
  }

  /** Whoosh for the 0.8 s temporal warp. */
  warp(duration = 0.8) {
    if (!this.ctx) return;
    const ctx = this.ctx, t = ctx.currentTime;
    const n = this._noise(false);
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.Q.value = 2;
    bp.frequency.setValueAtTime(200, t);
    bp.frequency.exponentialRampToValueAtTime(5000, t + duration * 0.5);
    bp.frequency.exponentialRampToValueAtTime(300, t + duration);
    n.connect(bp);
    this._env(bp, 0.7, duration * 0.45, duration * 0.6);
    n.start(t); n.stop(t + duration + 0.3);
    const o = ctx.createOscillator();
    o.type = 'sawtooth';
    o.frequency.setValueAtTime(80, t);
    o.frequency.exponentialRampToValueAtTime(900, t + duration * 0.5);
    o.frequency.exponentialRampToValueAtTime(60, t + duration);
    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.value = 1200;
    o.connect(lp);
    this._env(lp, 0.12, duration * 0.45, duration * 0.6);
    o.start(t); o.stop(t + duration + 0.3);
  }

  /** Electric crackle: bumping into the red shield. */
  crackle() {
    if (!this.ctx) return;
    const ctx = this.ctx, t = ctx.currentTime;
    for (let i = 0; i < 6; i++) {
      const n = this._noise(false);
      const hp = ctx.createBiquadFilter();
      hp.type = 'highpass';
      hp.frequency.value = 2000 + Math.random() * 3000;
      n.connect(hp);
      const t0 = t + i * 0.05 + Math.random() * 0.03;
      this._env(hp, 0.25, 0.003, 0.06, t0);
      n.start(t0); n.stop(t0 + 0.1);
    }
    const o = ctx.createOscillator();
    o.type = 'square';
    o.frequency.value = 55;
    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.value = 400;
    o.connect(lp);
    this._env(lp, 0.15, 0.01, 0.35);
    o.start(t); o.stop(t + 0.4);
  }

  /** Deep rumble for the prologue's time rupture. */
  rumble(duration = 2.5) {
    if (!this.ctx) return;
    const ctx = this.ctx, t = ctx.currentTime;
    const n = this._noise(false);
    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.value = 120;
    n.connect(lp);
    this._env(lp, 1.2, duration * 0.4, duration * 0.6);
    n.start(t); n.stop(t + duration + 0.2);
    const o = ctx.createOscillator();
    o.frequency.setValueAtTime(45, t);
    o.frequency.linearRampToValueAtTime(32, t + duration);
    this._env(o, 0.5, duration * 0.3, duration * 0.7);
    o.start(t); o.stop(t + duration + 0.2);
  }

  /** Tiny key click for the terminal typewriter. */
  tick() {
    if (!this.ctx) return;
    const ctx = this.ctx, t = ctx.currentTime;
    const o = ctx.createOscillator();
    o.type = 'square';
    o.frequency.value = 1800 + Math.random() * 400;
    this._env(o, 0.03, 0.002, 0.03);
    o.start(t); o.stop(t + 0.05);
  }

  /** Muffled heartbeat ("lub-dub"), n beats. */
  heartbeat(n = 1) {
    if (!this.ctx) return;
    const ctx = this.ctx;
    for (let b = 0; b < n; b++) {
      [0, 0.28].forEach((off, k) => {
        const t = ctx.currentTime + b * 0.95 + off;
        const o = ctx.createOscillator();
        o.type = 'sine';
        o.frequency.setValueAtTime(k ? 52 : 60, t);
        o.frequency.exponentialRampToValueAtTime(34, t + 0.18);
        this._env(o, k ? 0.45 : 0.7, 0.012, 0.22, t);
        o.start(t); o.stop(t + 0.3);
      });
    }
  }

  /** Slow breath in and out (filtered noise swell). */
  breath(duration = 2.2) {
    if (!this.ctx) return;
    const ctx = this.ctx, t = ctx.currentTime;
    const n = this._noise(false);
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.Q.value = 0.6;
    bp.frequency.setValueAtTime(500, t);
    bp.frequency.linearRampToValueAtTime(900, t + duration * 0.45);
    bp.frequency.linearRampToValueAtTime(400, t + duration);
    n.connect(bp);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(0.09, t + duration * 0.4);
    g.gain.linearRampToValueAtTime(0.02, t + duration * 0.55);
    g.gain.linearRampToValueAtTime(0.07, t + duration * 0.75);
    g.gain.linearRampToValueAtTime(0.0001, t + duration);
    bp.connect(g).connect(this.master);
    n.start(t); n.stop(t + duration + 0.1);
  }

  /** Warm swelling major chord + shimmer + air: walking into the light of today. */
  dawn(duration = 4.8) {
    if (!this.ctx) return;
    const ctx = this.ctx, t = ctx.currentTime;
    const out = ctx.createGain();
    out.gain.setValueAtTime(0.0001, t);
    out.gain.exponentialRampToValueAtTime(0.55, t + duration * 0.8);
    out.gain.exponentialRampToValueAtTime(0.0001, t + duration + 2.5);
    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(400, t);
    lp.frequency.exponentialRampToValueAtTime(5000, t + duration);
    lp.connect(out).connect(this.master);
    // C major, spread over three octaves
    [130.8, 196, 261.6, 329.6, 392, 523.3].forEach((f, k) => {
      for (const det of [-5, 5]) {
        const o = ctx.createOscillator();
        o.type = k < 2 ? 'triangle' : 'sine';
        o.frequency.value = f;
        o.detune.value = det;
        const g = ctx.createGain();
        g.gain.value = 0.05;
        o.connect(g).connect(lp);
        o.start(t); o.stop(t + duration + 3);
      }
    });
    // shimmer arriving late
    [1046.5, 1568, 2093].forEach((f, k) => {
      const o = ctx.createOscillator();
      o.type = 'sine';
      o.frequency.value = f;
      this._env(o, 0.035, duration * 0.5, 2.5, t + duration * 0.35 + k * 0.15);
      o.start(t); o.stop(t + duration + 3.5);
    });
    // air
    const n = this._noise(false);
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(800, t);
    bp.frequency.exponentialRampToValueAtTime(3500, t + duration);
    n.connect(bp);
    this._env(bp, 0.12, duration * 0.85, 1.5);
    n.start(t); n.stop(t + duration + 2);
  }

  /**
   * Decode the first sample that loads from `urls` (cached). Resolves to an
   * AudioBuffer, or null if none can be used (missing file, not audio…).
   */
  loadSample(urls) {
    const key = urls.join('|');
    this._samples ??= new Map();
    if (!this._samples.has(key)) {
      this._samples.set(key, (async () => {
        for (const url of urls) {
          try {
            const res = await fetch(url);
            if (!res.ok || !/audio|octet-stream/i.test(res.headers.get('content-type') ?? '')) continue;
            const data = await res.arrayBuffer();
            if (!this.ctx) this.init();
            if (!this.ctx) return null;
            return await this.ctx.decodeAudioData(data);
          } catch { /* try the next one */ }
        }
        return null;
      })());
    }
    return this._samples.get(key);
  }

  /** Play a decoded sample through the master bus (so Sound off mutes it). */
  playSample(buffer, gain = 0.9) {
    if (!this.ctx || !buffer) return null;
    const src = this.ctx.createBufferSource();
    src.buffer = buffer;
    const g = this.ctx.createGain();
    g.gain.value = gain;
    src.connect(g).connect(this.master);
    src.start();
    return src;
  }
}
