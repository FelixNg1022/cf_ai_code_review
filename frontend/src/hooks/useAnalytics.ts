import { useState, useEffect, useCallback, useRef } from 'react';
import { getAnalytics } from '@/lib/api';
import type { AnalyticsData } from '@/types';

export function useAnalytics(sessionId: string | null) {
  const [analytics, setAnalytics] = useState<AnalyticsData | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const lastFetchRef = useRef<number>(0);

  const fetchAnalytics = useCallback(async () => {
    if (!sessionId) {
      setAnalytics(null);
      return;
    }

    setIsLoading(true);
    setError(null);
    try {
      const data = await getAnalytics(sessionId);
      setAnalytics(data);
      lastFetchRef.current = Date.now();
    } catch (err: any) {
      setError(err.message || 'Failed to load analytics');
      setAnalytics(null);
    } finally {
      setIsLoading(false);
    }
  }, [sessionId]);

  // Fetch on mount and when sessionId changes
  useEffect(() => {
    fetchAnalytics();
  }, [fetchAnalytics]);

  // Always refetch if data is stale (older than 5 seconds)
  useEffect(() => {
    const now = Date.now();
    if (sessionId && now - lastFetchRef.current > 5000) {
      fetchAnalytics();
    }
  }, [sessionId, fetchAnalytics]);

  return {
    analytics,
    isLoading,
    error,
    refetch: fetchAnalytics,
  };
}
