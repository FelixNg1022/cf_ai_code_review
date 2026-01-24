import { useState, useEffect } from 'react';
import { ArrowLeft, Clock, Code } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { ReviewDisplay } from '@/components/ReviewDisplay';
import { SkeletonLoader } from '@/components/SkeletonLoader';
import { getSharedReview } from '@/lib/api';
import type { SharedReview } from '@/types';

interface SharedReviewPageProps {
  shortId: string;
  onBack: () => void;
}

export function SharedReviewPage({ shortId, onBack }: SharedReviewPageProps) {
  const [sharedReview, setSharedReview] = useState<SharedReview | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const fetchSharedReview = async () => {
      setIsLoading(true);
      setError(null);
      try {
        const data = await getSharedReview(shortId);
        setSharedReview(data);
      } catch (err: any) {
        setError(err.message || 'Failed to load shared review');
      } finally {
        setIsLoading(false);
      }
    };

    fetchSharedReview();
  }, [shortId]);

  if (isLoading) {
    return (
      <div className="space-y-6">
        <Button variant="ghost" onClick={onBack} className="gap-2">
          <ArrowLeft className="h-4 w-4" />
          Back to App
        </Button>
        <SkeletonLoader type="card" />
      </div>
    );
  }

  if (error || !sharedReview) {
    return (
      <div className="space-y-6">
        <Button variant="ghost" onClick={onBack} className="gap-2">
          <ArrowLeft className="h-4 w-4" />
          Back to App
        </Button>
        <Card>
          <CardContent className="py-12 text-center">
            <p className="text-muted-foreground">{error || 'Review not found'}</p>
            <p className="text-sm text-muted-foreground mt-2">
              This shared review may have expired or been removed.
            </p>
          </CardContent>
        </Card>
      </div>
    );
  }

  const { codeReview } = sharedReview;

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex items-center justify-between">
        <Button variant="ghost" onClick={onBack} className="gap-2">
          <ArrowLeft className="h-4 w-4" />
          Back to App
        </Button>
        <Badge variant="secondary" className="gap-1">
          <Clock className="h-3 w-3" />
          Shared Review
        </Badge>
      </div>

      <Card className="mb-6">
        <CardHeader className="pb-4">
          <CardTitle className="text-lg flex items-center gap-2">
            <Code className="h-5 w-5" />
            Original Code
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex items-center gap-2 mb-3">
            <Badge variant="outline">{codeReview.language}</Badge>
            <span className="text-xs text-muted-foreground">
              Reviewed on {new Date(codeReview.timestamp).toLocaleDateString()}
            </span>
          </div>
          <pre className="p-4 bg-secondary rounded-lg text-sm overflow-x-auto max-h-48">
            <code>{codeReview.code}</code>
          </pre>
        </CardContent>
      </Card>

      <ReviewDisplay
        review={codeReview.review}
        language={codeReview.language}
      />

      {codeReview.followups && codeReview.followups.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="text-lg">Follow-up Questions</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            {codeReview.followups.map((followup) => (
              <div key={followup.id} className="border-l-2 border-muted pl-4">
                <p className="font-medium text-sm">{followup.question}</p>
                <p className="text-sm text-muted-foreground mt-2">{followup.answer}</p>
              </div>
            ))}
          </CardContent>
        </Card>
      )}
    </div>
  );
}
