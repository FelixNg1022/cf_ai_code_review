import { Card, CardContent, CardHeader } from '@/components/ui/card';

interface SkeletonLoaderProps {
  type?: 'card' | 'text' | 'button' | 'list';
  lines?: number;
  className?: string;
}

export function SkeletonLoader({ type = 'card', lines = 3, className = '' }: SkeletonLoaderProps) {
  if (type === 'card') {
    return (
      <Card className={`animate-pulse overflow-hidden ${className}`}>
        <CardHeader className="space-y-3">
          <div className="h-6 w-3/4 skeleton rounded-lg" />
          <div className="h-4 w-1/2 skeleton rounded-lg" />
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="h-4 w-full skeleton rounded-lg" />
          <div className="h-4 w-5/6 skeleton rounded-lg" />
          <div className="h-4 w-4/6 skeleton rounded-lg" />
          <div className="h-12 w-full skeleton rounded-lg mt-6" />
        </CardContent>
      </Card>
    );
  }

  if (type === 'text') {
    return (
      <div className={`space-y-2 ${className}`}>
        {Array.from({ length: lines }).map((_, i) => (
          <div
            key={i}
            className={`h-4 skeleton rounded ${
              i === lines - 1 ? 'w-3/4' : 'w-full'
            }`}
          />
        ))}
      </div>
    );
  }

  if (type === 'button') {
    return (
      <div className={`h-12 w-full skeleton rounded ${className}`} />
    );
  }

  if (type === 'list') {
    return (
      <div className={`space-y-3 ${className}`}>
        {Array.from({ length: lines }).map((_, i) => (
          <div key={i} className="h-16 skeleton rounded" />
        ))}
      </div>
    );
  }

  return null;
}
