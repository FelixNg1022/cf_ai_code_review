import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Code2 } from 'lucide-react';
import { useScrollReveal } from '@/hooks/useScrollReveal';

const LANGUAGES = [
  'javascript',
  'typescript',
  'python',
  'java',
  'go',
  'rust',
  'cpp',
  'c',
  'php',
  'ruby',
  'swift',
  'kotlin',
];

interface CodeInputProps {
  onSubmit: (code: string, language: string) => void;
  isLoading: boolean;
}

export function CodeInput({ onSubmit, isLoading }: CodeInputProps) {
  const [code, setCode] = useState('');
  const [language, setLanguage] = useState('javascript');
  const { ref, isVisible } = useScrollReveal({ threshold: 0.2 });

  const handleSubmit = () => {
    if (code.trim()) {
      onSubmit(code, language);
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
          <Code2 className="h-5 w-5 text-muted-foreground transition-transform duration-300 group-hover:scale-110 group-hover:rotate-12" />
          <span className="gradient-text">Code Input</span>
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-6">
        <div className="space-y-2">
          <Label htmlFor="language" className="text-sm font-medium">
            Programming Language
          </Label>
          <Select value={language} onValueChange={setLanguage}>
            <SelectTrigger 
              id="language"
              className="h-11 bg-secondary hover:bg-secondary/80 transition-colors"
            >
              <SelectValue placeholder="Select language" />
            </SelectTrigger>
            <SelectContent>
              {LANGUAGES.map((lang) => (
                <SelectItem 
                  key={lang} 
                  value={lang}
                >
                  {lang.charAt(0).toUpperCase() + lang.slice(1)}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div className="space-y-2">
          <Label htmlFor="code" className="text-sm font-medium">
            Paste your code here
          </Label>
          <Textarea
            id="code"
            value={code}
            onChange={(e) => setCode(e.target.value)}
            placeholder="// Paste your code here..."
            className="min-h-[300px] font-mono text-sm bg-secondary border-input placeholder:text-muted-foreground transition-colors focus-visible:bg-background resize-none"
          />
          <p className="text-xs text-muted-foreground">
            {code.length} characters
          </p>
        </div>
        <Button
          onClick={handleSubmit}
          disabled={!code.trim() || isLoading}
          className="w-full h-12 font-medium transition-all duration-300 hover:scale-[1.02] active:scale-[0.98] relative overflow-hidden group/btn"
          size="lg"
        >
          {isLoading ? (
            <span className="flex items-center gap-2 relative z-10">
              <span className="animate-pulse-slow">●</span>
              <span className="animate-shimmer-fast">Reviewing...</span>
            </span>
          ) : (
            <>
              <span className="relative z-10">Review Code</span>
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
