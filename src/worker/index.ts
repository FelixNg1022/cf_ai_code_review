import { SessionStore } from './durable-object';
import { handleReview, handleFollowUp, handleGetSession, handleOptions } from './routes';
import { handleError } from './errors';
import { handleCorsPreflight } from './cors';
import { getConfig } from './config';
import type { Env } from './types';

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const config = getConfig(env);
    const origin = request.headers.get('Origin');

    // Handle CORS preflight
    if (request.method === 'OPTIONS') {
      return handleCorsPreflight(config, origin);
    }

    try {
      const url = new URL(request.url);
      const path = url.pathname;

      // Route: POST /api/review
      if (path === '/api/review' && request.method === 'POST') {
        return handleReview(request, env, config, origin);
      }

      // Route: GET /api/session/:sessionId
      if (path.startsWith('/api/session/') && request.method === 'GET') {
        const sessionId = path.split('/api/session/')[1];
        if (sessionId) {
          return handleGetSession(request, env, sessionId, config, origin);
        }
      }

      // Route: POST /api/session/:sessionId/followup
      if (path.includes('/followup') && request.method === 'POST') {
        const match = path.match(/\/api\/session\/([^/]+)\/followup/);
        if (match) {
          const sessionId = match[1];
          return handleFollowUp(request, env, sessionId, config, origin);
        }
      }

      return new Response(JSON.stringify({ error: 'Not found', code: 'NOT_FOUND' }), {
        status: 404,
        headers: { 'Content-Type': 'application/json' },
      });
    } catch (error) {
      return handleError(error);
    }
  },
};

export { SessionStore };
export type { Env };
