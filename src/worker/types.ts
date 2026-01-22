// Type definitions for Cloudflare Workers AI
export interface AIBinding {
  run(
    model: string,
    options: {
      messages: Array<{ role: 'system' | 'user' | 'assistant'; content: string }>;
      max_tokens?: number;
      temperature?: number;
    }
  ): Promise<{ response: string }>;
}

export interface Env {
  AI: AIBinding;
  SESSION_STORE: DurableObjectNamespace<SessionStore>;
  ALLOWED_ORIGINS?: string;
  ENVIRONMENT?: string;
  MAX_CODE_LENGTH?: string;
  SESSION_TTL_DAYS?: string;
}

export interface SessionStore {
  fetch(request: Request): Promise<Response>;
}

// Review types
export interface ReviewResult {
  score: number;
  categories: {
    security: ReviewItem[];
    performance: ReviewItem[];
    quality: ReviewItem[];
    bestPractices: ReviewItem[];
    bugs: ReviewItem[];
  };
  summary: string;
}

export interface ReviewItem {
  severity: 'critical' | 'warning' | 'info';
  title: string;
  description: string;
  line?: number;
  suggestion?: string;
  codeExample?: string;
}

export interface CodeReview {
  id: string;
  timestamp: string;
  code: string;
  language: string;
  review: ReviewResult;
  followups?: FollowUp[];
}

export interface FollowUp {
  id: string;
  question: string;
  answer: string;
  timestamp: string;
}

export interface SessionData {
  sessionId: string;
  reviews: CodeReview[];
  preferences: {
    defaultLanguage: string;
    reviewStrictness: 'lenient' | 'moderate' | 'strict';
  };
  createdAt: string;
  lastAccessed: string;
}

// API Request/Response types
export interface ReviewRequest {
  code: string;
  language: string;
  sessionId?: string;
}

export interface ReviewResponse {
  review: ReviewResult;
  sessionId: string;
}

export interface FollowUpRequest {
  question: string;
  reviewId: string;
}

export interface FollowUpResponse {
  answer: string;
}

export interface SessionResponse {
  reviews: CodeReview[];
}

// Configuration
export interface AppConfig {
  maxCodeLength: number;
  allowedLanguages: string[];
  sessionTTLDays: number;
  allowedOrigins: string[];
  llm: {
    model: string;
    maxTokens: number;
    temperature: number;
  };
  followUpLLM: {
    model: string;
    maxTokens: number;
    temperature: number;
  };
}
