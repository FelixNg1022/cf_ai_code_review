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
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <History className="h-5 w-5" />
            Review History
          </CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-sm text-muted-foreground text-center py-4">
            No reviews yet. Submit code to get started!
          </p>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between">
          <CardTitle className="flex items-center gap-2">
            <History className="h-5 w-5" />
            Review History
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
            <Search className="absolute left-2 top-2.5 h-4 w-4 text-muted-foreground" />
            <Input
              id="search"
              placeholder="Search reviews..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-8"
            />
            {searchQuery && (
              <Button
                variant="ghost"
                size="icon"
                className="absolute right-0 top-0 h-full w-8"
                onClick={() => setSearchQuery('')}
              >
                <X className="h-4 w-4" />
              </Button>
            )}
          </div>
        </div>
        <ScrollArea className="h-[600px]">
          <div className="space-y-2">
            {filteredReviews.length === 0 ? (
              <p className="text-sm text-muted-foreground text-center py-4">
                No reviews match your search.
              </p>
            ) : (
              filteredReviews.map((review) => (
                <Button
                  key={review.id}
                  variant="outline"
                  className="w-full justify-start h-auto p-3 text-left"
                  onClick={() => onSelectReview(review)}
                >
                  <div className="flex flex-col gap-1 w-full">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-medium">
                        {formatDistanceToNow(new Date(review.timestamp), {
                          addSuffix: true,
                        })}
                      </span>
                      <Badge variant="secondary">{review.language}</Badge>
                    </div>
                    <div className="flex items-center gap-2 mt-1">
                      <span className="text-xs text-muted-foreground">
                        Score: {review.review.score}/10
                      </span>
                      <span className="text-xs text-muted-foreground">•</span>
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
