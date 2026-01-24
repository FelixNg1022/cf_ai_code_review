import type { Env, User, UserTokens } from './types';

interface UserData {
  user: User;
  tokens: UserTokens;
}

export class UserStore implements DurableObject {
  state: DurableObjectState;
  env: Env;
  userData: UserData | null = null;

  constructor(state: DurableObjectState, env: Env) {
    this.state = state;
    this.env = env;
  }

  async fetch(request: Request): Promise<Response> {
    const url = new URL(request.url);
    const path = url.pathname;

    // Load user data from storage
    const stored = await this.state.storage.get<UserData>('data');
    if (stored) {
      this.userData = stored;
    }

    // GET /user - Get user profile (without tokens)
    if (path.endsWith('/user') && request.method === 'GET') {
      if (!this.userData) {
        return new Response(JSON.stringify({ error: 'User not found' }), {
          status: 404,
          headers: { 'Content-Type': 'application/json' },
        });
      }

      return new Response(JSON.stringify({ user: this.userData.user }), {
        headers: { 'Content-Type': 'application/json' },
      });
    }

    // POST /create - Create or update user
    if (path.endsWith('/create') && request.method === 'POST') {
      const body = await request.json() as { user: User; tokens: UserTokens };
      const { user, tokens } = body;

      if (this.userData) {
        // Update existing user
        this.userData.user = {
          ...this.userData.user,
          ...user,
          lastLoginAt: new Date().toISOString(),
        };
        this.userData.tokens = tokens;
      } else {
        // Create new user
        this.userData = {
          user: {
            ...user,
            createdAt: new Date().toISOString(),
            lastLoginAt: new Date().toISOString(),
          },
          tokens,
        };
      }

      await this.state.storage.put('data', this.userData);

      return new Response(JSON.stringify({ user: this.userData.user }), {
        headers: { 'Content-Type': 'application/json' },
      });
    }

    // POST /link-session - Link a session to this user
    if (path.endsWith('/link-session') && request.method === 'POST') {
      if (!this.userData) {
        return new Response(JSON.stringify({ error: 'User not found' }), {
          status: 404,
          headers: { 'Content-Type': 'application/json' },
        });
      }

      const body = await request.json() as { sessionId: string };
      const { sessionId } = body;

      if (!this.userData.user.linkedSessionIds.includes(sessionId)) {
        this.userData.user.linkedSessionIds.push(sessionId);
        await this.state.storage.put('data', this.userData);
      }

      return new Response(JSON.stringify({ success: true }), {
        headers: { 'Content-Type': 'application/json' },
      });
    }

    // GET /token - Get GitHub access token (internal use only)
    if (path.endsWith('/token') && request.method === 'GET') {
      if (!this.userData) {
        return new Response(JSON.stringify({ error: 'User not found' }), {
          status: 404,
          headers: { 'Content-Type': 'application/json' },
        });
      }

      return new Response(
        JSON.stringify({ token: this.userData.tokens.githubAccessToken }),
        {
          headers: { 'Content-Type': 'application/json' },
        }
      );
    }

    // POST /update-token - Update GitHub access token
    if (path.endsWith('/update-token') && request.method === 'POST') {
      if (!this.userData) {
        return new Response(JSON.stringify({ error: 'User not found' }), {
          status: 404,
          headers: { 'Content-Type': 'application/json' },
        });
      }

      const body = await request.json() as UserTokens;
      this.userData.tokens = body;
      await this.state.storage.put('data', this.userData);

      return new Response(JSON.stringify({ success: true }), {
        headers: { 'Content-Type': 'application/json' },
      });
    }

    // DELETE /user - Delete user and all data
    if (path.endsWith('/user') && request.method === 'DELETE') {
      await this.state.storage.deleteAll();
      this.userData = null;

      return new Response(JSON.stringify({ success: true }), {
        headers: { 'Content-Type': 'application/json' },
      });
    }

    return new Response(JSON.stringify({ error: 'Not found' }), {
      status: 404,
      headers: { 'Content-Type': 'application/json' },
    });
  }
}
