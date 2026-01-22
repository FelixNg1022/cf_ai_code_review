import { ValidationError } from './errors';
import { SUPPORTED_LANGUAGES } from './config';
import type { ReviewRequest, FollowUpRequest } from './types';

// UUID validation regex
const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function validateSessionId(sessionId: string): void {
  if (!sessionId || typeof sessionId !== 'string') {
    throw new ValidationError('Invalid session ID format');
  }
  if (!UUID_REGEX.test(sessionId)) {
    throw new ValidationError('Session ID must be a valid UUID');
  }
}

export function validateCode(code: string, maxLength: number): void {
  if (!code || typeof code !== 'string') {
    throw new ValidationError('Code is required and must be a string');
  }

  if (code.trim().length === 0) {
    throw new ValidationError('Code cannot be empty');
  }

  if (code.length > maxLength) {
    throw new ValidationError(
      `Code exceeds maximum length of ${maxLength} characters (${code.length} provided)`
    );
  }
}

export function validateLanguage(language: string): void {
  if (!language || typeof language !== 'string') {
    throw new ValidationError('Language is required and must be a string');
  }

  if (!SUPPORTED_LANGUAGES.includes(language as any)) {
    throw new ValidationError(
      `Unsupported language: ${language}. Supported languages: ${SUPPORTED_LANGUAGES.join(', ')}`
    );
  }
}

export function validateReviewRequest(body: unknown, maxCodeLength: number): ReviewRequest {
  if (!body || typeof body !== 'object') {
    throw new ValidationError('Invalid request body');
  }

  const request = body as Partial<ReviewRequest>;

  if (!request.code) {
    throw new ValidationError('Code is required');
  }

  if (!request.language) {
    throw new ValidationError('Language is required');
  }

  validateCode(request.code, maxCodeLength);
  validateLanguage(request.language);

  if (request.sessionId) {
    validateSessionId(request.sessionId);
  }

  return request as ReviewRequest;
}

export function validateFollowUpRequest(body: unknown): FollowUpRequest {
  if (!body || typeof body !== 'object') {
    throw new ValidationError('Invalid request body');
  }

  const request = body as Partial<FollowUpRequest>;

  if (!request.question) {
    throw new ValidationError('Question is required');
  }

  if (typeof request.question !== 'string' || request.question.trim().length === 0) {
    throw new ValidationError('Question must be a non-empty string');
  }

  if (request.question.length > 1000) {
    throw new ValidationError('Question exceeds maximum length of 1000 characters');
  }

  if (!request.reviewId) {
    throw new ValidationError('Review ID is required');
  }

  if (!UUID_REGEX.test(request.reviewId)) {
    throw new ValidationError('Review ID must be a valid UUID');
  }

  return request as FollowUpRequest;
}
