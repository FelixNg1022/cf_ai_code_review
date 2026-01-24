import { FileCode, TrendingUp, AlertTriangle, CheckCircle2, RefreshCw } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { StatCard } from '@/components/analytics/StatCard';
import { ScoreChart } from '@/components/analytics/ScoreChart';
import { CategoryBreakdown } from '@/components/analytics/CategoryBreakdown';
import { useAnalytics } from '@/hooks/useAnalytics';
import { SkeletonLoader } from '@/components/SkeletonLoader';

interface AnalyticsDashboardProps {
  sessionId: string | null;
  onClose: () => void;
}

export function AnalyticsDashboard({ sessionId, onClose }: AnalyticsDashboardProps) {
  const { analytics, isLoading, error, refetch } = useAnalytics(sessionId);

  if (!sessionId) {
    return (
      <Card>
        <CardContent className="py-12 text-center">
          <p className="text-muted-foreground">Start reviewing code to see analytics</p>
        </CardContent>
      </Card>
    );
  }

  if (isLoading) {
    return <SkeletonLoader type="card" />;
  }

  if (error) {
    return (
      <Card>
        <CardContent className="py-12 text-center">
          <p className="text-muted-foreground mb-4">{error}</p>
          <Button variant="outline" onClick={refetch}>
            Try Again
          </Button>
        </CardContent>
      </Card>
    );
  }

  if (!analytics || analytics.totalReviews === 0) {
    return (
      <Card>
        <CardContent className="py-12 text-center">
          <p className="text-muted-foreground">No reviews yet. Submit code to see analytics.</p>
        </CardContent>
      </Card>
    );
  }

  // Calculate total issues
  const totalIssues = Object.values(analytics.categoryBreakdown).reduce(
    (sum, cat) => sum + cat.total,
    0
  );

  const criticalIssues = Object.values(analytics.categoryBreakdown).reduce(
    (sum, cat) => sum + cat.critical,
    0
  );

  // Get top language
  const topLanguage = Object.entries(analytics.languageStats).sort(
    (a, b) => b[1] - a[1]
  )[0];

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex items-center justify-between">
        <h2 className="text-xl font-semibold gradient-text">Analytics Dashboard</h2>
        <div className="flex gap-2">
          <Button variant="ghost" size="icon" onClick={refetch} title="Refresh">
            <RefreshCw className="h-4 w-4" />
          </Button>
          <Button variant="outline" size="sm" onClick={onClose}>
            Close
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <StatCard
          title="Total Reviews"
          value={analytics.totalReviews}
          icon={<FileCode className="h-5 w-5 text-muted-foreground" />}
        />
        <StatCard
          title="Average Score"
          value={`${analytics.averageScore}/10`}
          subtitle={analytics.averageScore >= 7 ? 'Good' : analytics.averageScore >= 5 ? 'Needs work' : 'Poor'}
          trend={analytics.averageScore >= 7 ? 'up' : analytics.averageScore >= 5 ? 'neutral' : 'down'}
          icon={<TrendingUp className="h-5 w-5 text-muted-foreground" />}
        />
        <StatCard
          title="Total Issues"
          value={totalIssues}
          subtitle={criticalIssues > 0 ? `${criticalIssues} critical` : 'No critical'}
          trend={criticalIssues > 0 ? 'down' : 'up'}
          icon={<AlertTriangle className="h-5 w-5 text-muted-foreground" />}
        />
        <StatCard
          title="Top Language"
          value={topLanguage ? topLanguage[0] : 'N/A'}
          subtitle={topLanguage ? `${topLanguage[1]} reviews` : undefined}
          icon={<CheckCircle2 className="h-5 w-5 text-muted-foreground" />}
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <ScoreChart data={analytics.reviewsOverTime} />
        <CategoryBreakdown data={analytics.categoryBreakdown} />
      </div>

      {/* Language Stats */}
      <Card>
        <CardHeader>
          <CardTitle className="text-lg">Languages Reviewed</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex flex-wrap gap-2">
            {Object.entries(analytics.languageStats)
              .sort((a, b) => b[1] - a[1])
              .map(([lang, count]) => (
                <Badge key={lang} variant="secondary" className="text-sm">
                  {lang}: {count}
                </Badge>
              ))}
          </div>
        </CardContent>
      </Card>

      {/* Score Distribution */}
      <Card>
        <CardHeader>
          <CardTitle className="text-lg">Score Distribution</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex items-end gap-2 h-24">
            {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((score) => {
              const count = analytics.scoreDistribution[score] || 0;
              const maxCount = Math.max(...Object.values(analytics.scoreDistribution), 1);
              const height = (count / maxCount) * 100;
              return (
                <div key={score} className="flex-1 flex flex-col items-center gap-1">
                  <div
                    className="w-full bg-primary/20 rounded-t hover:bg-primary/40 transition-colors"
                    style={{ height: `${height}%`, minHeight: count > 0 ? '8px' : '0' }}
                    title={`Score ${score}: ${count} reviews`}
                  />
                  <span className="text-xs text-muted-foreground">{score}</span>
                </div>
              );
            })}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
