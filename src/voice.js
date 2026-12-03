import { ROOMS, FINALE_LINES, CUES } from './rooms.js';
import { lineId, TTS_VERSION } from './ttsLines.js';

// MNÉMO's voice: the custom Inworld voice, streamed through our own
// /api/tts proxy (the API key stays on the server). If the proxy isn't
// available (no key configured, offline, error), every line falls back to
// the browser's speech synthesis.

const ids = new Map(); // text → line id
ROOMS.forEach((room, r) => room.mnemo.forEach((text, k) => ids.set(text, lineId('m', r, k))));
FINALE_LINES.forEach((text, k) => ids.set(text, lineId('f', 0, k)));
Object.values(CUES).forEach((text, k) => ids.set(text, lineId('c', 0, k)));

const urlFor = (id) => `/api/tts?line=${encodeURIComponent(id)}&v=${TTS_VERSION}`;

export class MnemoVoice {
  constructor() {
    this.el = new Audio();
    this.el.preload = 'auto';
    this.available = null; // null unknown · true works · false use fallback
    this.prefetched = new Set();
    this.fallbackVoice = null;
    if ('speechSynthesis' in window) {
      const pick = () => {
        const voices = speechSynthesis.getVoices();
        this.fallbackVoice = voices.find((v) => /^en(-|_)US/i.test(v.lang)) ?? voices.find((v) => /^en/i.test(v.lang)) ?? null;
      };
      pick();
      speechSynthesis.addEventListener?.('voiceschanged', pick);
    }
    this._cancel = null;
  }

  /** Warm the HTTP cache for lines that will be said soon. */
  prefetch(texts) {
    if (this.available === false) return;
    for (const text of texts) {
      const id = ids.get(text);
      if (!id || this.prefetched.has(id)) continue;
      this.prefetched.add(id);
      fetch(urlFor(id))
        .then(async (res) => {
          if (res.status === 503) { this.available = false; return; }
          if (!res.ok) { this.prefetched.delete(id); return; }
          await res.arrayBuffer(); // read fully so it lands in the cache
          this.available = true;
        })
        .catch(() => this.prefetched.delete(id));
    }
  }

  /** Speak one line. Resolves when it has finished (or was stopped). */
  speak(text) {
    this.stop();
    const id = ids.get(text);
    if (!id || this.available === false) return this._fallback(text);
    return new Promise((resolve) => {
      const el = this.el;
      let settled = false;
      const done = () => {
        if (settled) return;
        settled = true;
        el.removeEventListener('ended', done);
        el.removeEventListener('error', fail);
        this._cancel = null;
        resolve();
      };
      const fail = async () => {
        if (settled) return;
        settled = true;
        el.removeEventListener('ended', done);
        el.removeEventListener('error', fail);
        // find out whether the proxy is configured at all
        try {
          const res = await fetch(urlFor(id), { method: 'GET' });
          if (res.status === 503) this.available = false;
          res.body?.cancel?.();
        } catch { /* offline */ }
        this._cancel = null;
        this._fallback(text).then(resolve);
      };
      this._cancel = done;
      el.addEventListener('ended', done);
      el.addEventListener('error', fail);
      el.src = urlFor(id);
      el.play().then(() => { this.available = true; }).catch((err) => {
        // autoplay refusal: no point retrying with speech synthesis either
        if (err?.name === 'NotAllowedError') done(); else fail();
      });
    });
  }

  stop() {
    this._cancel?.();
    if (!this.el.paused) this.el.pause();
    if ('speechSynthesis' in window) speechSynthesis.cancel();
  }

  _fallback(text) {
    if (!('speechSynthesis' in window)) return Promise.resolve();
    return new Promise((resolve) => {
      const u = new SpeechSynthesisUtterance(text);
      u.lang = 'en-US';
      if (this.fallbackVoice) u.voice = this.fallbackVoice;
      u.pitch = 0.8;
      u.onend = u.onerror = () => resolve();
      this._cancel = () => resolve();
      speechSynthesis.speak(u);
      // some browsers never fire onend without installed voices
      setTimeout(resolve, text.length * 90 + 4000);
    });
  }
}
