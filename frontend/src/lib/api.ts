import type { CodeReview, ReviewResult, SharedReview, AnalyticsData, DiffReviewResponse, PRReviewResponse, AuthResponse, UserPullRequestsResponse, PostCommentResponse } from '../types';

const API_BASE = import.meta.env.VITE_API_URL || 'http://localhost:8787';

// Default fetch options to include credentials (cookies)
const defaultFetchOptions: RequestInit = {
  credentials: 'include',
};

export async function submitCodeReview(
  code: string,
  language: string,
  sessionId?: string
): Promise<{ review: ReviewResult; sessionId: string }> {
  const response = await fetch(`${API_BASE}/api/review`, {
    ...defaultFetchOptions,
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ code, language, sessionId }),
  });

  if (!response.ok) {
    const errorData = await response.json().catch(() => ({}));
    const errorMessage = errorData.error || `Failed to submit code review (${response.status})`;
    throw new Error(errorMessage);
  }

  return response.json();
}

export async function askFollowUp(
  sessionId: string,
  question: string,
  reviewId: string
): Promise<{ answer: string }> {
  const response = await fetch(`${API_BASE}/api/session/${sessionId}/followup`, {
    ...defaultFetchOptions,
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ question, reviewId }),
  });

  if (!response.ok) {
    const errorData = await response.json().catch(() => ({}));
    const errorMessage = errorData.error || `Failed to ask follow-up question (${response.status})`;
    throw new Error(errorMessage);
  }

  return response.json();
}

export async function getSession(sessionId: string): Promise<{ reviews: CodeReview[] }> {
  const response = await fetch(`${API_BASE}/api/session/${sessionId}`, defaultFetchOptions);

  if (!response.ok) {
    const errorData = await response.json().catch(() => ({}));
    const errorMessage = errorData.error || `Failed to get session (${response.status})`;
    throw new Error(errorMessage);
  }

  return response.json();
}

export async function shareReview(
  reviewId: string,
  sessionId: string
): Promise<{ shortId: string; shareUrl: string }> {
  const response = await fetch(`${API_BASE}/api/share`, {
    ...defaultFetchOptions,
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ reviewId, sessionId }),
  });

  if (!response.ok) {
    const errorData = await response.json().catch(() => ({}));
    const errorMessage = errorData.error || `Failed to share review (${response.status})`;
    throw new Error(errorMessage);
  }

  return response.json();
}

export async function getSharedReview(shortId: string): Promise<SharedReview> {
  const response = await fetch(`${API_BASE}/api/shared/${shortId}`, defaultFetchOptions);

  if (!response.ok) {
    const errorData = await response.json().catch(() => ({}));
    const errorMessage = errorData.error || `Failed to get shared review (${response.status})`;
    throw new Error(errorMessage);
  }

  return response.json();
}

export async function getAnalytics(sessionId: string): Promise<AnalyticsData> {
  const response = await fetch(`${API_BASE}/api/session/${sessionId}/analytics`, defaultFetchOptions);

  if (!response.ok) {
    const errorData = await response.json().catch(() => ({}));
    const errorMessage = errorData.error || `Failed to get analytics (${response.status})`;
    throw new Error(errorMessage);
  }

  return response.json();
}

export async function submitDiffReview(
  diff: string,
  sessionId?: string,
  context?: string
): Promise<DiffReviewResponse> {
  const response = await fetch(`${API_BASE}/api/review/diff`, {
    ...defaultFetchOptions,
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ diff, sessionId, context }),
  });

  if (!response.ok) {
    const errorData = await response.json().catch(() => ({}));
    const errorMessage = errorData.error || `Failed to submit diff review (${response.status})`;
    throw new Error(errorMessage);
  }

  return response.json();
}

export async function submitPRReview(
  prUrl: string,
  sessionId?: string
): Promise<PRReviewResponse> {
  const response = await fetch(`${API_BASE}/api/review/pr`, {
    ...defaultFetchOptions,
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ prUrl, sessionId }),
  });

  if (!response.ok) {
    const errorData = await response.json().catch(() => ({}));
    const errorMessage = errorData.error || `Failed to submit PR review (${response.status})`;
    throw new Error(errorMessage);
  }

  return response.json();
}

// Auth API functions
export async function getCurrentUser(): Promise<AuthResponse> {
  const response = await fetch(`${API_BASE}/api/auth/me`, defaultFetchOptions);

  if (!response.ok) {
    // Return not authenticated state on error
    return { user: null, isAuthenticated: false };
  }

  return response.json();
}

export async function logout(): Promise<void> {
  const response = await fetch(`${API_BASE}/api/auth/logout`, {
    ...defaultFetchOptions,
    method: 'POST',
  });

  if (!response.ok) {
    throw new Error('Failed to logout');
  }
}

export function getLoginUrl(sessionId?: string, redirect?: string): string {
  const params = new URLSearchParams();
  if (sessionId) {
    params.set('sessionId', sessionId);
  }
  if (redirect) {
    params.set('redirect', redirect);
  }
  const queryString = params.toString();
  return `${API_BASE}/api/auth/github/login${queryString ? `?${queryString}` : ''}`;
}

// Fetch user's open PRs
export async function getUserOpenPRs(
  page: number = 1,
  perPage: number = 30
): Promise<UserPullRequestsResponse> {
  const params = new URLSearchParams({
    page: page.toString(),
    per_page: perPage.toString(),
  });

  const response = await fetch(`${API_BASE}/api/github/user/pulls?${params}`, defaultFetchOptions);

  if (!response.ok) {
    const errorData = await response.json().catch(() => ({}));
    const errorMessage = errorData.error || `Failed to fetch user PRs (${response.status})`;
    throw new Error(errorMessage);
  }

  return response.json();
}

// Post review comment to GitHub PR
export async function postReviewToGitHub(
  prUrl: string,
  comment: string
): Promise<PostCommentResponse> {
  const response = await fetch(`${API_BASE}/api/github/pr/comment`, {
    ...defaultFetchOptions,
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ prUrl, comment }),
  });

  if (!response.ok) {
    const errorData = await response.json().catch(() => ({}));
    const errorMessage = errorData.error || `Failed to post review to GitHub (${response.status})`;
    throw new Error(errorMessage);
  }

  return response.json();
}
