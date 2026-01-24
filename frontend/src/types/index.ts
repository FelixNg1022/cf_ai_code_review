export interface CodeReview {
  id: string;
  timestamp: string;
  code: string;
  language: string;
  review: ReviewResult;
  followups?: FollowUp[];
}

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

export interface FollowUp {
  id: string;
  question: string;
  answer: string;
  timestamp: string;
}

export interface Session {
  sessionId: string;
  reviews: CodeReview[];
  preferences: {
    defaultLanguage: string;
    reviewStrictness: 'lenient' | 'moderate' | 'strict';
  };
}

export interface SharedReview {
  shortId: string;
  sessionId: string;
  reviewId: string;
  codeReview: CodeReview;
  createdAt: string;
  expiresAt: string;
}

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

// Auth types
export interface User {
  id: string;
  githubId: number;
  githubLogin: string;
  displayName: string;
  avatarUrl: string;
  email: string | null;
  createdAt: string;
  lastLoginAt: string;
  linkedSessionIds: string[];
}

export interface AuthResponse {
  user: User | null;
  isAuthenticated: boolean;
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
export interface PostCommentResponse {
  success: boolean;
  commentUrl: string;
  commentId: number;
}
