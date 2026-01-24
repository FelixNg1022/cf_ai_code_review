import type { Env, AppConfig, User, AuthState } from './types';
import {
  generateState,
  storeAuthState,
  getAndDeleteAuthState,
  getGitHubAuthUrl,
  exchangeCodeForToken,
  fetchGitHubUser,
  createOrUpdateUser,
  linkSessionToUser,
  createAuthToken,
  createAuthCookie,
  createLogoutCookie,
  getCurrentUserFromRequest,
} from './auth';
import { AuthenticationError } from './errors';
import { addCorsHeaders } from './cors';

// GET /api/auth/github/login - Initiate GitHub OAuth flow
export async function handleGitHubLogin(
  request: Request,
  env: Env,
  config: AppConfig,
  origin: string | null
): Promise<Response> {
  const url = new URL(request.url);
  const redirectUrl = url.searchParams.get('redirect') || '/';
  const sessionId = url.searchParams.get('sessionId') || undefined;
  
  // Get frontend origin from request origin header (frontend makes the request)
  // Fallback to allowed origins if origin header is not available
  const frontendOrigin = origin || config.allowedOrigins.find(o => o !== '*') || 'http://localhost:5173';

  // Generate state for CSRF protection
  const state = generateState();

  // Store state with redirect info and frontend origin
  await storeAuthState(env, state, redirectUrl, frontendOrigin, sessionId);

  // Build callback URL
  const callbackUrl = new URL('/api/auth/github/callback', url.origin).toString();

  // Redirect to GitHub OAuth
  const authUrl = getGitHubAuthUrl(env.GITHUB_CLIENT_ID, state, callbackUrl);

  return Response.redirect(authUrl, 302);
}

// GET /api/auth/github/callback - Handle GitHub OAuth callback
export async function handleGitHubCallback(
  request: Request,
  env: Env,
  config: AppConfig,
  origin: string | null
): Promise<Response> {
  const url = new URL(request.url);
  const code = url.searchParams.get('code');
  const state = url.searchParams.get('state');
  const error = url.searchParams.get('error');

  // Default frontend origin fallback
  const defaultFrontendOrigin = origin || 'http://localhost:5173';

  // Handle OAuth errors from GitHub (try to get frontend origin from state if available)
  if (error) {
    let frontendOrigin = defaultFrontendOrigin;
    if (state) {
      const tempState = await env.AUTH_STATE.get(state);
      if (tempState) {
        const authState = JSON.parse(tempState) as AuthState;
        frontendOrigin = authState.frontendOrigin || defaultFrontendOrigin;
        await env.AUTH_STATE.delete(state); // Clean up
      }
    }
    const errorDescription = url.searchParams.get('error_description') || 'Unknown error';
    return redirectWithError(frontendOrigin, `GitHub OAuth error: ${errorDescription}`);
  }

  if (!code || !state) {
    return redirectWithError(defaultFrontendOrigin, 'Missing code or state parameter');
  }

  // Verify and retrieve state (this deletes it)
  const authState = await getAndDeleteAuthState(env, state);
  if (!authState) {
    return redirectWithError(defaultFrontendOrigin, 'Invalid or expired state. Please try again.');
  }

  // Use stored frontend origin
  const frontendOrigin = authState.frontendOrigin || defaultFrontendOrigin;

  try {
    // Build callback URL for token exchange
    const callbackUrl = new URL('/api/auth/github/callback', url.origin).toString();

    // Exchange code for token
    const tokenResponse = await exchangeCodeForToken(
      code,
      env.GITHUB_CLIENT_ID,
      env.GITHUB_CLIENT_SECRET,
      callbackUrl
    );

    // Fetch GitHub user profile
    const githubUser = await fetchGitHubUser(tokenResponse.access_token);

    // Create or update user
    const user = await createOrUpdateUser(env, githubUser, {
      githubAccessToken: tokenResponse.access_token,
      scope: tokenResponse.scope,
      createdAt: new Date().toISOString(),
    });

    // Link session if provided
    if (authState.sessionId) {
      await linkSessionToUser(env, user.id, authState.sessionId);
    }

    // Create auth token
    const authToken = await createAuthToken(user.id, env.AUTH_SECRET);

    // Determine if secure cookies should be used
    const isSecure = url.protocol === 'https:';

    // Build redirect URL using stored frontend origin (not backend origin)
    const redirectUrl = new URL(authState.redirectUrl || '/', authState.frontendOrigin);
    redirectUrl.searchParams.set('auth', 'success');

    // Create response with cookie
    const response = new Response(null, {
      status: 302,
      headers: {
        'Location': redirectUrl.toString(),
        'Set-Cookie': createAuthCookie(authToken, isSecure),
      },
    });

    return response;
  } catch (err) {
    console.error('OAuth callback error:', err);
    const message = err instanceof Error ? err.message : 'Authentication failed';
    // Use the frontend origin we determined earlier (or fallback)
    return redirectWithError(frontendOrigin, message);
  }
}

// POST /api/auth/logout - Log out user
export async function handleLogout(
  request: Request,
  env: Env,
  config: AppConfig,
  origin: string | null
): Promise<Response> {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    'Set-Cookie': createLogoutCookie(),
  };

  const response = new Response(JSON.stringify({ success: true }), { headers });
  return addCorsHeaders(response, config, origin);
}

// GET /api/auth/me - Get current user
export async function handleGetCurrentUser(
  request: Request,
  env: Env,
  config: AppConfig,
  origin: string | null
): Promise<Response> {
  const user = await getCurrentUserFromRequest(request, env);

  // Return null if not authenticated (not an error - allows anonymous usage)
  const responseData: { user: User | null; isAuthenticated: boolean } = {
    user,
    isAuthenticated: !!user,
  };

  const response = new Response(JSON.stringify(responseData), {
    headers: { 'Content-Type': 'application/json' },
  });

  return addCorsHeaders(response, config, origin);
}

// Helper to redirect with error message
function redirectWithError(origin: string, message: string): Response {
  const redirectUrl = new URL('/', origin);
  redirectUrl.searchParams.set('auth', 'error');
  redirectUrl.searchParams.set('error_message', message);

  return new Response(null, {
    status: 302,
    headers: {
      'Location': redirectUrl.toString(),
    },
  });
}
