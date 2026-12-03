// Vercel serverless function: GET /api/tts?line=<id>
// Set INWORLD_API_KEY in the Vercel project's environment variables.
import { ttsResponse } from '../server/tts.js';

export async function GET(request) {
  const id = new URL(request.url).searchParams.get('line');
  return ttsResponse(id, process.env);
}
