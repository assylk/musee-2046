// Museum content, built from the script in src/scenario.js (see SCENARIO.md).
// Edit the *words* in scenario.js; this file only adds what the 3D scene needs:
// hologram shapes, ambience sounds, fog density, year range for the counter.
//
// ROOMS[0] is the Stabilization Chamber (2046), ROOMS[1..5] the era halls,
// walked backward in time (2046 → 2006). Each is a clone of hall.glb.

import { astro, introRoom, eras, GUIDE_NAME, CASSE_SITE, subtitlesFr } from './scenario.js';

export { GUIDE_NAME, CASSE_SITE };

/** The question the prologue terminal types out by itself. */
export const INITIAL_PROMPT = astro.initialPrompt;
export const PROLOGUE_SCRIPT = astro.prologue;
export const FINALE_LINES = astro.finale;
export const CREDITS_NOTE = astro.creditsNote;
/** Extra guide cues: Room 0 unlocked, and one discovery left in a hall. */
export const CUES = { room0Unlocked: astro.room0Unlocked, oneLeftHint: astro.oneLeftHint, firewallCleared: astro.firewallCleared, blurLifting: astro.blurLifting, frugalSynced: astro.frugalSynced, breachWarning: astro.breachWarning, breachNeutralized: astro.breachNeutralized };
export const EARTH_SCREEN = introRoom.largeScreen;

// Astro speaks English; his subtitles are French (subtitlesFr in scenario.js).
const SUBTITLES = new Map();
const pair = (en, fr) => { if (en && fr) SUBTITLES.set(en, fr); };
astro.room0Opening.forEach((en, k) => pair(en, subtitlesFr.room0Opening[k]));
astro.finale.forEach((en, k) => pair(en, subtitlesFr.finale[k]));
eras.forEach((era, k) => pair(era.orbLine, subtitlesFr.orbLines[k]));
['room0Unlocked', 'oneLeftHint', 'firewallCleared', 'blurLifting', 'frugalSynced', 'breachWarning', 'breachNeutralized'].forEach((key) => pair(astro[key], subtitlesFr[key]));
/** On-screen (French) text for a spoken (English) line. */
export const subtitleFor = (line) => SUBTITLES.get(line) ?? line;

const hex = (css) => parseInt(css.replace('#', ''), 16);

// Hologram shape for each discovery (HOLOGRAMS in exhibits.js), per era.
const ICONS = [
  ['dome', 'planet', 'sun', 'solar'], // Fulfillment: sanctuary, Mars habitat, fusion grid, Green Wall + solar
  ['brain', 'moon', 'wave', 'wind'], // Renewal: neural mobility, Artemis outpost, translation, renewables
  ['whale', 'tablet', 'rocket', 'mirror'], // Turning Point: High Seas treaty, frugal offline AI, booster catch, Webb
  ['satellite', 'dna', 'go', 'globe'], // Awakening: Challenge One, mRNA, AlphaGo, Paris Agreement
  ['atom', 'map', 'network', 'phone'], // Spark: CRISPR + Higgs, civic tech, decentralised networks, smartphone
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

// The world outside the smart-glass walls, per hall: the era's `outsidePanorama`
// photo from scenario.js, with this animated sky (outside.js) shown until it
// loads, or if it can't be loaded.
const OUTSIDE = [
  { top: '#03050b', horizon: '#173152', ground: '#04060c', glow: '#38bdf8', stars: 1, city: 0.7, clouds: 0.4 }, // 2046 at night, orbital city
  { top: '#3a2a12', horizon: '#fbbf24', ground: '#16120a', glow: '#fde68a', city: 1, hills: 0.4, clouds: 1 }, // golden green city
  { top: '#2b1006', horizon: '#f97316', ground: '#170a04', glow: '#fdba74', stars: 0.15, city: 0.6, hills: 0.7, clouds: 1 }, // reconstruction sunset
  { top: '#021b24', horizon: '#0891b2', ground: '#021219', glow: '#67e8f9', stars: 0.3, sea: 1, clouds: 0.7 }, // open ocean, your decade
  { top: '#0d1a0a', horizon: '#8fa31e', ground: '#0a1106', glow: '#eab308', hills: 1, city: 0.15, clouds: 0.9 }, // forest hills
  { top: '#02040c', horizon: '#1e3a8a', ground: '#03060f', glow: '#3b82f6', stars: 1, city: 0.35, hills: 0.3, clouds: 0.3 }, // workshop night, the spark
];

// Poly Haven's tonemapped JPGs of these two scenes are ~55 MB, 16K-wide files
// (too heavy to download and over many GPUs' texture limit); their 2K HDRs
// (~7 MB) show the same place. The other three JPGs are ~5 MB and used as-is.
const PH = 'https://dl.polyhaven.org/file/ph-assets/HDRIs/hdr/2k/';
const LIGHTER = {
  'meadow.jpg': `${PH}meadow_2k.hdr`,
  'rogland_clear_night.jpg': `${PH}rogland_clear_night_2k.hdr`,
};
const panorama = (url) => (url ? LIGHTER[url.split('/').pop()] ?? url : undefined);

/** What the final door opens onto: the real world — the Nuit de l'Info room at 02:47 (hackathonRoom.js). */
export const RETURN_WORLD = 'nuit-de-l-info-room';

/** Sound of walking into the light: your riser first, then the entrance riser already in the repo. */
export const RETURN_SOUND = ['/audio/final-door-riser.mp3', '/audio/cinematic-synth-riser.mp3'];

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
  title: 'Chambre de Stabilisation',
  light: hex(introRoom.lightColor),
  fog: { color: hex(introRoom.fogColor), density: FOG_DENSITY[0] },
  prevLabel: ['SANCTUAIRE ASTRO', '2046', 'Accès scellé'],
  nextLabel: ['PORTAIL SUIVANT', eras[0].years, introRoom.portalNextLabel],
  mnemo: astro.room0Opening,
  sound: SOUNDS[0],
  transparentWalls: introRoom.transparentWalls ?? false,
  outside: { ...OUTSIDE[0], panorama: panorama(introRoom.outsidePanorama) },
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
  prevLabel: ['PORTAIL PRÉCÉDENT', e === 0 ? introRoom.years : eras[e - 1].years, era.portalPrevLabel],
  nextLabel: [e === eras.length - 1 ? 'PORTAIL DE RETOUR' : 'PORTAIL SUIVANT', eras[e + 1]?.years ?? '12.03.2026', era.portalNextLabel],
  mnemo: [era.orbLine],
  sound: SOUNDS[e + 1],
  transparentWalls: era.transparentWalls ?? true,
  outside: { ...OUTSIDE[e + 1], panorama: panorama(era.outsidePanorama) },
  landmark: era.exteriorLandmark,
  discoveries: era.exhibits.map((x, k) => ({ ...x, year: String(x.year), icon: ICONS[e]?.[k] ?? 'spark' })),
}));

export const ROOMS = [chamber, ...eraRooms];
