import { useMemo } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';

interface ScoreChartProps {
  data: { date: string; count: number; avgScore: number }[];
}

export function ScoreChart({ data }: ScoreChartProps) {
  const chartData = useMemo(() => {
    if (data.length === 0) return [];

    const maxScore = 10;
    const maxCount = Math.max(...data.map((d) => d.count), 1);

    return data.map((item) => ({
      ...item,
      scoreHeight: (item.avgScore / maxScore) * 100,
      countHeight: (item.count / maxCount) * 100,
      displayDate: new Date(item.date).toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
    }));
  }, [data]);

  if (chartData.length === 0) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="text-lg">Reviews Over Time</CardTitle>
        </CardHeader>
        <CardContent className="h-48 flex items-center justify-center">
          <p className="text-sm text-muted-foreground">No data available yet</p>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-lg">Reviews Over Time</CardTitle>
      </CardHeader>
      <CardContent>
        <div className="flex items-end justify-between gap-1 h-32">
          {chartData.map((item, index) => (
            <div
              key={item.date}
              className="flex-1 flex flex-col items-center gap-1 group"
              style={{ animationDelay: `${index * 50}ms` }}
            >
              <div className="relative w-full flex justify-center">
                <div
                  className="w-full max-w-8 bg-primary/20 rounded-t transition-all duration-300 group-hover:bg-primary/40"
                  style={{ height: `${item.scoreHeight}%`, minHeight: '4px' }}
                >
                  <div className="absolute -top-6 left-1/2 -translate-x-1/2 opacity-0 group-hover:opacity-100 transition-opacity bg-popover text-popover-foreground text-xs px-2 py-1 rounded shadow-lg whitespace-nowrap z-10">
                    Score: {item.avgScore} ({item.count} reviews)
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
        <div className="flex justify-between mt-2 text-xs text-muted-foreground">
          {chartData.length > 0 && (
            <>
              <span>{chartData[0].displayDate}</span>
              {chartData.length > 1 && <span>{chartData[chartData.length - 1].displayDate}</span>}
            </>
          )}
        </div>
        <div className="flex items-center gap-4 mt-4 text-xs text-muted-foreground">
          <div className="flex items-center gap-1">
            <div className="w-3 h-3 bg-primary/20 rounded" />
            <span>Avg Score (height = score/10)</span>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
