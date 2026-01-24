import type { CodeReview, AnalyticsData } from './types';

export function calculateAnalytics(reviews: CodeReview[]): AnalyticsData {
  if (reviews.length === 0) {
    return {
      totalReviews: 0,
      averageScore: 0,
      scoreDistribution: {},
      categoryBreakdown: {
        security: { total: 0, critical: 0, warning: 0, info: 0 },
        performance: { total: 0, critical: 0, warning: 0, info: 0 },
        quality: { total: 0, critical: 0, warning: 0, info: 0 },
        bestPractices: { total: 0, critical: 0, warning: 0, info: 0 },
        bugs: { total: 0, critical: 0, warning: 0, info: 0 },
      },
      languageStats: {},
      reviewsOverTime: [],
    };
  }

  // Calculate total and average score
  const totalReviews = reviews.length;
  const totalScore = reviews.reduce((sum, r) => sum + (r.review?.score || 0), 0);
  const averageScore = Math.round((totalScore / totalReviews) * 10) / 10;

  // Score distribution (1-10)
  const scoreDistribution: Record<number, number> = {};
  reviews.forEach((r) => {
    const score = r.review?.score || 0;
    scoreDistribution[score] = (scoreDistribution[score] || 0) + 1;
  });

  // Category breakdown
  const categoryBreakdown: Record<string, { total: number; critical: number; warning: number; info: number }> = {
    security: { total: 0, critical: 0, warning: 0, info: 0 },
    performance: { total: 0, critical: 0, warning: 0, info: 0 },
    quality: { total: 0, critical: 0, warning: 0, info: 0 },
    bestPractices: { total: 0, critical: 0, warning: 0, info: 0 },
    bugs: { total: 0, critical: 0, warning: 0, info: 0 },
  };

  reviews.forEach((r) => {
    if (!r.review?.categories) return;

    Object.entries(r.review.categories).forEach(([category, items]) => {
      if (!categoryBreakdown[category]) return;
      items.forEach((item) => {
        categoryBreakdown[category].total++;
        if (item.severity === 'critical') categoryBreakdown[category].critical++;
        if (item.severity === 'warning') categoryBreakdown[category].warning++;
        if (item.severity === 'info') categoryBreakdown[category].info++;
      });
    });
  });

  // Language stats
  const languageStats: Record<string, number> = {};
  reviews.forEach((r) => {
    const lang = r.language || 'unknown';
    languageStats[lang] = (languageStats[lang] || 0) + 1;
  });

  // Reviews over time (group by date)
  const reviewsByDate: Record<string, { count: number; totalScore: number }> = {};
  reviews.forEach((r) => {
    const date = r.timestamp.split('T')[0]; // YYYY-MM-DD
    if (!reviewsByDate[date]) {
      reviewsByDate[date] = { count: 0, totalScore: 0 };
    }
    reviewsByDate[date].count++;
    reviewsByDate[date].totalScore += r.review?.score || 0;
  });

  const reviewsOverTime = Object.entries(reviewsByDate)
    .map(([date, data]) => ({
      date,
      count: data.count,
      avgScore: Math.round((data.totalScore / data.count) * 10) / 10,
    }))
    .sort((a, b) => a.date.localeCompare(b.date))
    .slice(-30); // Last 30 days

  return {
    totalReviews,
    averageScore,
    scoreDistribution,
    categoryBreakdown,
    languageStats,
    reviewsOverTime,
  };
}
