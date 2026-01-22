import { reviewCode, answerFollowUp } from './llm';
import { validateReviewRequest, validateFollowUpRequest, validateSessionId } from './validation';
import { handleError, NotFoundError, StorageError } from './errors';
import { getCorsHeaders } from './cors';
import type { Env, AppConfig, ReviewResponse, FollowUpResponse, SessionResponse, CodeReview } from './types';

export async function handleReview(
  request: Request,
  env: Env,
  config: AppConfig,
  origin?: string | null
): Promise<Response> {
  try {
    const body = await request.json();
    const { code, language, sessionId } = validateReviewRequest(body, config.maxCodeLength);

    // Get or create session
    let sid = sessionId;
    if (!sid) {
      sid = crypto.randomUUID();
    } else {
      validateSessionId(sid);
    }

    // Get previous context if session exists
    let previousContext = '';
    if (sid) {
      try {
        const id = env.SESSION_STORE.idFromName(sid);
        const stub = env.SESSION_STORE.get(id);
        const sessionResponse = await stub.fetch(new Request('https://session/get'));
        const sessionData = await sessionResponse.json<SessionResponse>();
        if (sessionData.reviews && sessionData.reviews.length > 0) {
          const previousScores = sessionData.reviews
            .slice(0, 3)
            .map((r) => r.review?.score || 'N/A')
            .join(', ');
          previousContext = `Previous review scores: ${previousScores}`;
        }
      } catch (e) {
        // Session doesn't exist yet, that's fine
        console.log('No previous session context');
      }
    }

    // Get AI review with timeout
    const reviewPromise = reviewCode(code, language, env.AI, previousContext, config);
    const timeoutPromise = new Promise<never>((_, reject) =>
      setTimeout(() => reject(new Error('Request timeout')), 30000)
    );

    const review = await Promise.race([reviewPromise, timeoutPromise]);

    // Store review in Durable Object
    const reviewData: CodeReview = {
      id: crypto.randomUUID(),
      timestamp: new Date().toISOString(),
      code,
      language,
      review,
    };

    try {
      const id = env.SESSION_STORE.idFromName(sid);
      const stub = env.SESSION_STORE.get(id);
      const response = await stub.fetch(
        new Request('https://session/add-review', {
          method: 'POST',
          body: JSON.stringify(reviewData),
        })
      );

      if (!response.ok) {
        throw new StorageError('Failed to store review');
      }
    } catch (e) {
      console.error('Failed to store review:', e);
      // Continue even if storage fails - we still return the review
    }

    const response: ReviewResponse = { review, sessionId: sid };

    return new Response(JSON.stringify(response), {
      headers: getCorsHeaders(config, origin),
    });
  } catch (error) {
    return handleError(error);
  }
}

export async function handleFollowUp(
  request: Request,
  env: Env,
  sessionId: string,
  config: AppConfig,
  origin?: string | null
): Promise<Response> {
  try {
    validateSessionId(sessionId);

    const body = await request.json();
    const { question, reviewId } = validateFollowUpRequest(body);

    // Get review from session
    const id = env.SESSION_STORE.idFromName(sessionId);
    const stub = env.SESSION_STORE.get(id);
    const sessionResponse = await stub.fetch(new Request('https://session/get'));
    const sessionData = await sessionResponse.json<SessionResponse>();

    const review = sessionData.reviews.find((r) => r.id === reviewId);
    if (!review) {
      throw new NotFoundError('Review not found');
    }

    // Get answer from AI with timeout
    const answerPromise = answerFollowUp(
      question,
      review.code,
      review.language,
      review.review,
      env.AI,
      config
    );
    const timeoutPromise = new Promise<never>((_, reject) =>
      setTimeout(() => reject(new Error('Request timeout')), 20000)
    );

    const answer = await Promise.race([answerPromise, timeoutPromise]);

    // Store follow-up
    const followup = {
      id: crypto.randomUUID(),
      question,
      answer,
      timestamp: new Date().toISOString(),
    };

    try {
      await stub.fetch(
        new Request('https://session/add-followup', {
          method: 'POST',
          body: JSON.stringify({ reviewId, followup }),
        })
      );
    } catch (e) {
      console.error('Failed to store follow-up:', e);
      // Continue even if storage fails
    }

    const response: FollowUpResponse = { answer };

    return new Response(JSON.stringify(response), {
      headers: getCorsHeaders(config, origin),
    });
  } catch (error) {
    return handleError(error);
  }
}

export async function handleGetSession(
  request: Request,
  env: Env,
  sessionId: string,
  config: AppConfig,
  origin?: string | null
): Promise<Response> {
  try {
    validateSessionId(sessionId);

    const id = env.SESSION_STORE.idFromName(sessionId);
    const stub = env.SESSION_STORE.get(id);
    const response = await stub.fetch(new Request('https://session/get'));

    if (!response.ok) {
      throw new NotFoundError('Session not found');
    }

    const sessionData = await response.json<SessionResponse>();

    return new Response(JSON.stringify(sessionData), {
      headers: getCorsHeaders(config, origin),
    });
  } catch (error) {
    return handleError(error);
  }
}

export async function handleOptions(): Promise<Response> {
  // This is now handled in index.ts with proper config
  return new Response(null, { status: 204 });
}
