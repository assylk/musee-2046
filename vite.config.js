import { defineConfig, loadEnv } from 'vite';
import { ttsResponse } from './server/tts.js';

// Serves the TTS proxy at /api/tts during `npm run dev` / `npm run preview`
// (in production the same handler runs as api/tts.js). The Inworld key is
// read from the server environment or .env.local — it never reaches the
// client bundle (only VITE_* variables are exposed to the browser).
function ttsProxy(env) {
  const handler = async (req, res, next) => {
    if (!req.url?.startsWith('/api/tts')) return next();
    try {
      const url = new URL(req.url, 'http://localhost');
      const response = await ttsResponse(url.searchParams.get('line'), env);
      res.statusCode = response.status;
      response.headers.forEach((value, name) => res.setHeader(name, value));
      if (!response.body) return res.end();
      for await (const chunk of response.body) res.write(chunk);
      res.end();
    } catch (err) {
      console.warn('[tts] proxy error:', err?.message ?? err);
      if (!res.headersSent) res.statusCode = 500;
      res.end();
    }
  };
  return {
    name: 'musee-tts-proxy',
    configureServer(server) { server.middlewares.use(handler); },
    configurePreviewServer(server) { server.middlewares.use(handler); },
  };
}

export default defineConfig(({ mode }) => {
  // '' prefix: load every variable from .env files, server-side only
  const env = { ...loadEnv(mode, process.cwd(), ''), ...process.env };
  return { plugins: [ttsProxy(env)] };
});
