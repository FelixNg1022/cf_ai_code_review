import type { Env, SessionData, CodeReview } from './types';
import { calculateAnalytics } from './analytics';

export class SessionStore implements DurableObject {
  state: DurableObjectState;
  env: Env;
  sessionData: SessionData;

  constructor(state: DurableObjectState, env: Env) {
    this.state = state;
    this.env = env;
    this.sessionData = {
      sessionId: '',
      reviews: [],
      preferences: {
        defaultLanguage: 'javascript',
        reviewStrictness: 'moderate',
      },
      createdAt: new Date().toISOString(),
      lastAccessed: new Date().toISOString(),
      isAuthenticated: false,
    };
  }

  async fetch(request: Request): Promise<Response> {
    const url = new URL(request.url);
    const path = url.pathname;

    // Load state from storage
    const stored = await this.state.storage.get<SessionData>('data');
    if (stored) {
      this.sessionData = stored;
    } else {
      // Initialize new session
      this.sessionData.createdAt = new Date().toISOString();
    }

    // Update last accessed time
    this.sessionData.lastAccessed = new Date().toISOString();

    // Check TTL and clean up if needed
    const sessionTTLDays = this.env.SESSION_TTL_DAYS
      ? parseInt(this.env.SESSION_TTL_DAYS, 10)
      : 30;
    const ttlMs = sessionTTLDays * 24 * 60 * 60 * 1000;
    const createdAt = new Date(this.sessionData.createdAt).getTime();
    const now = Date.now();

    if (now - createdAt > ttlMs) {
      // Session expired, clear it
      this.sessionData = {
        sessionId: '',
        reviews: [],
        preferences: {
          defaultLanguage: 'javascript',
          reviewStrictness: 'moderate',
        },
        createdAt: new Date().toISOString(),
        lastAccessed: new Date().toISOString(),
        isAuthenticated: false,
      };
      await this.state.storage.deleteAll();
    }

    if (path.endsWith('/get') || path.endsWith('/session')) {
      // Clean up old reviews (keep last 50)
      if (this.sessionData.reviews.length > 50) {
        this.sessionData.reviews = this.sessionData.reviews.slice(0, 50);
        await this.state.storage.put('data', this.sessionData);
      }

      return new Response(
        JSON.stringify({ reviews: this.sessionData.reviews }),
        {
          headers: { 'Content-Type': 'application/json' },
        }
      );
    }

    if (path.endsWith('/add-review')) {
      const review = (await request.json()) as CodeReview;
      this.sessionData.reviews.unshift(review);

      // Limit to 50 reviews per session
      if (this.sessionData.reviews.length > 50) {
        this.sessionData.reviews = this.sessionData.reviews.slice(0, 50);
      }

      await this.state.storage.put('data', this.sessionData);
      return new Response(JSON.stringify({ success: true }), {
        headers: { 'Content-Type': 'application/json' },
      });
    }

    if (path.endsWith('/add-followup')) {
      const body = await request.json() as { reviewId: string; followup: any };
      const { reviewId, followup } = body;
      const review = this.sessionData.reviews.find((r) => r.id === reviewId);
      if (review) {
        if (!review.followups) review.followups = [];
        review.followups.push(followup);
        await this.state.storage.put('data', this.sessionData);
      }
      return new Response(JSON.stringify({ success: true }), {
        headers: { 'Content-Type': 'application/json' },
      });
    }

    if (path.endsWith('/update-preferences')) {
      const preferences = await request.json();
      if (preferences && typeof preferences === 'object') {
        this.sessionData.preferences = {
          ...this.sessionData.preferences,
          ...preferences,
        };
        await this.state.storage.put('data', this.sessionData);
      }
      return new Response(JSON.stringify({ success: true }), {
        headers: { 'Content-Type': 'application/json' },
      });
    }

    if (path.endsWith('/analytics')) {
      const analytics = calculateAnalytics(this.sessionData.reviews);
      return new Response(JSON.stringify(analytics), {
        headers: { 'Content-Type': 'application/json' },
      });
    }

    if (path.endsWith('/link-user')) {
      const body = await request.json() as { userId: string };
      const { userId } = body;

      this.sessionData.userId = userId;
      this.sessionData.isAuthenticated = true;
      await this.state.storage.put('data', this.sessionData);

      return new Response(JSON.stringify({ success: true }), {
        headers: { 'Content-Type': 'application/json' },
      });
    }

    if (path.endsWith('/get-user-id')) {
      return new Response(
        JSON.stringify({
          userId: this.sessionData.userId || null,
          isAuthenticated: this.sessionData.isAuthenticated,
        }),
        {
          headers: { 'Content-Type': 'application/json' },
        }
      );
    }

    return new Response(JSON.stringify({ error: 'Not found' }), { status: 404 });
  }
}
