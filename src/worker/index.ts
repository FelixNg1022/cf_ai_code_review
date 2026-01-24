import { SessionStore } from './durable-object';
import { UserStore } from './user-durable-object';
import { handleReview, handleFollowUp, handleGetSession, handleOptions, handleCreateShare, handleGetSharedReview, handleGetAnalytics, handleDiffReview, handlePRReview, handleGetUserPulls, handlePostPRComment } from './routes';
import { handleGitHubLogin, handleGitHubCallback, handleLogout, handleGetCurrentUser } from './auth-routes';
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

      // Auth routes
      if (path === '/api/auth/github/login' && request.method === 'GET') {
        return handleGitHubLogin(request, env, config, origin);
      }

      if (path === '/api/auth/github/callback' && request.method === 'GET') {
        return handleGitHubCallback(request, env, config, origin);
      }

      if (path === '/api/auth/logout' && request.method === 'POST') {
        return handleLogout(request, env, config, origin);
      }

      if (path === '/api/auth/me' && request.method === 'GET') {
        return handleGetCurrentUser(request, env, config, origin);
      }

      // Route: POST /api/review
      if (path === '/api/review' && request.method === 'POST') {
        return handleReview(request, env, config, origin);
      }

      // Route: POST /api/review/diff
      if (path === '/api/review/diff' && request.method === 'POST') {
        return handleDiffReview(request, env, config, origin);
      }

      // Route: POST /api/review/pr
      if (path === '/api/review/pr' && request.method === 'POST') {
        return handlePRReview(request, env, config, origin);
      }

      // Route: GET /api/github/user/pulls
      if (path === '/api/github/user/pulls' && request.method === 'GET') {
        return handleGetUserPulls(request, env, config, origin);
      }

      // Route: POST /api/github/pr/comment
      if (path === '/api/github/pr/comment' && request.method === 'POST') {
        return handlePostPRComment(request, env, config, origin);
      }

      // Route: GET /api/session/:sessionId/analytics
      if (path.includes('/analytics') && request.method === 'GET') {
        const match = path.match(/\/api\/session\/([^/]+)\/analytics/);
        if (match) {
          const sessionId = match[1];
          return handleGetAnalytics(request, env, sessionId, config, origin);
        }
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

      // Route: POST /api/share
      if (path === '/api/share' && request.method === 'POST') {
        return handleCreateShare(request, env, config, origin);
      }

      // Route: GET /api/shared/:shortId
      if (path.startsWith('/api/shared/') && request.method === 'GET') {
        const shortId = path.split('/api/shared/')[1];
        if (shortId) {
          return handleGetSharedReview(request, env, shortId, config, origin);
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

export { SessionStore, UserStore };
export type { Env };
