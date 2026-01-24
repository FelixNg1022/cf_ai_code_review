import type { Env, SharedReview, CodeReview } from './types';

// Generate a short ID for sharing (6 alphanumeric chars)
export function generateShortId(): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghjkmnpqrstuvwxyz23456789';
  let result = '';
  for (let i = 0; i < 6; i++) {
    result += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return result;
}

// Create a shared review entry
export async function createSharedReview(
  env: Env,
  sessionId: string,
  reviewId: string,
  codeReview: CodeReview
): Promise<SharedReview> {
  const shortId = generateShortId();
  const now = new Date().toISOString();

  const sharedReview: SharedReview = {
    shortId,
    sessionId,
    reviewId,
    codeReview,
    createdAt: now,
    expiresAt: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString(), // 30 days
  };

  // Store in KV with expiration
  await env.SHARED_REVIEWS.put(
    shortId,
    JSON.stringify(sharedReview),
    { expirationTtl: 30 * 24 * 60 * 60 } // 30 days in seconds
  );

  return sharedReview;
}

// Get a shared review by short ID
export async function getSharedReview(
  env: Env,
  shortId: string
): Promise<SharedReview | null> {
  const data = await env.SHARED_REVIEWS.get(shortId);
  if (!data) {
    return null;
  }
  return JSON.parse(data) as SharedReview;
}
