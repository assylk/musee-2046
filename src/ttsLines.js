// Shared between the browser and the TTS proxy (server/tts.js): stable ids
// for MNÉMO's lines, so the client requests `/api/tts?line=m1-0` instead of
// sending text. Bump TTS_VERSION when the voice or the script changes, so
// browsers and the CDN don't keep the old audio.

export const TTS_VERSION = 5;

/** kind: 'm' (room line, r = room index), 'f' (finale) or 'c' (cue) */
export const lineId = (kind, r, k) => `${kind}${r}-${k}`;
