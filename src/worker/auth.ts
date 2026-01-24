import type { Env, User, UserTokens, AuthState, GitHubTokenResponse, GitHubUserResponse } from './types';
import { AuthenticationError } from './errors';

const GITHUB_AUTHORIZE_URL = 'https://github.com/login/oauth/authorize';
const GITHUB_TOKEN_URL = 'https://github.com/login/oauth/access_token';
const GITHUB_USER_URL = 'https://api.github.com/user';

// OAuth scopes for GitHub
const GITHUB_SCOPES = 'read:user user:email repo';

// Cookie settings
const AUTH_COOKIE_NAME = 'auth_token';
const COOKIE_MAX_AGE = 60 * 60 * 24 * 30; // 30 days

// Generate a random state string for CSRF protection
export function generateState(): string {
  const array = new Uint8Array(32);
  crypto.getRandomValues(array);
  return Array.from(array, (byte) => byte.toString(16).padStart(2, '0')).join('');
}

// Store OAuth state in KV
export async function storeAuthState(
  env: Env,
  state: string,
  redirectUrl: string,
  frontendOrigin: string,
  sessionId?: string
): Promise<void> {
  const authState: AuthState = {
    state,
    redirectUrl,
    frontendOrigin,
    sessionId,
    createdAt: new Date().toISOString(),
  };

  // Store with 10 minute TTL
  await env.AUTH_STATE.put(state, JSON.stringify(authState), {
    expirationTtl: 600,
  });
}

// Retrieve and delete OAuth state from KV
export async function getAndDeleteAuthState(
  env: Env,
  state: string
): Promise<AuthState | null> {
  const stored = await env.AUTH_STATE.get(state);
  if (!stored) return null;

  // Delete after retrieval (one-time use)
  await env.AUTH_STATE.delete(state);

  return JSON.parse(stored) as AuthState;
}

// Generate GitHub OAuth authorization URL
export function getGitHubAuthUrl(clientId: string, state: string, redirectUri: string): string {
  const params = new URLSearchParams({
    client_id: clientId,
    redirect_uri: redirectUri,
    scope: GITHUB_SCOPES,
    state,
  });

  return `${GITHUB_AUTHORIZE_URL}?${params.toString()}`;
}

// Exchange authorization code for access token
export async function exchangeCodeForToken(
  code: string,
  clientId: string,
  clientSecret: string,
  redirectUri: string
): Promise<GitHubTokenResponse> {
  const response = await fetch(GITHUB_TOKEN_URL, {
    method: 'POST',
    headers: {
      'Accept': 'application/json',
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      client_id: clientId,
      client_secret: clientSecret,
      code,
      redirect_uri: redirectUri,
    }),
  });

  if (!response.ok) {
    throw new AuthenticationError('Failed to exchange code for token');
  }

  const data = await response.json() as GitHubTokenResponse & { error?: string };

  if (data.error) {
    throw new AuthenticationError(`GitHub OAuth error: ${data.error}`);
  }

  return data;
}

// Fetch GitHub user profile
export async function fetchGitHubUser(accessToken: string): Promise<GitHubUserResponse> {
  const response = await fetch(GITHUB_USER_URL, {
    headers: {
      'Authorization': `Bearer ${accessToken}`,
      'Accept': 'application/vnd.github.v3+json',
      'User-Agent': 'AI-Code-Review-Assistant',
    },
  });

  if (!response.ok) {
    throw new AuthenticationError('Failed to fetch GitHub user profile');
  }

  return response.json() as Promise<GitHubUserResponse>;
}

// Create or update user in UserStore
export async function createOrUpdateUser(
  env: Env,
  githubUser: GitHubUserResponse,
  tokens: UserTokens
): Promise<User> {
  const userId = `github:${githubUser.id}`;
  const userStoreId = env.USER_STORE.idFromName(userId);
  const userStore = env.USER_STORE.get(userStoreId);

  const user: User = {
    id: userId,
    githubId: githubUser.id,
    githubLogin: githubUser.login,
    displayName: githubUser.name || githubUser.login,
    avatarUrl: githubUser.avatar_url,
    email: githubUser.email,
    createdAt: new Date().toISOString(),
    lastLoginAt: new Date().toISOString(),
    linkedSessionIds: [],
  };

  const response = await userStore.fetch(new Request('https://user/create', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ user, tokens }),
  }));

  const result = await response.json() as { user: User };
  return result.user;
}

// Get user from UserStore
export async function getUser(env: Env, userId: string): Promise<User | null> {
  const userStoreId = env.USER_STORE.idFromName(userId);
  const userStore = env.USER_STORE.get(userStoreId);

  const response = await userStore.fetch(new Request('https://user/user', {
    method: 'GET',
  }));

  if (!response.ok) {
    return null;
  }

  const result = await response.json() as { user: User };
  return result.user;
}

// Get user's GitHub token from UserStore
export async function getUserGitHubToken(env: Env, userId: string): Promise<string | null> {
  const userStoreId = env.USER_STORE.idFromName(userId);
  const userStore = env.USER_STORE.get(userStoreId);

  const response = await userStore.fetch(new Request('https://user/token', {
    method: 'GET',
  }));

  if (!response.ok) {
    return null;
  }

  const result = await response.json() as { token: string };
  return result.token;
}

// Link session to user
export async function linkSessionToUser(
  env: Env,
  userId: string,
  sessionId: string
): Promise<void> {
  // Update UserStore
  const userStoreId = env.USER_STORE.idFromName(userId);
  const userStore = env.USER_STORE.get(userStoreId);

  await userStore.fetch(new Request('https://user/link-session', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ sessionId }),
  }));

  // Update SessionStore
  const sessionStoreId = env.SESSION_STORE.idFromName(sessionId);
  const sessionStore = env.SESSION_STORE.get(sessionStoreId);

  await sessionStore.fetch(new Request('https://session/link-user', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ userId }),
  }));
}

// Create signed JWT for auth cookie
export async function createAuthToken(
  userId: string,
  secret: string
): Promise<string> {
  const header = { alg: 'HS256', typ: 'JWT' };
  const payload = {
    sub: userId,
    iat: Math.floor(Date.now() / 1000),
    exp: Math.floor(Date.now() / 1000) + COOKIE_MAX_AGE,
  };

  const encoder = new TextEncoder();
  const headerB64 = btoa(JSON.stringify(header)).replace(/=/g, '');
  const payloadB64 = btoa(JSON.stringify(payload)).replace(/=/g, '');

  const key = await crypto.subtle.importKey(
    'raw',
    encoder.encode(secret),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign']
  );

  const signature = await crypto.subtle.sign(
    'HMAC',
    key,
    encoder.encode(`${headerB64}.${payloadB64}`)
  );

  const signatureB64 = btoa(String.fromCharCode(...new Uint8Array(signature))).replace(/=/g, '');

  return `${headerB64}.${payloadB64}.${signatureB64}`;
}

// Verify and decode JWT token
export async function verifyAuthToken(
  token: string,
  secret: string
): Promise<{ sub: string } | null> {
  try {
    const parts = token.split('.');
    if (parts.length !== 3) return null;

    const [headerB64, payloadB64, signatureB64] = parts;

    const encoder = new TextEncoder();
    const key = await crypto.subtle.importKey(
      'raw',
      encoder.encode(secret),
      { name: 'HMAC', hash: 'SHA-256' },
      false,
      ['verify']
    );

    // Decode signature
    const signature = Uint8Array.from(atob(signatureB64), (c) => c.charCodeAt(0));

    const isValid = await crypto.subtle.verify(
      'HMAC',
      key,
      signature,
      encoder.encode(`${headerB64}.${payloadB64}`)
    );

    if (!isValid) return null;

    const payload = JSON.parse(atob(payloadB64)) as { sub: string; exp: number };

    // Check expiration
    if (payload.exp < Math.floor(Date.now() / 1000)) {
      return null;
    }

    return { sub: payload.sub };
  } catch {
    return null;
  }
}

// Create Set-Cookie header for auth
export function createAuthCookie(token: string, secure: boolean): string {
  const parts = [
    `${AUTH_COOKIE_NAME}=${token}`,
    'Path=/',
    `Max-Age=${COOKIE_MAX_AGE}`,
    'HttpOnly',
    'SameSite=Lax',
  ];

  if (secure) {
    parts.push('Secure');
  }

  return parts.join('; ');
}

// Create Set-Cookie header to clear auth
export function createLogoutCookie(): string {
  return `${AUTH_COOKIE_NAME}=; Path=/; Max-Age=0; HttpOnly; SameSite=Lax`;
}

// Parse auth cookie from request
export function getAuthCookie(request: Request): string | null {
  const cookieHeader = request.headers.get('Cookie');
  if (!cookieHeader) return null;

  const cookies = cookieHeader.split(';').map((c) => c.trim());
  for (const cookie of cookies) {
    if (cookie.startsWith(`${AUTH_COOKIE_NAME}=`)) {
      return cookie.slice(AUTH_COOKIE_NAME.length + 1);
    }
  }

  return null;
}

// Get current user from request
export async function getCurrentUserFromRequest(
  request: Request,
  env: Env
): Promise<User | null> {
  const token = getAuthCookie(request);
  if (!token) return null;

  const payload = await verifyAuthToken(token, env.AUTH_SECRET);
  if (!payload) return null;

  return getUser(env, payload.sub);
}
