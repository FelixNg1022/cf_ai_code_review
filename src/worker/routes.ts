import { reviewCode, answerFollowUp } from './llm';
import { reviewDiff } from './llm-diff';
import { parseDiff } from './diff';
import { fetchPRData, fetchUserOpenPRs, postPRComment, parsePRUrl } from './github';
import { validateReviewRequest, validateFollowUpRequest, validateSessionId } from './validation';
import { handleError, NotFoundError, StorageError, ValidationError } from './errors';
import { getCorsHeaders } from './cors';
import { createSharedReview, getSharedReview } from './share';
import { getCurrentUserFromRequest, getUserGitHubToken } from './auth';
import type { Env, AppConfig, ReviewResponse, FollowUpResponse, SessionResponse, CodeReview, ShareRequest, ShareResponse, SharedReview, AnalyticsData, DiffReviewRequest, DiffReviewResponse, PRReviewRequest, PRReviewResponse, PostCommentRequest, PostCommentResponse, UserPullRequestsResponse } from './types';

export async function handleReview(
  request: Request,
  env: Env,
  config: AppConfig,
  origin?: string | null
): Promise<Response> {
  const corsHeaders = getCorsHeaders(config, origin);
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
      headers: corsHeaders,
    });
  } catch (error) {
    return handleError(error, corsHeaders);
  }
}

export async function handleFollowUp(
  request: Request,
  env: Env,
  sessionId: string,
  config: AppConfig,
  origin?: string | null
): Promise<Response> {
  const corsHeaders = getCorsHeaders(config, origin);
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
      headers: corsHeaders,
    });
  } catch (error) {
    return handleError(error, corsHeaders);
  }
}

export async function handleGetSession(
  request: Request,
  env: Env,
  sessionId: string,
  config: AppConfig,
  origin?: string | null
): Promise<Response> {
  const corsHeaders = getCorsHeaders(config, origin);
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
      headers: corsHeaders,
    });
  } catch (error) {
    return handleError(error, corsHeaders);
  }
}

export async function handleOptions(): Promise<Response> {
  // This is now handled in index.ts with proper config
  return new Response(null, { status: 204 });
}

export async function handleCreateShare(
  request: Request,
  env: Env,
  config: AppConfig,
  origin?: string | null
): Promise<Response> {
  const corsHeaders = getCorsHeaders(config, origin);
  try {
    const body = await request.json() as ShareRequest;
    const { reviewId, sessionId } = body;

    if (!reviewId || !sessionId) {
      throw new ValidationError('reviewId and sessionId are required');
    }

    validateSessionId(sessionId);

    // Get the review from the session
    const id = env.SESSION_STORE.idFromName(sessionId);
    const stub = env.SESSION_STORE.get(id);
    const sessionResponse = await stub.fetch(new Request('https://session/get'));
    const sessionData = await sessionResponse.json<SessionResponse>();

    const codeReview = sessionData.reviews.find((r) => r.id === reviewId);
    if (!codeReview) {
      throw new NotFoundError('Review not found');
    }

    // Create the shared review
    const sharedReview = await createSharedReview(env, sessionId, reviewId, codeReview);

    const response: ShareResponse = {
      shortId: sharedReview.shortId,
      shareUrl: `/share/${sharedReview.shortId}`,
    };

    return new Response(JSON.stringify(response), {
      headers: corsHeaders,
    });
  } catch (error) {
    return handleError(error, corsHeaders);
  }
}

export async function handleGetSharedReview(
  request: Request,
  env: Env,
  shortId: string,
  config: AppConfig,
  origin?: string | null
): Promise<Response> {
  const corsHeaders = getCorsHeaders(config, origin);
  try {
    if (!shortId || shortId.length !== 6) {
      throw new ValidationError('Invalid share ID');
    }

    const sharedReview = await getSharedReview(env, shortId);
    if (!sharedReview) {
      throw new NotFoundError('Shared review not found or expired');
    }

    return new Response(JSON.stringify(sharedReview), {
      headers: corsHeaders,
    });
  } catch (error) {
    return handleError(error, corsHeaders);
  }
}

export async function handleGetAnalytics(
  request: Request,
  env: Env,
  sessionId: string,
  config: AppConfig,
  origin?: string | null
): Promise<Response> {
  const corsHeaders = getCorsHeaders(config, origin);
  try {
    validateSessionId(sessionId);

    const id = env.SESSION_STORE.idFromName(sessionId);
    const stub = env.SESSION_STORE.get(id);
    const response = await stub.fetch(new Request('https://session/analytics'));

    if (!response.ok) {
      throw new NotFoundError('Session not found');
    }

    const analytics = await response.json<AnalyticsData>();

    return new Response(JSON.stringify(analytics), {
      headers: corsHeaders,
    });
  } catch (error) {
    return handleError(error, corsHeaders);
  }
}

export async function handleDiffReview(
  request: Request,
  env: Env,
  config: AppConfig,
  origin?: string | null
): Promise<Response> {
  const corsHeaders = getCorsHeaders(config, origin);
  try {
    const body = await request.json() as DiffReviewRequest;
    const { diff, context, sessionId } = body;

    if (!diff || typeof diff !== 'string') {
      throw new ValidationError('diff is required and must be a string');
    }

    if (diff.length > config.maxCodeLength * 2) {
      throw new ValidationError(`Diff exceeds maximum length of ${config.maxCodeLength * 2} characters`);
    }

    // Get or create session
    let sid = sessionId;
    if (!sid) {
      sid = crypto.randomUUID();
    } else {
      validateSessionId(sid);
    }

    // Parse the diff
    const parsedDiff = parseDiff(diff);

    if (parsedDiff.files.length === 0) {
      throw new ValidationError('No valid diff content found');
    }

    // Review the diff with timeout
    const reviewPromise = reviewDiff(parsedDiff, env.AI, config, context);
    const timeoutPromise = new Promise<never>((_, reject) =>
      setTimeout(() => reject(new Error('Request timeout')), 45000)
    );

    const review = await Promise.race([reviewPromise, timeoutPromise]);

    const response: DiffReviewResponse = {
      review,
      parsedDiff,
      sessionId: sid,
    };

    return new Response(JSON.stringify(response), {
      headers: corsHeaders,
    });
  } catch (error) {
    return handleError(error, corsHeaders);
  }
}

export async function handlePRReview(
  request: Request,
  env: Env,
  config: AppConfig,
  origin?: string | null
): Promise<Response> {
  const corsHeaders = getCorsHeaders(config, origin);
  try {
    const body = await request.json() as PRReviewRequest;
    const { prUrl, sessionId } = body;

    if (!prUrl || typeof prUrl !== 'string') {
      throw new ValidationError('prUrl is required and must be a string');
    }

    // Validate URL format
    if (!prUrl.includes('github.com') || !prUrl.includes('/pull/')) {
      throw new ValidationError('Invalid GitHub PR URL. Expected format: https://github.com/owner/repo/pull/123');
    }

    // Get or create session
    let sid = sessionId;
    if (!sid) {
      sid = crypto.randomUUID();
    } else {
      validateSessionId(sid);
    }

    // Get user's GitHub token if authenticated (for private repo access)
    let userToken: string | undefined;
    const user = await getCurrentUserFromRequest(request, env);
    if (user) {
      const token = await getUserGitHubToken(env, user.id);
      if (token) {
        userToken = token;
      }
    }

    // Fetch PR data from GitHub (user token enables private repo access)
    const { prInfo, diff } = await fetchPRData(prUrl, env, userToken);

    // Parse the diff
    const parsedDiff = parseDiff(diff);

    if (parsedDiff.files.length === 0) {
      throw new ValidationError('No diff content found in this pull request');
    }

    // Check diff size
    if (diff.length > config.maxCodeLength * 3) {
      throw new ValidationError('Pull request diff is too large to review. Try reviewing individual commits.');
    }

    // Review the diff with timeout
    const context = `GitHub PR #${prInfo.number}: "${prInfo.title}" by ${prInfo.author}. Merging ${prInfo.headBranch} into ${prInfo.baseBranch}.`;
    const reviewPromise = reviewDiff(parsedDiff, env.AI, config, context);
    const timeoutPromise = new Promise<never>((_, reject) =>
      setTimeout(() => reject(new Error('Request timeout')), 60000)
    );

    const review = await Promise.race([reviewPromise, timeoutPromise]);

    const response: PRReviewResponse = {
      review,
      parsedDiff,
      prInfo,
      sessionId: sid,
    };

    return new Response(JSON.stringify(response), {
      headers: corsHeaders,
    });
  } catch (error) {
    return handleError(error, corsHeaders);
  }
}

export async function handleGetUserPulls(
  request: Request,
  env: Env,
  config: AppConfig,
  origin?: string | null
): Promise<Response> {
  const corsHeaders = getCorsHeaders(config, origin);
  try {
    // Check if user is authenticated
    const user = await getCurrentUserFromRequest(request, env);
    if (!user) {
      return new Response(
        JSON.stringify({ error: 'Authentication required', code: 'UNAUTHORIZED' }),
        { status: 401, headers: corsHeaders }
      );
    }

    // Get user's GitHub token
    const token = await getUserGitHubToken(env, user.id);
    if (!token) {
      return new Response(
        JSON.stringify({ error: 'GitHub token not found. Please sign in again.', code: 'TOKEN_NOT_FOUND' }),
        { status: 401, headers: corsHeaders }
      );
    }

    // Parse query parameters
    const url = new URL(request.url);
    const page = parseInt(url.searchParams.get('page') || '1', 10);
    const perPage = Math.min(parseInt(url.searchParams.get('per_page') || '30', 10), 100);

    // Fetch user's open PRs
    const result = await fetchUserOpenPRs(token, page, perPage);

    return new Response(JSON.stringify(result), {
      headers: corsHeaders,
    });
  } catch (error) {
    return handleError(error, corsHeaders);
  }
}

export async function handlePostPRComment(
  request: Request,
  env: Env,
  config: AppConfig,
  origin?: string | null
): Promise<Response> {
  const corsHeaders = getCorsHeaders(config, origin);
  try {
    // Check if user is authenticated
    const user = await getCurrentUserFromRequest(request, env);
    if (!user) {
      return new Response(
        JSON.stringify({ error: 'Authentication required', code: 'UNAUTHORIZED' }),
        { status: 401, headers: corsHeaders }
      );
    }

    // Get user's GitHub token
    const token = await getUserGitHubToken(env, user.id);
    if (!token) {
      return new Response(
        JSON.stringify({ error: 'GitHub token not found. Please sign in again.', code: 'TOKEN_NOT_FOUND' }),
        { status: 401, headers: corsHeaders }
      );
    }

    // Parse request body
    const body = await request.json() as PostCommentRequest;
    const { prUrl, comment } = body;

    if (!prUrl || typeof prUrl !== 'string') {
      throw new ValidationError('prUrl is required and must be a string');
    }

    if (!comment || typeof comment !== 'string') {
      throw new ValidationError('comment is required and must be a string');
    }

    // Parse PR URL
    const parsed = parsePRUrl(prUrl);
    if (!parsed) {
      throw new ValidationError('Invalid GitHub PR URL. Expected format: https://github.com/owner/repo/pull/123');
    }

    // Post the comment
    const result = await postPRComment(parsed.owner, parsed.repo, parsed.prNumber, comment, token);

    return new Response(JSON.stringify(result), {
      headers: corsHeaders,
    });
  } catch (error) {
    return handleError(error, corsHeaders);
  }
}
