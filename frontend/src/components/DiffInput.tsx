import { useState, useRef, useCallback } from 'react';
import { FileUp, PlayCircle, FileText } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useScrollReveal } from '@/hooks/useScrollReveal';

interface DiffInputProps {
  onSubmit: (diff: string, context?: string) => void;
  isLoading: boolean;
}

export function DiffInput({ onSubmit, isLoading }: DiffInputProps) {
  const [diff, setDiff] = useState('');
  const [context, setContext] = useState('');
  const [dragActive, setDragActive] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const { ref, isVisible } = useScrollReveal({ threshold: 0.2 });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (diff.trim()) {
      onSubmit(diff.trim(), context.trim() || undefined);
    }
  };

  const handleFileUpload = useCallback((file: File) => {
    const reader = new FileReader();
    reader.onload = (e) => {
      const content = e.target?.result as string;
      setDiff(content);
    };
    reader.readAsText(file);
  }, []);

  const handleDrop = useCallback(
    (e: React.DragEvent) => {
      e.preventDefault();
      setDragActive(false);

      const file = e.dataTransfer.files[0];
      if (file && (file.name.endsWith('.diff') || file.name.endsWith('.patch') || file.type === 'text/plain')) {
        handleFileUpload(file);
      }
    },
    [handleFileUpload]
  );

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setDragActive(true);
  };

  const handleDragLeave = () => {
    setDragActive(false);
  };

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      handleFileUpload(file);
    }
  };

  const diffStats = diff
    ? {
        additions: (diff.match(/^\+[^+]/gm) || []).length,
        deletions: (diff.match(/^-[^-]/gm) || []).length,
      }
    : null;

  return (
    <Card
      ref={ref}
      className={`transition-all duration-700 ${
        isVisible ? 'animate-slide-up opacity-100' : 'opacity-0 translate-y-8'
      }`}
    >
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <FileText className="h-5 w-5" />
          Diff Review
        </CardTitle>
        <CardDescription>
          Paste a unified diff or upload a .diff/.patch file for review
        </CardDescription>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div
            className={`relative transition-all ${
              dragActive ? 'ring-2 ring-primary ring-offset-2' : ''
            }`}
            onDrop={handleDrop}
            onDragOver={handleDragOver}
            onDragLeave={handleDragLeave}
          >
            <Textarea
              value={diff}
              onChange={(e) => setDiff(e.target.value)}
              placeholder={`Paste your unified diff here, e.g.:
diff --git a/file.js b/file.js
--- a/file.js
+++ b/file.js
@@ -1,3 +1,4 @@
 const foo = 'bar';
+const baz = 'qux';
 console.log(foo);`}
              className="min-h-[200px] font-mono text-sm"
              disabled={isLoading}
            />
            {dragActive && (
              <div className="absolute inset-0 bg-background/80 flex items-center justify-center rounded-lg">
                <p className="text-muted-foreground">Drop your diff file here</p>
              </div>
            )}
          </div>

          <div className="flex items-center justify-between">
            <div className="flex items-center gap-4">
              <input
                type="file"
                ref={fileInputRef}
                onChange={handleFileSelect}
                accept=".diff,.patch,text/plain"
                className="hidden"
              />
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => fileInputRef.current?.click()}
                disabled={isLoading}
                className="gap-2"
              >
                <FileUp className="h-4 w-4" />
                Upload File
              </Button>

              {diffStats && (
                <div className="text-xs text-muted-foreground">
                  <span className="text-green-600 dark:text-green-400">+{diffStats.additions}</span>
                  {' / '}
                  <span className="text-red-600 dark:text-red-400">-{diffStats.deletions}</span>
                </div>
              )}
            </div>

            <span className="text-xs text-muted-foreground">
              {diff.length.toLocaleString()} characters
            </span>
          </div>

          <div className="space-y-2">
            <Label htmlFor="context" className="text-sm">
              Additional Context (optional)
            </Label>
            <Input
              id="context"
              value={context}
              onChange={(e) => setContext(e.target.value)}
              placeholder="e.g., This is a security fix for user authentication..."
              disabled={isLoading}
            />
          </div>

          <Button
            type="submit"
            disabled={isLoading || !diff.trim()}
            className="w-full gap-2"
          >
            {isLoading ? (
              <>
                <div className="h-4 w-4 animate-spin rounded-full border-2 border-current border-t-transparent" />
                Analyzing Diff...
              </>
            ) : (
              <>
                <PlayCircle className="h-4 w-4" />
                Review Diff
              </>
            )}
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}
