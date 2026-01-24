import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from '@/components/ui/accordion';
import { Prism as SyntaxHighlighter } from 'react-syntax-highlighter';
// @ts-ignore - style import
import { vscDarkPlus, oneLight } from 'react-syntax-highlighter/dist/esm/styles/prism';
import type { CodeReview, ReviewResult } from '@/types';
import { useTheme } from '@/hooks/useTheme';
import { AlertTriangle, Info, CheckCircle2, Bug, Download, FileText } from 'lucide-react';
import { exportReviewAsMarkdown, exportReviewAsJSON, downloadMarkdown } from '@/lib/export';
import { ScoreCounter } from '@/components/ScoreCounter';
import { ShareButton } from '@/components/ShareButton';
import { useScrollReveal } from '@/hooks/useScrollReveal';

interface ReviewDisplayProps {
  review: ReviewResult;
  language: string;
  codeReview?: CodeReview; // Full review object for export
  sessionId?: string; // For sharing functionality
}

const severityConfig = {
  critical: {
    icon: AlertTriangle,
    variant: 'destructive' as const,
    color: 'text-foreground',
    bgColor: 'bg-destructive/5',
  },
  warning: {
    icon: AlertTriangle,
    variant: 'secondary' as const,
    color: 'text-muted-foreground',
    bgColor: 'bg-muted/50',
  },
  info: {
    icon: Info,
    variant: 'secondary' as const,
    color: 'text-muted-foreground',
    bgColor: 'bg-muted/30',
  },
};

export function ReviewDisplay({ review, language, codeReview, sessionId }: ReviewDisplayProps) {
  const { ref, isVisible } = useScrollReveal({ threshold: 0.2 });
  const { isDark } = useTheme();

  const handleExportMarkdown = () => {
    if (!codeReview) return;
    const markdown = exportReviewAsMarkdown(codeReview);
    const filename = `code-review-${new Date().toISOString().split('T')[0]}.md`;
    downloadMarkdown(markdown, filename);
  };

  const handleExportJSON = () => {
    if (!codeReview) return;
    exportReviewAsJSON(codeReview);
  };

  const renderCategory = (
    _title: string,
    items: typeof review.categories.security,
    _icon: React.ReactNode
  ) => {
    if (items.length === 0) {
      return (
        <div className="text-center py-12 animate-fade-in">
          <CheckCircle2 className="h-12 w-12 mx-auto mb-3 text-foreground" />
          <p className="text-sm text-muted-foreground">No issues found in this category!</p>
        </div>
      );
    }

    return (
      <Accordion type="single" collapsible className="w-full space-y-2">
        {items.map((item, index) => {
          const config = severityConfig[item.severity];
          const Icon = config.icon;
          return (
            <AccordionItem 
              key={index} 
              value={`item-${index}`}
              className="rounded-lg overflow-hidden transition-all duration-300 hover:bg-accent hover:shadow-md hover:-translate-y-0.5"
              style={{ animationDelay: `${index * 50}ms` }}
            >
              <AccordionTrigger className="px-4 py-3 hover:no-underline group">
                <div className="flex items-center gap-3 w-full">
                  <div className={`p-2 rounded ${config.bgColor} transition-all duration-300 group-hover:scale-110 group-hover:rotate-3 group-hover:shadow-md`}>
                    <Icon className={`h-4 w-4 ${config.color} transition-transform duration-300 group-hover:scale-110`} />
                  </div>
                  <span className="font-medium text-left flex-1">{item.title}</span>
                  <Badge variant={config.variant} className="text-xs">
                    {item.severity}
                  </Badge>
                  {item.line && (
                    <Badge variant="outline" className="text-xs">
                      Line {item.line}
                    </Badge>
                  )}
                </div>
              </AccordionTrigger>
              <AccordionContent className="px-4 pb-4 animate-slide-down">
                <div className="space-y-4 pt-2">
                  <p className="text-sm leading-relaxed">{item.description}</p>
                  {item.suggestion && (
                    <Alert className="bg-accent/50">
                      <AlertTitle className="text-sm font-semibold">Suggestion</AlertTitle>
                      <AlertDescription className="text-sm mt-1">
                        {item.suggestion}
                      </AlertDescription>
                    </Alert>
                  )}
                  {item.codeExample && (
                    <div className="animate-fade-in">
                      <p className="text-xs font-medium mb-2">Example fix:</p>
                      <SyntaxHighlighter
                        language={language}
                        style={isDark ? vscDarkPlus : oneLight}
                        customStyle={{
                          borderRadius: '8px',
                          fontSize: '13px',
                          padding: '16px',
                          background: 'hsl(var(--secondary))',
                        }}
                      >
                        {item.codeExample}
                      </SyntaxHighlighter>
                    </div>
                  )}
                </div>
              </AccordionContent>
            </AccordionItem>
          );
        })}
      </Accordion>
    );
  };

  return (
    <Card 
      ref={ref}
      className={`transition-all duration-700 hover-lift glow-effect ${
        isVisible ? 'animate-scale-in-bounce opacity-100' : 'opacity-0 scale-95'
      }`}
    >
      <CardHeader className="pb-6">
        <div className="flex items-start justify-between mb-4">
          <CardTitle className="text-2xl font-semibold tracking-tight gradient-text">
            Review Results
          </CardTitle>
          <div className="flex items-center gap-3 animate-float">
            <span className="text-sm text-muted-foreground">Score:</span>
            <div className="relative">
              <ScoreCounter score={review.score} />
              <div className="absolute inset-0 bg-foreground/5 rounded blur-xl -z-10 animate-glow" />
            </div>
          </div>
        </div>
        <div className="flex items-start justify-between gap-4">
          {review.summary && (
            <p className="text-sm text-muted-foreground flex-1 animate-fade-in">
              {review.summary}
            </p>
          )}
          {codeReview && (
            <div className="flex gap-2 animate-fade-in" style={{ animationDelay: '200ms' }}>
              {sessionId && (
                <ShareButton reviewId={codeReview.id} sessionId={sessionId} />
              )}
              <Button
                variant="outline"
                size="sm"
                onClick={handleExportMarkdown}
                className="gap-2"
              >
                <FileText className="h-4 w-4" />
                Export MD
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={handleExportJSON}
                className="gap-2"
              >
                <Download className="h-4 w-4" />
                Export JSON
              </Button>
            </div>
          )}
        </div>
      </CardHeader>
      <CardContent>
        <Tabs defaultValue="security" className="w-full">
          <TabsList className="grid w-full grid-cols-5 bg-secondary/50 backdrop-blur-sm">
            <TabsTrigger 
              value="security" 
              className="text-xs transition-all duration-300 hover:scale-105 data-[state=active]:scale-105"
            >
              Security ({review.categories.security.length})
            </TabsTrigger>
            <TabsTrigger 
              value="performance" 
              className="text-xs transition-all duration-300 hover:scale-105 data-[state=active]:scale-105"
            >
              Performance ({review.categories.performance.length})
            </TabsTrigger>
            <TabsTrigger 
              value="quality" 
              className="text-xs transition-all duration-300 hover:scale-105 data-[state=active]:scale-105"
            >
              Quality ({review.categories.quality.length})
            </TabsTrigger>
            <TabsTrigger 
              value="bestPractices" 
              className="text-xs transition-all duration-300 hover:scale-105 data-[state=active]:scale-105"
            >
              Best Practices ({review.categories.bestPractices.length})
            </TabsTrigger>
            <TabsTrigger 
              value="bugs" 
              className="text-xs transition-all duration-300 hover:scale-105 data-[state=active]:scale-105"
            >
              Bugs ({review.categories.bugs.length})
            </TabsTrigger>
          </TabsList>
          <TabsContent value="security" className="mt-6 animate-fade-in">
            {renderCategory('Security Issues', review.categories.security, <AlertTriangle />)}
          </TabsContent>
          <TabsContent value="performance" className="mt-6 animate-fade-in">
            {renderCategory('Performance Issues', review.categories.performance, <AlertTriangle />)}
          </TabsContent>
          <TabsContent value="quality" className="mt-6 animate-fade-in">
            {renderCategory('Code Quality', review.categories.quality, <Info />)}
          </TabsContent>
          <TabsContent value="bestPractices" className="mt-6 animate-fade-in">
            {renderCategory('Best Practices', review.categories.bestPractices, <CheckCircle2 />)}
          </TabsContent>
          <TabsContent value="bugs" className="mt-6 animate-fade-in">
            {renderCategory('Potential Bugs', review.categories.bugs, <Bug />)}
          </TabsContent>
        </Tabs>
      </CardContent>
    </Card>
  );
}
