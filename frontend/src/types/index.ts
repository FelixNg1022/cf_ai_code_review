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
