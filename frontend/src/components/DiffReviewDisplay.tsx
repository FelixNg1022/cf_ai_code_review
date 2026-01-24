import { useState } from 'react';
import { ChevronDown, AlertTriangle, Info, CheckCircle2, FileCode, Lightbulb, Send, ExternalLink, CheckCircle, Loader2, Github, Lock } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '@/components/ui/collapsible';
import { Separator } from '@/components/ui/separator';
import { ScoreCounter } from '@/components/ScoreCounter';
import { cn } from '@/lib/utils';
import { useScrollReveal } from '@/hooks/useScrollReveal';
import { useAuth } from '@/hooks/useAuth';
import { postReviewToGitHub } from '@/lib/api';
import { useToast } from '@/components/ui/use-toast';
import type { DiffReviewResult, GitHubPR } from '@/types';

interface DiffReviewDisplayProps {
  review: DiffReviewResult;
  prInfo?: GitHubPR | null;
}

const severityConfig = {
  critical: {
    icon: AlertTriangle,
    color: 'text-red-600 dark:text-red-400',
    bgColor: 'bg-red-50 dark:bg-red-950/50',
    badgeVariant: 'destructive' as const,
  },
  warning: {
    icon: AlertTriangle,
    color: 'text-yellow-600 dark:text-yellow-400',
    bgColor: 'bg-yellow-50 dark:bg-yellow-950/50',
    badgeVariant: 'secondary' as const,
  },
  info: {
    icon: Info,
    color: 'text-blue-600 dark:text-blue-400',
    bgColor: 'bg-blue-50 dark:bg-blue-950/50',
    badgeVariant: 'secondary' as const,
  },
};

export function DiffReviewDisplay({ review, prInfo }: DiffReviewDisplayProps) {
  const { ref, isVisible } = useScrollReveal({ threshold: 0.2 });
  const [expandedFiles, setExpandedFiles] = useState<Set<string>>(
    new Set(review.fileReviews.map((f) => f.path))
  );
  const [isPostingReview, setIsPostingReview] = useState(false);
  const [postedCommentUrl, setPostedCommentUrl] = useState<string | null>(null);
  const { isAuthenticated, login } = useAuth();
  const { toast } = useToast();

  const toggleFile = (path: string) => {
    setExpandedFiles((prev) => {
      const newSet = new Set(prev);
      if (newSet.has(path)) {
        newSet.delete(path);
      } else {
        newSet.add(path);
      }
      return newSet;
    });
  };

  const handlePostReviewToGitHub = async () => {
    if (!prInfo) return;

    setIsPostingReview(true);
    try {
      const comment = formatReviewAsMarkdown(review);
      const result = await postReviewToGitHub(prInfo.url, comment);

      setPostedCommentUrl(result.commentUrl);
      toast({
        title: 'Review Posted',
        description: 'Your review has been posted to GitHub.',
      });
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : 'Could not post review to GitHub.';
      toast({
        title: 'Failed to Post Review',
        description: message,
        variant: 'destructive',
      });
    } finally {
      setIsPostingReview(false);
    }
  };

  const totalIssues = review.fileReviews.reduce((sum, fr) => sum + fr.issues.length, 0);
  const criticalCount = review.fileReviews.reduce(
    (sum, fr) => sum + fr.issues.filter((i) => i.severity === 'critical').length,
    0
  );

  return (
    <Card
      ref={ref}
      className={cn(
        "transition-all duration-700 hover-lift",
        isVisible ? "animate-scale-in-bounce opacity-100" : "opacity-0 scale-95"
      )}
    >
      <CardHeader className="pb-6">
        <div className="flex items-start justify-between mb-4">
          <CardTitle className="text-2xl font-semibold tracking-tight gradient-text">
            Diff Review Results
          </CardTitle>
          <div className="flex items-center gap-3 animate-float">
            <span className="text-sm text-muted-foreground">Score:</span>
            <div className="relative">
              <ScoreCounter score={review.score} />
              <div className="absolute inset-0 bg-foreground/5 rounded blur-xl -z-10 animate-glow" />
            </div>
          </div>
        </div>

        <p className="text-sm text-muted-foreground">{review.summary}</p>

        <div className="flex items-center gap-3 mt-3">
          <Badge variant="outline">{totalIssues} issue(s)</Badge>
          {criticalCount > 0 && (
            <Badge variant="destructive">{criticalCount} critical</Badge>
          )}
          {totalIssues === 0 && (
            <Badge className="bg-green-100 text-green-700 dark:bg-green-900 dark:text-green-300">
              <CheckCircle2 className="mr-1 size-3" />
              Clean
            </Badge>
          )}
        </div>

        {/* Post to GitHub section - only show for PR reviews */}
        {prInfo && (
          <>
            <Separator className="mt-4" />
            <div className="pt-4">
              {isAuthenticated ? (
                postedCommentUrl ? (
                  <Button asChild className="w-full gap-2 bg-green-600 hover:bg-green-700">
                    <a href={postedCommentUrl} target="_blank" rel="noopener noreferrer">
                      <CheckCircle className="size-4" />
                      View Comment on GitHub
                      <ExternalLink className="size-3.5" />
                    </a>
                  </Button>
                ) : (
                  <Button
                    variant="outline"
                    className="w-full gap-2"
                    onClick={handlePostReviewToGitHub}
                    disabled={isPostingReview}
                  >
                    {isPostingReview ? (
                      <>
                        <Loader2 className="size-4 animate-spin" />
                        Posting to GitHub...
                      </>
                    ) : (
                      <>
                        <Send className="size-4" />
                        Post Review to GitHub
                      </>
                    )}
                  </Button>
                )
              ) : (
                <Button
                  variant="outline"
                  className="w-full gap-2 border-dashed"
                  onClick={() => login()}
                >
                  <Github className="size-4" />
                  <Lock className="size-3" />
                  Sign in to post this review to GitHub
                </Button>
              )}
            </div>
          </>
        )}
      </CardHeader>

      <CardContent className="space-y-4">
        {/* File Reviews */}
        {review.fileReviews.map((fileReview) => (
          <Collapsible
            key={fileReview.path}
            open={expandedFiles.has(fileReview.path)}
            onOpenChange={() => toggleFile(fileReview.path)}
            className="rounded-lg border"
          >
            <CollapsibleTrigger asChild>
              <button className="flex w-full items-center gap-2 rounded-t-lg bg-secondary/30 p-3 text-left transition-colors hover:bg-secondary/50">
                <ChevronDown
                  className={cn(
                    "size-4 transition-transform",
                    !expandedFiles.has(fileReview.path) && "-rotate-90"
                  )}
                />
                <FileCode className="size-4" />
                <span className="flex-1 truncate font-mono text-sm">{fileReview.path}</span>
                <Badge variant="outline" className="text-xs">
                  {fileReview.issues.length} issue(s)
                </Badge>
              </button>
            </CollapsibleTrigger>
            <CollapsibleContent>
              <div className="space-y-4 p-4">
                {fileReview.issues.length === 0 ? (
                  <div className="py-4 text-center text-sm text-muted-foreground">
                    <CheckCircle2 className="mx-auto mb-2 size-8 text-green-500" />
                    No issues found in this file
                  </div>
                ) : (
                  fileReview.issues.map((issue, idx) => {
                    const config = severityConfig[issue.severity];
                    const Icon = config.icon;

                    return (
                      <Alert key={idx} className={config.bgColor}>
                        <Icon className={cn("size-4", config.color)} />
                        <AlertTitle className="flex flex-wrap items-center gap-2">
                          {issue.title}
                          <Badge variant={config.badgeVariant} className="text-xs">
                            {issue.severity}
                          </Badge>
                          {issue.line && (
                            <Badge variant="outline" className="text-xs">
                              Line {issue.line}
                            </Badge>
                          )}
                        </AlertTitle>
                        <AlertDescription className="mt-2 space-y-2">
                          <p className="text-sm">{issue.description}</p>
                          {issue.suggestion && (
                            <div className="mt-2 rounded bg-background/50 p-2 text-sm">
                              <span className="font-medium">Suggestion: </span>
                              {issue.suggestion}
                            </div>
                          )}
                          {issue.codeExample && (
                            <pre className="mt-2 overflow-x-auto rounded bg-background p-2 font-mono text-xs">
                              {issue.codeExample}
                            </pre>
                          )}
                        </AlertDescription>
                      </Alert>
                    );
                  })
                )}

                {fileReview.suggestions.length > 0 && (
                  <>
                    <Separator />
                    <div>
                      <h4 className="mb-2 flex items-center gap-2 text-sm font-medium">
                        <Lightbulb className="size-4" />
                        Suggestions
                      </h4>
                      <ul className="list-inside list-disc space-y-1 text-sm text-muted-foreground">
                        {fileReview.suggestions.map((suggestion, idx) => (
                          <li key={idx}>{suggestion}</li>
                        ))}
                      </ul>
                    </div>
                  </>
                )}
              </div>
            </CollapsibleContent>
          </Collapsible>
        ))}

        {/* Overall Suggestions */}
        {review.overallSuggestions.length > 0 && (
          <Card className="bg-secondary/30">
            <CardHeader className="pb-2">
              <CardTitle className="flex items-center gap-2 text-base">
                <Lightbulb className="size-4" />
                Overall Suggestions
              </CardTitle>
            </CardHeader>
            <CardContent>
              <ul className="list-inside list-disc space-y-1 text-sm text-muted-foreground">
                {review.overallSuggestions.map((suggestion, idx) => (
                  <li key={idx}>{suggestion}</li>
                ))}
              </ul>
            </CardContent>
          </Card>
        )}
      </CardContent>
    </Card>
  );
}

// Helper function to format review as markdown for GitHub comment
function formatReviewAsMarkdown(review: DiffReviewResult): string {
  const lines: string[] = [];

  lines.push('## 🤖 AI Code Review');
  lines.push('');
  lines.push(`**Score: ${review.score}/10**`);
  lines.push('');
  lines.push('### Summary');
  lines.push(review.summary);
  lines.push('');

  if (review.fileReviews.length > 0) {
    lines.push('### File Reviews');
    lines.push('');

    for (const fileReview of review.fileReviews) {
      if (fileReview.issues.length === 0 && fileReview.suggestions.length === 0) continue;

      lines.push(`#### \`${fileReview.path}\``);

      if (fileReview.issues.length > 0) {
        for (const issue of fileReview.issues) {
          const severityIcon =
            issue.severity === 'critical' ? '🔴' : issue.severity === 'warning' ? '🟡' : '🔵';
          lines.push(`- ${severityIcon} **${issue.title}**: ${issue.description}`);
          if (issue.suggestion) {
            lines.push(`  - 💡 Suggestion: ${issue.suggestion}`);
          }
        }
      }

      if (fileReview.suggestions.length > 0) {
        lines.push('');
        lines.push('**Suggestions:**');
        for (const suggestion of fileReview.suggestions) {
          lines.push(`- ${suggestion}`);
        }
      }

      lines.push('');
    }
  }

  if (review.overallSuggestions.length > 0) {
    lines.push('### Overall Suggestions');
    for (const suggestion of review.overallSuggestions) {
      lines.push(`- ${suggestion}`);
    }
    lines.push('');
  }

  lines.push('---');
  lines.push('*Generated by [AI Code Review Assistant](https://github.com)*');

  return lines.join('\n');
}
