import { useEffect, useState } from 'react';

interface ScoreCounterProps {
  score: number;
  maxScore?: number;
  duration?: number;
  className?: string;
}

export function ScoreCounter({ 
  score, 
  maxScore = 10, 
  duration = 800,
  className = '' 
}: ScoreCounterProps) {
  const [displayScore, setDisplayScore] = useState(0);

  useEffect(() => {
    if (score === 0) {
      setDisplayScore(0);
      return;
    }

    const startTime = Date.now();
    const startScore = 0;
    const endScore = score;

    const animate = () => {
      const elapsed = Date.now() - startTime;
      const progress = Math.min(elapsed / duration, 1);
      
      // Easing function (ease-out cubic)
      const easeOutCubic = 1 - Math.pow(1 - progress, 3);
      const currentScore = Math.round(startScore + (endScore - startScore) * easeOutCubic);
      
      setDisplayScore(currentScore);

      if (progress < 1) {
        requestAnimationFrame(animate);
      } else {
        setDisplayScore(endScore);
      }
    };

    requestAnimationFrame(animate);
  }, [score, duration]);

  const getScoreColor = (score: number) => {
    if (score >= 8) return 'text-foreground';
    if (score >= 6) return 'text-muted-foreground';
    return 'text-destructive';
  };

  return (
    <span className={`text-3xl font-bold leading-tight ${getScoreColor(score)} ${className}`}>
      {displayScore}/{maxScore}
    </span>
  );
}
