// Entrance sound, sampled rather than synthesised. Two Mixkit sound effects
// (Mixkit Sound Effects Free License — free for commercial use, no attribution
// required; do not redistribute the files on their own):
//
//   riser → public/audio/cinematic-synth-riser.mp3   flight start (9 s)
//   gate  → public/audio/tunnel-reverb-woosh.mp3     camera crosses the arch (6 s)
//
// Both files are peak-normalised before playback, so the balance against the
// drone does not depend on how hot each MP3 happens to be mastered. Playback
// runs through the shared AudioFX master gain, so the museum's mute control
// silences the entrance too, and dispose() cuts anything still ringing when the
// intro releases its canvas.

const SAMPLES = {
  riser: { url: '/audio/cinematic-synth-riser.mp3', peak: 0.4 },
  gate: { url: '/audio/tunnel-reverb-woosh.mp3', peak: 0.55 },
};

export function createEntranceSound(audio) {
  const raw = new Map(); // name → Promise<ArrayBuffer | null>
  const buffers = new Map(); // name → AudioBuffer
  const decoding = new Map();
  const playing = new Set();
  let ctx = null;

  // Start the network work immediately; decoding waits for an AudioContext.
  for (const [name, { url }] of Object.entries(SAMPLES)) {
    raw.set(name, fetch(url)
      .then((response) => {
        if (!response.ok) throw new Error(`HTTP ${response.status}`);
        return response.arrayBuffer();
      })
      .catch((error) => {
        console.warn(`[musee] Entrance sound ${url} unavailable — ${error.message}`);
        return null;
      }));
  }

  function context() {
    const current = audio?.ctx;
    if (!current || !audio.master) return null;
    ctx = current;
    return ctx;
  }

  function decode(name) {
    if (buffers.has(name)) return Promise.resolve(buffers.get(name));
    if (decoding.has(name)) return decoding.get(name);
    const task = raw.get(name)
      .then(async (data) => {
        if (!data || !context()) return null;
        // slice(0) keeps the original intact: decodeAudioData detaches its input,
        // and a second AudioContext may need to decode the same bytes again.
        const buffer = await ctx.decodeAudioData(data.slice(0));
        buffers.set(name, buffer);
        return buffer;
      })
      .catch((error) => {
        console.warn(`[musee] Entrance sound ${name} could not be decoded — ${error.message}`);
        return null;
      });
    decoding.set(name, task);
    return task;
  }

  /** Decode both samples ahead of the flight (call once the AudioContext exists). */
  function preload() {
    if (!context()) return;
    Object.keys(SAMPLES).forEach((name) => decode(name));
  }

  function peakOf(buffer) {
    let peak = 0;
    for (let channel = 0; channel < buffer.numberOfChannels; channel += 1) {
      const data = buffer.getChannelData(channel);
      for (let i = 0; i < data.length; i += 32) {
        const value = Math.abs(data[i]);
        if (value > peak) peak = value;
      }
    }
    return peak || 1;
  }

  async function play(name) {
    if (!context()) return null;
    const buffer = await decode(name);
    if (!buffer || !context()) return null;
    const now = ctx.currentTime;
    const end = now + buffer.duration;
    const gain = ctx.createGain();
    const level = Math.min(1.6, SAMPLES[name].peak / peakOf(buffer));

    // tiny fades: MP3s start hot and the tail must not click on release
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(level, now + 0.02);
    gain.gain.setValueAtTime(level, Math.max(now + 0.02, end - 0.09));
    gain.gain.linearRampToValueAtTime(0.0001, end);

    const source = ctx.createBufferSource();
    source.buffer = buffer;
    source.connect(gain).connect(audio.master);
    source.start(now);
    source.stop(end + 0.02);
    playing.add(source);
    source.onended = () => playing.delete(source);
    return source;
  }

  return {
    /** The flight begins. */
    start: () => play('riser'),
    /** The camera has crossed the threshold arch. */
    gate: () => play('gate'),
    preload,
    dispose() {
      playing.forEach((source) => {
        try { source.stop(); } catch { /* already stopped */ }
      });
      playing.clear();
    },
  };
}
