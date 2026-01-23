import { useState, useMemo } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import type { CodeReview } from '@/types';
import { History, Trash2, Search, X } from 'lucide-react';
import { formatDistanceToNow } from 'date-fns';
import { useScrollReveal } from '@/hooks/useScrollReveal';

interface ConversationHistoryProps {
  reviews: CodeReview[];
  onSelectReview: (review: CodeReview) => void;
  onClearHistory: () => void;
}

export function ConversationHistory({
  reviews,
  onSelectReview,
  onClearHistory,
}: ConversationHistoryProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const { ref, isVisible } = useScrollReveal({ threshold: 0.2 });

  const filteredReviews = useMemo(() => {
    if (!searchQuery.trim()) {
      return reviews;
    }

    const query = searchQuery.toLowerCase();
    return reviews.filter(
      (review) =>
        review.code.toLowerCase().includes(query) ||
        review.language.toLowerCase().includes(query) ||
        review.review.summary.toLowerCase().includes(query) ||
        review.review.score.toString().includes(query)
    );
  }, [reviews, searchQuery]);

  if (reviews.length === 0) {
    return (
      <Card 
        ref={ref}
        className={`transition-all duration-700 hover-lift ${
          isVisible ? 'animate-slide-in-right opacity-100' : 'opacity-0 translate-x-8'
        }`}
      >
        <CardHeader className="pb-4">
          <CardTitle className="flex items-center gap-2 text-xl font-semibold tracking-tight">
            <History className="h-5 w-5 text-muted-foreground animate-float" />
            <span className="gradient-text">Review History</span>
          </CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-sm text-muted-foreground text-center py-8 animate-fade-in">
            No reviews yet. Submit code to get started!
          </p>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card 
      ref={ref}
      className={`transition-all duration-700 hover-lift glow-effect ${
        isVisible ? 'animate-slide-in-right opacity-100' : 'opacity-0 translate-x-8'
      }`}
    >
      <CardHeader className="pb-4">
        <div className="flex items-center justify-between">
          <CardTitle className="flex items-center gap-2 text-xl font-semibold tracking-tight">
            <History className="h-5 w-5 text-muted-foreground animate-float" />
            <span className="gradient-text">Review History</span>
          </CardTitle>
          <Button
            variant="ghost"
            size="icon"
            onClick={onClearHistory}
            className="h-8 w-8"
          >
            <Trash2 className="h-4 w-4" />
          </Button>
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="space-y-2">
          <Label htmlFor="search" className="sr-only">
            Search reviews
          </Label>
          <div className="relative">
            <Search className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
            <Input
              id="search"
              placeholder="Search reviews..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-10 pr-10 h-11 bg-secondary placeholder:text-muted-foreground focus-visible:bg-background"
            />
            {searchQuery && (
              <Button
                variant="ghost"
                size="icon"
                className="absolute right-0 top-0 h-full w-10 hover:bg-transparent"
                onClick={() => setSearchQuery('')}
              >
                <X className="h-4 w-4" />
              </Button>
            )}
          </div>
        </div>
        <ScrollArea className="h-[600px]">
          <div className="space-y-2 pr-4">
            {filteredReviews.length === 0 ? (
              <p className="text-sm text-muted-foreground text-center py-8 animate-fade-in">
                No reviews match your search.
              </p>
            ) : (
              filteredReviews.map((review, index) => (
                <Button
                  key={review.id}
                  variant="outline"
                  className={`w-full justify-start h-auto p-4 text-left transition-all duration-300 hover:bg-accent hover:shadow-md hover:-translate-y-0.5 hover:scale-[1.02] group ${
                    isVisible ? 'animate-slide-in-right' : 'opacity-0'
                  }`}
                  style={{ 
                    animationDelay: `${index * 30}ms`
                  }}
                  onClick={() => onSelectReview(review)}
                >
                  <div className="flex flex-col gap-2 w-full">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-medium text-muted-foreground">
                        {formatDistanceToNow(new Date(review.timestamp), {
                          addSuffix: true,
                        })}
                      </span>
                      <Badge variant="secondary" className="text-xs">
                        {review.language}
                      </Badge>
                    </div>
                    <div className="flex items-center gap-2 mt-1">
                      <span className="text-xs font-medium">
                        Score: {review.review.score}/10
                      </span>
                      <span className="text-xs text-muted-foreground/50">•</span>
                      <span className="text-xs text-muted-foreground truncate">
                        {review.code.substring(0, 50)}...
                      </span>
                    </div>
                  </div>
                </Button>
              ))
            )}
          </div>
        </ScrollArea>
      </CardContent>
    </Card>
  );
}
