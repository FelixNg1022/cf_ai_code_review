import { useState, useEffect } from 'react';
import { CodeInput } from '@/components/CodeInput';
import { ReviewDisplay } from '@/components/ReviewDisplay';
import { ConversationHistory } from '@/components/ConversationHistory';
import { FollowUpInput } from '@/components/FollowUpInput';
import { SkeletonLoader } from '@/components/SkeletonLoader';
import { BackgroundGrid } from '@/components/BackgroundGrid';
import { TextReveal } from '@/components/TextReveal';
import { useToast } from '@/components/ui/use-toast';
import { submitCodeReview, askFollowUp, getSession } from '@/lib/api';
import { reviewCache } from '@/lib/cache';
import type { CodeReview, ReviewResult } from '@/types';
import { Toaster } from '@/components/ui/toaster';

function App() {
  const [sessionId, setSessionId] = useState<string | null>(null);
  const [currentReview, setCurrentReview] = useState<ReviewResult | null>(null);
  const [currentCodeReview, setCurrentCodeReview] = useState<CodeReview | null>(null);
  const [currentLanguage, setCurrentLanguage] = useState<string>('javascript');
  const [reviews, setReviews] = useState<CodeReview[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [isAskingFollowUp, setIsAskingFollowUp] = useState(false);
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
  };

  const handleClearHistory = () => {
    setReviews([]);
    setCurrentReview(null);
    localStorage.removeItem('sessionId');
    setSessionId(null);
    toast({
      title: 'History Cleared',
      description: 'All review history has been cleared.',
    });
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
        <header className="mb-12">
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
        </header>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Main Content */}
          <div className="lg:col-span-2 space-y-8">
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
                />
                <FollowUpInput
                  onSubmit={handleAskFollowUp}
                  isLoading={isAskingFollowUp}
                />
              </>
            )}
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
      </div>
      <Toaster />
    </div>
  );
}

export default App;
