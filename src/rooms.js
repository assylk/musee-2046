// Museum content, built from the script in src/scenario.js (see SCENARIO.md).
// Edit the *words* in scenario.js; this file only adds what the 3D scene needs:
// hologram shapes, ambience sounds, fog density, year range for the counter.
//
// ROOMS[0] is the Stabilization Chamber (2046), ROOMS[1..5] the era halls,
// walked backward in time (2046 → 2006). Each is a clone of hall.glb.

import { mnemo, introRoom, eras, GUIDE_NAME } from './scenario.js';

export { GUIDE_NAME };

export const PROLOGUE_SCRIPT = mnemo.prologue;
export const FINALE_LINES = mnemo.finale;
export const CREDITS_NOTE = mnemo.creditsNote;
/** Extra guide cues: Room 0 unlocked, and one discovery left in a hall. */
export const CUES = { room0Unlocked: mnemo.room0Unlocked, oneLeftHint: mnemo.oneLeftHint };
export const EARTH_SCREEN = introRoom.largeScreen;

const hex = (css) => parseInt(css.replace('#', ''), 16);

// Hologram shape for each discovery (HOLOGRAMS in exhibits.js), per era.
const ICONS = [
  ['dome', 'planet', 'bolt', 'tree'], // Fulfillment
  ['brain', 'moon', 'wave', 'signal'], // Renewal
  ['whale', 'tablet', 'bike', 'drone'], // Turning Point
  ['bone', 'mirror', 'leaf', 'band'], // Awakening
  ['petri', 'heart', 'map', 'bottle'], // Spark
];

// Synthesised ambience per hall (audio.js) — follows the "Soundscape" notes.
const SOUNDS = [
  { notes: [55, 82.4, 110], wave: 'sine', cutoff: 600, noise: 0.05, noiseFreq: 400, pulse: 0 }, // chamber
  { notes: [130.8, 196, 261.6, 329.6], wave: 'sine', cutoff: 1800, noise: 0.03, noiseFreq: 2400, pulse: 0 }, // warm drone, high wind
  { notes: [65.4, 98, 130.8], wave: 'triangle', cutoff: 700, noise: 0.04, noiseFreq: 1200, pulse: 1.1 }, // heartbeat pulse
  { notes: [220, 329.6, 440, 659.3], wave: 'sine', cutoff: 3000, noise: 0.06, noiseFreq: 300, pulse: 0 }, // crystalline + ocean
  { notes: [98, 146.8, 196], wave: 'triangle', cutoff: 900, noise: 0.08, noiseFreq: 800, pulse: 0 }, // leaves
  { notes: [110, 164.8, 220, 523.3], wave: 'sawtooth', cutoff: 500, noise: 0.05, noiseFreq: 3000, pulse: 0 }, // workshop hum
];
const FOG_DENSITY = [0.06, 0.045, 0.05, 0.05, 0.05, 0.05];

// "2046 — 2038" → { from: 2046, to: 2038 }
const span = (years) => {
  const [a, b = a] = String(years).split('—').map((s) => parseInt(s, 10));
  return { from: a, to: b };
};

const chamber = {
  kind: 'stabilization',
  id: introRoom.id,
  years: introRoom.years,
  ...span(introRoom.years),
  title: 'Stabilization Chamber',
  light: hex(introRoom.lightColor),
  fog: { color: hex(introRoom.fogColor), density: FOG_DENSITY[0] },
  prevLabel: ['MNÉMO SANCTUARY', '2046', 'Sealed access'],
  nextLabel: ['NEXT PORTAL', eras[0].years, introRoom.portalNextLabel],
  mnemo: mnemo.room0Opening,
  sound: SOUNDS[0],
  discoveries: introRoom.stations.map((s, i) => ({
    ...s,
    borne: i + 1,
    effect: i === 2 ? 'shield' : i === 3 ? 'protocol' : undefined,
  })),
};

const eraRooms = eras.map((era, e) => ({
  kind: 'era',
  id: era.id,
  years: era.years,
  ...span(era.years),
  title: era.name,
  light: hex(era.lightColor),
  fog: { color: hex(era.fogColor), density: FOG_DENSITY[e + 1] },
  prevLabel: ['PREVIOUS PORTAL', e === 0 ? introRoom.years : eras[e - 1].years, era.portalPrevLabel],
  nextLabel: [e === eras.length - 1 ? 'RETURN PORTAL' : 'NEXT PORTAL', eras[e + 1]?.years ?? '12.03.2026', era.portalNextLabel],
  mnemo: [era.orbLine],
  sound: SOUNDS[e + 1],
  discoveries: era.exhibits.map((x, k) => ({ ...x, year: String(x.year), icon: ICONS[e]?.[k] ?? 'spark' })),
}));

export const ROOMS = [chamber, ...eraRooms];
