import { Card, CardContent, CardHeader } from '@/components/ui/card';

interface SkeletonLoaderProps {
  type?: 'card' | 'text' | 'button' | 'list';
  lines?: number;
  className?: string;
}

// React Bits-inspired enhanced skeleton with wave animation
const SkeletonWave = ({ className = '' }: { className?: string }) => (
  <div className={`relative overflow-hidden ${className}`}>
    <div className="absolute inset-0 -translate-x-full animate-shimmer-fast bg-gradient-to-r from-transparent via-muted/50 to-transparent" />
    <div className="h-full w-full bg-secondary" />
  </div>
);

export function SkeletonLoader({ type = 'card', lines = 3, className = '' }: SkeletonLoaderProps) {
  if (type === 'card') {
    return (
      <Card className={`overflow-hidden ${className}`}>
        <CardHeader className="space-y-3">
          <SkeletonWave className="h-6 w-3/4 rounded-lg" />
          <SkeletonWave className="h-4 w-1/2 rounded-lg" />
        </CardHeader>
        <CardContent className="space-y-4">
          <SkeletonWave className="h-4 w-full rounded-lg" />
          <SkeletonWave className="h-4 w-5/6 rounded-lg" />
          <SkeletonWave className="h-4 w-4/6 rounded-lg" />
          <SkeletonWave className="h-12 w-full rounded-lg mt-6" />
        </CardContent>
      </Card>
    );
  }

  if (type === 'text') {
    return (
      <div className={`space-y-2 ${className}`}>
        {Array.from({ length: lines }).map((_, i) => (
          <SkeletonWave
            key={i}
            className={`h-4 rounded ${
              i === lines - 1 ? 'w-3/4' : 'w-full'
            }`}
          />
        ))}
      </div>
    );
  }

  if (type === 'button') {
    return (
      <SkeletonWave className={`h-12 w-full rounded ${className}`} />
    );
  }

  if (type === 'list') {
    return (
      <div className={`space-y-3 ${className}`}>
        {Array.from({ length: lines }).map((_, i) => (
          <SkeletonWave key={i} className="h-16 rounded" />
        ))}
      </div>
    );
  }

  return null;
}
