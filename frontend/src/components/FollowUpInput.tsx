import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { MessageSquare } from 'lucide-react';
import { useScrollReveal } from '@/hooks/useScrollReveal';

interface FollowUpInputProps {
  onSubmit: (question: string) => void;
  isLoading: boolean;
}

export function FollowUpInput({ onSubmit, isLoading }: FollowUpInputProps) {
  const [question, setQuestion] = useState('');
  const { ref, isVisible } = useScrollReveal({ threshold: 0.2 });

  const handleSubmit = () => {
    if (question.trim()) {
      onSubmit(question);
      setQuestion('');
    }
  };

  return (
    <Card 
      ref={ref}
      className={`transition-all duration-500 hover-lift glow-effect group ${
        isVisible ? 'animate-slide-in-bottom opacity-100' : 'opacity-0'
      }`}
    >
      <CardHeader className="pb-4">
        <CardTitle className="flex items-center gap-2 text-xl font-semibold tracking-tight">
          <MessageSquare className="h-5 w-5 text-muted-foreground transition-transform duration-300 group-hover:scale-110 group-hover:rotate-12" />
          <span className="gradient-text">Ask a Follow-up Question</span>
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-6">
        <div className="space-y-2">
          <Label htmlFor="question" className="text-sm font-medium">
            Your question
          </Label>
          <Textarea
            id="question"
            value={question}
            onChange={(e) => setQuestion(e.target.value)}
            placeholder="e.g., Can you explain the security issue in more detail?"
            className="min-h-[120px] bg-secondary placeholder:text-muted-foreground transition-colors focus-visible:bg-background resize-none"
            onKeyDown={(e) => {
              if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) {
                handleSubmit();
              }
            }}
          />
        </div>
        <Button
          onClick={handleSubmit}
          disabled={!question.trim() || isLoading}
          className="w-full h-12 font-medium transition-all duration-300 hover:scale-[1.02] active:scale-[0.98] relative overflow-hidden group/btn"
          size="lg"
        >
          {isLoading ? (
            <span className="flex items-center gap-2 relative z-10">
              <span className="animate-pulse-slow">●</span>
              <span className="animate-shimmer-fast">Asking...</span>
            </span>
          ) : (
            <>
              <span className="relative z-10">Ask Question</span>
              {/* React Bits-inspired shine effect */}
              <span className="absolute inset-0 bg-gradient-to-r from-transparent via-white/10 to-transparent translate-x-[-100%] group-hover/btn:translate-x-[100%] transition-transform duration-700" />
              {/* Subtle glow on hover */}
              <span className="absolute inset-0 rounded-md bg-foreground/5 opacity-0 group-hover/btn:opacity-100 transition-opacity duration-300 blur-xl -z-10" />
            </>
          )}
        </Button>
      </CardContent>
    </Card>
  );
}
