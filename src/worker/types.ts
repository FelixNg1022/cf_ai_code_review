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
  SESSION_STORE: DurableObjectNamespace;
  USER_STORE: DurableObjectNamespace;
  SHARED_REVIEWS: KVNamespace;
  AUTH_STATE: KVNamespace;
  ALLOWED_ORIGINS?: string;
  ENVIRONMENT?: string;
  MAX_CODE_LENGTH?: string;
  SESSION_TTL_DAYS?: string;
  GITHUB_TOKEN?: string;
  GITHUB_CLIENT_ID: string;
  GITHUB_CLIENT_SECRET: string;
  AUTH_SECRET: string;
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
  userId?: string;
  isAuthenticated: boolean;
}

// User authentication types
export interface User {
  id: string;                    // "github:123456"
  githubId: number;
  githubLogin: string;
  displayName: string;
  avatarUrl: string;
  email: string | null;
  createdAt: string;
  lastLoginAt: string;
  linkedSessionIds: string[];
}

export interface UserTokens {
  githubAccessToken: string;
  scope: string;
  createdAt: string;
}

export interface AuthState {
  state: string;
  redirectUrl: string;
  frontendOrigin: string; // Store frontend origin for redirect
  sessionId?: string;
  createdAt: string;
}

export interface GitHubTokenResponse {
  access_token: string;
  token_type: string;
  scope: string;
}

export interface GitHubUserResponse {
  id: number;
  login: string;
  name: string | null;
  email: string | null;
  avatar_url: string;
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

// Shared review types
export interface SharedReview {
  shortId: string;
  sessionId: string;
  reviewId: string;
  codeReview: CodeReview;
  createdAt: string;
  expiresAt: string;
}

export interface ShareRequest {
  reviewId: string;
  sessionId: string;
}

export interface ShareResponse {
  shortId: string;
  shareUrl: string;
}

// Analytics types
export interface AnalyticsData {
  totalReviews: number;
  averageScore: number;
  scoreDistribution: Record<number, number>;
  categoryBreakdown: Record<string, { total: number; critical: number; warning: number; info: number }>;
  languageStats: Record<string, number>;
  reviewsOverTime: { date: string; count: number; avgScore: number }[];
}

// Diff Review types
export interface DiffLine {
  type: 'context' | 'addition' | 'deletion';
  content: string;
  oldLineNumber?: number;
  newLineNumber?: number;
}

export interface DiffHunk {
  oldStart: number;
  oldCount: number;
  newStart: number;
  newCount: number;
  lines: DiffLine[];
}

export interface DiffFile {
  oldPath: string;
  newPath: string;
  hunks: DiffHunk[];
  isNew?: boolean;
  isDeleted?: boolean;
  isBinary?: boolean;
}

export interface ParsedDiff {
  files: DiffFile[];
  stats: {
    additions: number;
    deletions: number;
    files: number;
  };
}

export interface DiffReviewRequest {
  diff: string;
  context?: string;
  sessionId?: string;
}

export interface DiffReviewResult {
  score: number;
  summary: string;
  fileReviews: {
    path: string;
    issues: ReviewItem[];
    suggestions: string[];
  }[];
  overallSuggestions: string[];
}

export interface DiffReviewResponse {
  review: DiffReviewResult;
  parsedDiff: ParsedDiff;
  sessionId: string;
}

// GitHub PR types
export interface PRReviewRequest {
  prUrl: string;
  sessionId?: string;
}

export interface GitHubPR {
  title: string;
  author: string;
  baseBranch: string;
  headBranch: string;
  url: string;
  number: number;
  state: string;
  additions: number;
  deletions: number;
  changedFiles: number;
}

export interface PRReviewResponse {
  review: DiffReviewResult;
  parsedDiff: ParsedDiff;
  prInfo: GitHubPR;
  sessionId: string;
}

// User Pull Request types (for browsing user's open PRs)
export interface UserPullRequest {
  id: number;
  number: number;
  title: string;
  html_url: string;
  repository: {
    full_name: string;
    private: boolean;
  };
  head: {
    ref: string;
  };
  base: {
    ref: string;
  };
  created_at: string;
  updated_at: string;
}

export interface UserPullRequestsResponse {
  pulls: UserPullRequest[];
  totalCount: number;
}

// Post comment types
export interface PostCommentRequest {
  prUrl: string;
  comment: string;
}

export interface PostCommentResponse {
  success: boolean;
  commentUrl: string;
  commentId: number;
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
