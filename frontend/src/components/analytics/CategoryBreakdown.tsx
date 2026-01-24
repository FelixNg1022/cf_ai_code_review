import { useMemo } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';

interface CategoryBreakdownProps {
  data: Record<string, { total: number; critical: number; warning: number; info: number }>;
}

const categoryLabels: Record<string, string> = {
  security: 'Security',
  performance: 'Performance',
  quality: 'Quality',
  bestPractices: 'Best Practices',
  bugs: 'Bugs',
};

export function CategoryBreakdown({ data }: CategoryBreakdownProps) {
  const categories = useMemo(() => {
    return Object.entries(data)
      .map(([key, value]) => ({
        name: categoryLabels[key] || key,
        key,
        ...value,
      }))
      .sort((a, b) => b.total - a.total);
  }, [data]);

  const totalIssues = useMemo(() => {
    return categories.reduce((sum, cat) => sum + cat.total, 0);
  }, [categories]);

  if (totalIssues === 0) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="text-lg">Issues by Category</CardTitle>
        </CardHeader>
        <CardContent className="h-48 flex items-center justify-center">
          <p className="text-sm text-muted-foreground">No issues found yet</p>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-lg">Issues by Category</CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        {categories.map((category, index) => (
          <div
            key={category.key}
            className="animate-fade-in"
            style={{ animationDelay: `${index * 100}ms` }}
          >
            <div className="flex items-center justify-between mb-1">
              <span className="text-sm font-medium">{category.name}</span>
              <span className="text-sm text-muted-foreground">{category.total}</span>
            </div>
            <div className="flex gap-0.5 h-2 rounded overflow-hidden bg-secondary">
              {category.critical > 0 && (
                <div
                  className="bg-red-500 dark:bg-red-600 transition-all"
                  style={{ width: `${(category.critical / category.total) * 100}%` }}
                  title={`Critical: ${category.critical}`}
                />
              )}
              {category.warning > 0 && (
                <div
                  className="bg-yellow-500 dark:bg-yellow-600 transition-all"
                  style={{ width: `${(category.warning / category.total) * 100}%` }}
                  title={`Warning: ${category.warning}`}
                />
              )}
              {category.info > 0 && (
                <div
                  className="bg-blue-500 dark:bg-blue-600 transition-all"
                  style={{ width: `${(category.info / category.total) * 100}%` }}
                  title={`Info: ${category.info}`}
                />
              )}
            </div>
            <div className="flex gap-2 mt-1">
              {category.critical > 0 && (
                <Badge variant="destructive" className="text-xs h-5">
                  {category.critical} critical
                </Badge>
              )}
              {category.warning > 0 && (
                <Badge variant="secondary" className="text-xs h-5 bg-yellow-100 dark:bg-yellow-900 text-yellow-800 dark:text-yellow-200">
                  {category.warning} warning
                </Badge>
              )}
              {category.info > 0 && (
                <Badge variant="secondary" className="text-xs h-5 bg-blue-100 dark:bg-blue-900 text-blue-800 dark:text-blue-200">
                  {category.info} info
                </Badge>
              )}
            </div>
          </div>
        ))}
      </CardContent>
    </Card>
  );
}
