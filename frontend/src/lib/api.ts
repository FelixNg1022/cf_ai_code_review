import type { CodeReview, ReviewResult } from '../types';

const API_BASE = import.meta.env.VITE_API_URL || 'http://localhost:8787';

export async function submitCodeReview(
  code: string,
  language: string,
  sessionId?: string
): Promise<{ review: ReviewResult; sessionId: string }> {
  const response = await fetch(`${API_BASE}/api/review`, {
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
  const response = await fetch(`${API_BASE}/api/session/${sessionId}`);

  if (!response.ok) {
    const errorData = await response.json().catch(() => ({}));
    const errorMessage = errorData.error || `Failed to get session (${response.status})`;
    throw new Error(errorMessage);
  }

  return response.json();
}
