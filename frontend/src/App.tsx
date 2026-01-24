import { useState, useEffect } from 'react';
import { CodeInput } from '@/components/CodeInput';
import { ReviewDisplay } from '@/components/ReviewDisplay';
import { ConversationHistory } from '@/components/ConversationHistory';
import { FollowUpInput } from '@/components/FollowUpInput';
import { SkeletonLoader } from '@/components/SkeletonLoader';
import { BackgroundGrid } from '@/components/BackgroundGrid';
import { TextReveal } from '@/components/TextReveal';
import { ThemeToggle } from '@/components/ThemeToggle';
import { SharedReviewPage } from '@/components/SharedReviewPage';
import { AnalyticsDashboard } from '@/components/AnalyticsDashboard';
import { DiffInput } from '@/components/DiffInput';
import { DiffViewer } from '@/components/DiffViewer';
import { DiffReviewDisplay } from '@/components/DiffReviewDisplay';
import { GitHubPRInput } from '@/components/GitHubPRInput';
import { LoginButton } from '@/components/LoginButton';
import { UserMenu } from '@/components/UserMenu';
import { AuthProvider } from '@/context/AuthContext';
import { useAuth } from '@/hooks/useAuth';
import { BarChart3, Code, GitBranch, Github } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { useToast } from '@/components/ui/use-toast';
import { submitCodeReview, askFollowUp, getSession, submitDiffReview, submitPRReview } from '@/lib/api';
import { reviewCache } from '@/lib/cache';
import type { CodeReview, ReviewResult, DiffReviewResult, ParsedDiff, GitHubPR } from '@/types';
import { Toaster } from '@/components/ui/toaster';

type ReviewMode = 'code' | 'diff' | 'github';

// Auth UI component that shows login or user menu
function AuthUI({ sessionId }: { sessionId: string | null }) {
  const { user, isAuthenticated, isLoading } = useAuth();

  if (isLoading) {
    return <div className="h-9 w-24 rounded-md bg-muted animate-pulse" />;
  }

  if (isAuthenticated && user) {
    return <UserMenu />;
  }

  return <LoginButton sessionId={sessionId} />;
}

// Simple hash-based router
function useHashRoute() {
  const [route, setRoute] = useState(() => window.location.hash.slice(1) || '/');

  useEffect(() => {
    const handleHashChange = () => {
      setRoute(window.location.hash.slice(1) || '/');
    };
    window.addEventListener('hashchange', handleHashChange);
    return () => window.removeEventListener('hashchange', handleHashChange);
  }, []);

  const navigate = (path: string) => {
    window.location.hash = path;
  };

  return { route, navigate };
}

function App() {
  const { route, navigate } = useHashRoute();
  const [sessionId, setSessionId] = useState<string | null>(null);
  const [currentReview, setCurrentReview] = useState<ReviewResult | null>(null);
  const [currentCodeReview, setCurrentCodeReview] = useState<CodeReview | null>(null);
  const [currentLanguage, setCurrentLanguage] = useState<string>('javascript');
  const [reviews, setReviews] = useState<CodeReview[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [isAskingFollowUp, setIsAskingFollowUp] = useState(false);
  const [showAnalytics, setShowAnalytics] = useState(false);
  const [reviewMode, setReviewMode] = useState<ReviewMode>('code');

  // Diff review state
  const [diffReview, setDiffReview] = useState<DiffReviewResult | null>(null);
  const [parsedDiff, setParsedDiff] = useState<ParsedDiff | null>(null);

  // PR review state
  const [prInfo, setPrInfo] = useState<GitHubPR | null>(null);

  const { toast } = useToast();

  useEffect(() => {
    // Load session from localStorage or create new one
    const savedSessionId = localStorage.getItem('sessionId');
    if (savedSessionId) {
      setSessionId(savedSessionId);
      loadSession(savedSessionId);
    }
  }, []);

  const loadSession = async (sid: string) => {
    try {
      const data = await getSession(sid);
      setReviews(data.reviews);
    } catch (error) {
      console.error('Failed to load session:', error);
      // Clear invalid session ID
      localStorage.removeItem('sessionId');
      setSessionId(null);
    }
  };

  const handleSubmitCode = async (code: string, language: string) => {
    setIsLoading(true);
    setCurrentLanguage(language);
    try {
      // Check cache first
      const cachedReview = reviewCache.get(code, language);
      if (cachedReview) {
        const cachedCodeReview: CodeReview = {
          id: crypto.randomUUID(),
          timestamp: new Date().toISOString(),
          code,
          language,
          review: cachedReview,
        };
        setCurrentReview(cachedReview);
        setCurrentCodeReview(cachedCodeReview);
        setReviews((prev) => [cachedCodeReview, ...prev]);
        toast({
          title: 'Review Complete (Cached)',
          description: `Code reviewed with score: ${cachedReview.score}/10`,
        });
        setIsLoading(false);
        return;
      }

      const result = await submitCodeReview(code, language, sessionId || undefined);

      // Cache the result
      reviewCache.set(code, language, result.review);

      if (!sessionId) {
        setSessionId(result.sessionId);
        localStorage.setItem('sessionId', result.sessionId);
      }

      const newReview: CodeReview = {
        id: crypto.randomUUID(),
        timestamp: new Date().toISOString(),
        code,
        language,
        review: result.review,
      };

      setCurrentReview(result.review);
      setCurrentCodeReview(newReview);
      setReviews((prev) => [newReview, ...prev]);

      toast({
        title: 'Review Complete',
        description: `Code reviewed with score: ${result.review.score}/10`,
      });
    } catch (error: any) {
      const errorMessage = error?.message || 'Failed to review code. Please try again.';
      toast({
        title: 'Error',
        description: errorMessage,
        variant: 'destructive',
      });
      console.error('Review error:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const handleSubmitDiff = async (diff: string, context?: string) => {
    setIsLoading(true);
    setDiffReview(null);
    setParsedDiff(null);
    try {
      const result = await submitDiffReview(diff, sessionId || undefined, context);

      if (!sessionId) {
        setSessionId(result.sessionId);
        localStorage.setItem('sessionId', result.sessionId);
      }

      setDiffReview(result.review);
      setParsedDiff(result.parsedDiff);

      toast({
        title: 'Diff Review Complete',
        description: `Diff reviewed with score: ${result.review.score}/10`,
      });
    } catch (error: any) {
      const errorMessage = error?.message || 'Failed to review diff. Please try again.';
      toast({
        title: 'Error',
        description: errorMessage,
        variant: 'destructive',
      });
      console.error('Diff review error:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const handleSubmitPR = async (prUrl: string) => {
    setIsLoading(true);
    setDiffReview(null);
    setParsedDiff(null);
    setPrInfo(null);
    try {
      const result = await submitPRReview(prUrl, sessionId || undefined);

      if (!sessionId) {
        setSessionId(result.sessionId);
        localStorage.setItem('sessionId', result.sessionId);
      }

      setDiffReview(result.review);
      setParsedDiff(result.parsedDiff);
      setPrInfo(result.prInfo);

      toast({
        title: 'PR Review Complete',
        description: `PR reviewed with score: ${result.review.score}/10`,
      });
    } catch (error: any) {
      const errorMessage = error?.message || 'Failed to review PR. Please try again.';
      toast({
        title: 'Error',
        description: errorMessage,
        variant: 'destructive',
      });
      console.error('PR review error:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const handleAskFollowUp = async (question: string) => {
    if (!sessionId || !currentReview) {
      toast({
        title: 'Error',
        description: 'Please submit code for review first.',
        variant: 'destructive',
      });
      return;
    }

    setIsAskingFollowUp(true);
    try {
      const latestReview = reviews[0];
      if (!latestReview) return;

      const result = await askFollowUp(sessionId, question, latestReview.id);

      // Add follow-up to the latest review
      const updatedReviews = [...reviews];
      if (updatedReviews[0]) {
        updatedReviews[0].followups = [
          ...(updatedReviews[0].followups || []),
          {
            id: crypto.randomUUID(),
            question,
            answer: result.answer,
            timestamp: new Date().toISOString(),
          },
        ];
        setReviews(updatedReviews);
      }

      toast({
        title: 'Answer Received',
        description: 'Your question has been answered.',
      });
    } catch (error) {
      toast({
        title: 'Error',
        description: 'Failed to get answer. Please try again.',
        variant: 'destructive',
      });
      console.error('Follow-up error:', error);
    } finally {
      setIsAskingFollowUp(false);
    }
  };

  const handleSelectReview = (review: CodeReview) => {
    setCurrentReview(review.review);
    setCurrentCodeReview(review);
    setCurrentLanguage(review.language);
    setReviewMode('code');
    setDiffReview(null);
    setParsedDiff(null);
    setPrInfo(null);
  };

  const handleClearHistory = () => {
    setReviews([]);
    setCurrentReview(null);
    setDiffReview(null);
    setParsedDiff(null);
    setPrInfo(null);
    localStorage.removeItem('sessionId');
    setSessionId(null);
    toast({
      title: 'History Cleared',
      description: 'All review history has been cleared.',
    });
  };

  // Handle shared review route
  const shareMatch = route.match(/^\/share\/([a-zA-Z0-9]+)$/);
  if (shareMatch) {
    const shortId = shareMatch[1];
    return (
      <div className="min-h-screen bg-background relative overflow-hidden">
        <BackgroundGrid />
        <div className="fixed inset-0 -z-10">
          <div className="absolute inset-0 bg-gradient-to-br from-background via-secondary/20 to-background animate-gradient opacity-50" />
          <div className="absolute top-0 left-1/4 w-96 h-96 bg-foreground/5 rounded-full blur-3xl animate-float" />
          <div className="absolute bottom-0 right-1/4 w-96 h-96 bg-foreground/5 rounded-full blur-3xl animate-float-reverse" />
        </div>
        <div className="container mx-auto max-w-5xl px-6 lg:px-8 py-8 lg:py-12 relative z-10">
          <SharedReviewPage shortId={shortId} onBack={() => navigate('/')} />
        </div>
        <Toaster />
      </div>
    );
  }

  const renderMainContent = () => {
    if (reviewMode === 'code') {
      return (
        <>
          <CodeInput onSubmit={handleSubmitCode} isLoading={isLoading} />

          {isLoading && !currentReview && (
            <div className="animate-slide-in-bottom">
              <SkeletonLoader type="card" />
            </div>
          )}

          {currentReview && (
            <>
              <ReviewDisplay
                review={currentReview}
                language={currentLanguage}
                codeReview={currentCodeReview || undefined}
                sessionId={sessionId || undefined}
              />
              <FollowUpInput
                onSubmit={handleAskFollowUp}
                isLoading={isAskingFollowUp}
              />
            </>
          )}
        </>
      );
    }

    if (reviewMode === 'diff') {
      return (
        <>
          <DiffInput onSubmit={handleSubmitDiff} isLoading={isLoading} />

          {isLoading && !diffReview && (
            <div className="animate-slide-in-bottom">
              <SkeletonLoader type="card" />
            </div>
          )}

          {parsedDiff && (
            <DiffViewer parsedDiff={parsedDiff} />
          )}

          {diffReview && (
            <DiffReviewDisplay review={diffReview} />
          )}
        </>
      );
    }

    if (reviewMode === 'github') {
      return (
        <>
          <GitHubPRInput onSubmit={handleSubmitPR} isLoading={isLoading} prInfo={prInfo} />

          {isLoading && !diffReview && (
            <div className="animate-slide-in-bottom">
              <SkeletonLoader type="card" />
            </div>
          )}

          {parsedDiff && (
            <DiffViewer parsedDiff={parsedDiff} />
          )}

          {diffReview && (
            <DiffReviewDisplay review={diffReview} prInfo={prInfo} />
          )}
        </>
      );
    }

    return null;
  };

  return (
    <div className="min-h-screen bg-background relative overflow-hidden">
      {/* React Bits-inspired background effects */}
      <BackgroundGrid />
      <div className="fixed inset-0 -z-10">
        <div className="absolute inset-0 bg-gradient-to-br from-background via-secondary/20 to-background animate-gradient opacity-50" />
        <div className="absolute top-0 left-1/4 w-96 h-96 bg-foreground/5 rounded-full blur-3xl animate-float" />
        <div className="absolute bottom-0 right-1/4 w-96 h-96 bg-foreground/5 rounded-full blur-3xl animate-float-reverse" />
      </div>

      <div className="container mx-auto max-w-7xl px-6 lg:px-8 py-8 lg:py-12 relative z-10">
        <header className="mb-8">
          <div className="flex items-start justify-between">
            <div>
              <TextReveal>
                <h1 className="text-3xl lg:text-4xl font-bold mb-3 tracking-tight gradient-text">
                  AI Code Review Assistant
                </h1>
              </TextReveal>
              <TextReveal delay={200}>
                <p className="text-sm text-muted-foreground">
                  Get instant, AI-powered code reviews with detailed feedback
                </p>
              </TextReveal>
            </div>
            <div className="flex items-center gap-2">
              <Button
                variant={showAnalytics ? 'default' : 'ghost'}
                size="icon"
                onClick={() => setShowAnalytics(!showAnalytics)}
                className="h-9 w-9 rounded-full"
                title="Analytics Dashboard"
              >
                <BarChart3 className="h-4 w-4" />
              </Button>
              <ThemeToggle />
              <AuthUI sessionId={sessionId} />
            </div>
          </div>

          {!showAnalytics && (
            <Tabs value={reviewMode} onValueChange={(v) => setReviewMode(v as ReviewMode)} className="mt-6">
              <TabsList className="grid w-full max-w-md grid-cols-3">
                <TabsTrigger value="code" className="gap-2">
                  <Code className="h-4 w-4" />
                  Code
                </TabsTrigger>
                <TabsTrigger value="diff" className="gap-2">
                  <GitBranch className="h-4 w-4" />
                  Diff
                </TabsTrigger>
                <TabsTrigger value="github" className="gap-2">
                  <Github className="h-4 w-4" />
                  GitHub PR
                </TabsTrigger>
              </TabsList>
            </Tabs>
          )}
        </header>

        {showAnalytics ? (
          <AnalyticsDashboard
            sessionId={sessionId}
            onClose={() => setShowAnalytics(false)}
          />
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
            {/* Main Content */}
            <div className="lg:col-span-2 space-y-8">
              {renderMainContent()}
            </div>

            {/* Sidebar */}
            <div className="lg:col-span-1">
              <ConversationHistory
                reviews={reviews}
                onSelectReview={handleSelectReview}
                onClearHistory={handleClearHistory}
              />
            </div>
          </div>
        )}
      </div>
      <Toaster />
    </div>
  );
}

// Wrap the entire app with AuthProvider
function AppWithAuth() {
  return (
    <AuthProvider>
      <App />
    </AuthProvider>
  );
}

export default AppWithAuth;
