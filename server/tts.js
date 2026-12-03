// Inworld TTS proxy for MNÉMO's voice — runs on the server only.
//
// The browser asks for `/api/tts?line=<id>`; we look the text up in the
// museum's own script (so the endpoint can't be used to synthesise arbitrary
// text on our account), call Inworld's HTTP streaming endpoint with the API
// key from the environment, and stream the decoded MP3 bytes back as they
// arrive, so playback starts before synthesis is finished.
//
// Environment:
//   INWORLD_API_KEY        required — sent as `Authorization: Basic <key>`
//   INWORLD_VOICE_ID       optional — defaults to the custom MNÉMO voice
//   INWORLD_TTS_LANGUAGE   optional — BCP-47 tag or AUTO (default en-US)

import { ROOMS, FINALE_LINES, CUES } from '../src/rooms.js';
import { lineId } from '../src/ttsLines.js';

const ENDPOINT = 'https://api.inworld.ai/tts/v1/voice:stream';
const DEFAULT_VOICE = 'balmy-goose-2350__morgan_freeman-jrefp';

/** id → text for every line MNÉMO can say. */
export const LINES = new Map();
ROOMS.forEach((room, r) => room.mnemo.forEach((text, k) => LINES.set(lineId('m', r, k), text)));
FINALE_LINES.forEach((text, k) => LINES.set(lineId('f', 0, k), text));
Object.values(CUES).forEach((text, k) => LINES.set(lineId('c', 0, k), text));

const json = (status, body) => new Response(JSON.stringify(body), {
  status,
  headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' },
});

/**
 * @param {string|null} id  line id from the query string
 * @param {Record<string,string|undefined>} env  server environment
 * @returns {Promise<Response>} audio/mpeg stream, or a JSON error
 */
export async function ttsResponse(id, env) {
  const key = env.INWORLD_API_KEY;
  if (!key) return json(503, { error: 'tts_not_configured' });
  const text = id && LINES.get(id);
  if (!text) return json(404, { error: 'unknown_line' });

  let upstream;
  try {
    upstream = await fetch(ENDPOINT, {
      method: 'POST',
      headers: { Authorization: `Basic ${key}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        text,
        voice_id: env.INWORLD_VOICE_ID || DEFAULT_VOICE,
        model_id: 'inworld-tts-2',
        audio_config: { audio_encoding: 'MP3', speaking_rate: 1 },
        delivery_mode: 'BALANCED',
        language: env.INWORLD_TTS_LANGUAGE || 'en-US',
      }),
    });
  } catch {
    return json(502, { error: 'tts_unreachable' });
  }
  if (!upstream.ok || !upstream.body) {
    // Never echo upstream bodies verbatim (could contain request details).
    console.warn(`[tts] Inworld responded ${upstream.status} for line ${id}`);
    return json(502, { error: 'tts_upstream', status: upstream.status });
  }

  // NDJSON → raw MP3 bytes
  const reader = upstream.body.getReader();
  const decoder = new TextDecoder();
  let buffered = '';
  const stream = new ReadableStream({
    async pull(controller) {
      for (;;) {
        const nl = buffered.indexOf('\n');
        if (nl >= 0) {
          const line = buffered.slice(0, nl).trim();
          buffered = buffered.slice(nl + 1);
          if (!line) continue;
          let msg;
          try { msg = JSON.parse(line); } catch { continue; }
          const b64 = msg?.result?.audioContent;
          if (b64) { controller.enqueue(Buffer.from(b64, 'base64')); return; }
          if (msg?.error) { controller.error(new Error('tts stream error')); return; }
          continue;
        }
        const { value, done } = await reader.read();
        if (done) {
          const rest = buffered.trim();
          buffered = '';
          if (rest) {
            try {
              const b64 = JSON.parse(rest)?.result?.audioContent;
              if (b64) controller.enqueue(Buffer.from(b64, 'base64'));
            } catch { /* ignore trailing garbage */ }
          }
          controller.close();
          return;
        }
        buffered += decoder.decode(value, { stream: true });
      }
    },
    cancel() { reader.cancel().catch(() => {}); },
  });

  return new Response(stream, {
    status: 200,
    headers: {
      'Content-Type': 'audio/mpeg',
      // Lines are fixed text: let the browser and the CDN keep them, so each
      // one is synthesised once rather than on every visit.
      'Cache-Control': 'public, max-age=86400, s-maxage=2592000',
    },
  });
}
