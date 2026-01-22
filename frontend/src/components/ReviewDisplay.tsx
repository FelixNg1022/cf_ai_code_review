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
import { vscDarkPlus } from 'react-syntax-highlighter/dist/esm/styles/prism';
import type { CodeReview, ReviewResult } from '@/types';
import { AlertTriangle, Info, CheckCircle2, Bug, Download, FileText } from 'lucide-react';
import { exportReviewAsMarkdown, exportReviewAsJSON, downloadMarkdown } from '@/lib/export';

interface ReviewDisplayProps {
  review: ReviewResult;
  language: string;
  codeReview?: CodeReview; // Full review object for export
}

const severityConfig = {
  critical: {
    icon: AlertTriangle,
    variant: 'destructive' as const,
    color: 'text-red-500',
  },
  warning: {
    icon: AlertTriangle,
    variant: 'secondary' as const,
    color: 'text-yellow-500',
  },
  info: {
    icon: Info,
    variant: 'secondary' as const,
    color: 'text-blue-500',
  },
};

export function ReviewDisplay({ review, language, codeReview }: ReviewDisplayProps) {
  const getScoreColor = (score: number) => {
    if (score >= 8) return 'text-green-500';
    if (score >= 6) return 'text-yellow-500';
    return 'text-red-500';
  };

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
        <div className="text-center py-8 text-muted-foreground">
          <CheckCircle2 className="h-12 w-12 mx-auto mb-2 text-green-500" />
          <p>No issues found in this category!</p>
        </div>
      );
    }

    return (
      <Accordion type="single" collapsible className="w-full">
        {items.map((item, index) => {
          const config = severityConfig[item.severity];
          const Icon = config.icon;
          return (
            <AccordionItem key={index} value={`item-${index}`}>
              <AccordionTrigger>
                <div className="flex items-center gap-2">
                  <Icon className={`h-4 w-4 ${config.color}`} />
                  <span className="font-medium">{item.title}</span>
                  <Badge variant={config.variant}>{item.severity}</Badge>
                  {item.line && (
                    <Badge variant="outline">Line {item.line}</Badge>
                  )}
                </div>
              </AccordionTrigger>
              <AccordionContent>
                <div className="space-y-3">
                  <p className="text-sm">{item.description}</p>
                  {item.suggestion && (
                    <Alert>
                      <AlertTitle>Suggestion</AlertTitle>
                      <AlertDescription>{item.suggestion}</AlertDescription>
                    </Alert>
                  )}
                  {item.codeExample && (
                    <div>
                      <p className="text-sm font-medium mb-2">Example fix:</p>
                      <SyntaxHighlighter
                        language={language}
                        style={vscDarkPlus}
                        customStyle={{
                          borderRadius: '0.5rem',
                          fontSize: '0.875rem',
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
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between">
          <CardTitle>Review Results</CardTitle>
          <div className="flex items-center gap-2">
            <span className="text-sm text-muted-foreground">Score:</span>
            <span className={`text-2xl font-bold ${getScoreColor(review.score)}`}>
              {review.score}/10
            </span>
          </div>
        </div>
        <div className="flex items-center justify-between mt-2">
          {review.summary && (
            <p className="text-sm text-muted-foreground flex-1">{review.summary}</p>
          )}
          {codeReview && (
            <div className="flex gap-2 ml-4">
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
          <TabsList className="grid w-full grid-cols-5">
            <TabsTrigger value="security">
              Security ({review.categories.security.length})
            </TabsTrigger>
            <TabsTrigger value="performance">
              Performance ({review.categories.performance.length})
            </TabsTrigger>
            <TabsTrigger value="quality">
              Quality ({review.categories.quality.length})
            </TabsTrigger>
            <TabsTrigger value="bestPractices">
              Best Practices ({review.categories.bestPractices.length})
            </TabsTrigger>
            <TabsTrigger value="bugs">
              Bugs ({review.categories.bugs.length})
            </TabsTrigger>
          </TabsList>
          <TabsContent value="security" className="mt-4">
            {renderCategory('Security Issues', review.categories.security, <AlertTriangle />)}
          </TabsContent>
          <TabsContent value="performance" className="mt-4">
            {renderCategory('Performance Issues', review.categories.performance, <AlertTriangle />)}
          </TabsContent>
          <TabsContent value="quality" className="mt-4">
            {renderCategory('Code Quality', review.categories.quality, <Info />)}
          </TabsContent>
          <TabsContent value="bestPractices" className="mt-4">
            {renderCategory('Best Practices', review.categories.bestPractices, <CheckCircle2 />)}
          </TabsContent>
          <TabsContent value="bugs" className="mt-4">
            {renderCategory('Potential Bugs', review.categories.bugs, <Bug />)}
          </TabsContent>
        </Tabs>
      </CardContent>
    </Card>
  );
}
