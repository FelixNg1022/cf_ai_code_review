import { useState } from 'react';
import { ChevronDown, ChevronRight, FileCode, FilePlus, FileMinus, File } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { cn } from '@/lib/utils';
import type { ParsedDiff, DiffFile } from '@/types';

interface DiffViewerProps {
  parsedDiff: ParsedDiff;
  className?: string;
}

interface FileViewerProps {
  file: DiffFile;
  defaultExpanded?: boolean;
}

function FileViewer({ file, defaultExpanded = true }: FileViewerProps) {
  const [isExpanded, setIsExpanded] = useState(defaultExpanded);

  const getFileIcon = () => {
    if (file.isNew) return <FilePlus className="h-4 w-4 text-green-500" />;
    if (file.isDeleted) return <FileMinus className="h-4 w-4 text-red-500" />;
    if (file.isBinary) return <File className="h-4 w-4 text-muted-foreground" />;
    return <FileCode className="h-4 w-4" />;
  };

  return (
    <div className="border rounded-lg overflow-hidden">
      <button
        onClick={() => setIsExpanded(!isExpanded)}
        className="w-full flex items-center gap-2 p-3 bg-secondary/50 hover:bg-secondary transition-colors text-left"
      >
        {isExpanded ? (
          <ChevronDown className="h-4 w-4" />
        ) : (
          <ChevronRight className="h-4 w-4" />
        )}
        {getFileIcon()}
        <span className="font-mono text-sm flex-1 truncate">
          {file.newPath || file.oldPath}
        </span>
        <div className="flex items-center gap-2">
          {file.isNew && <Badge variant="secondary" className="bg-green-100 dark:bg-green-900 text-green-700 dark:text-green-300 text-xs">new</Badge>}
          {file.isDeleted && <Badge variant="secondary" className="bg-red-100 dark:bg-red-900 text-red-700 dark:text-red-300 text-xs">deleted</Badge>}
          {file.isBinary && <Badge variant="secondary" className="text-xs">binary</Badge>}
        </div>
      </button>

      {isExpanded && !file.isBinary && (
        <div className="overflow-x-auto">
          {file.hunks.map((hunk, hunkIdx) => (
            <div key={hunkIdx} className="border-t">
              <div className="px-3 py-1 bg-muted/50 text-xs text-muted-foreground font-mono">
                @@ -{hunk.oldStart},{hunk.oldCount} +{hunk.newStart},{hunk.newCount} @@
              </div>
              <div className="font-mono text-sm">
                {hunk.lines.map((line, lineIdx) => (
                  <div
                    key={lineIdx}
                    className={cn(
                      'flex',
                      line.type === 'addition' && 'bg-green-50 dark:bg-green-950/50',
                      line.type === 'deletion' && 'bg-red-50 dark:bg-red-950/50'
                    )}
                  >
                    <span className="w-12 text-right pr-2 text-muted-foreground select-none border-r text-xs py-0.5">
                      {line.oldLineNumber || ''}
                    </span>
                    <span className="w-12 text-right pr-2 text-muted-foreground select-none border-r text-xs py-0.5">
                      {line.newLineNumber || ''}
                    </span>
                    <span
                      className={cn(
                        'w-6 text-center select-none py-0.5',
                        line.type === 'addition' && 'text-green-600 dark:text-green-400',
                        line.type === 'deletion' && 'text-red-600 dark:text-red-400'
                      )}
                    >
                      {line.type === 'addition' ? '+' : line.type === 'deletion' ? '-' : ' '}
                    </span>
                    <span className="flex-1 px-2 py-0.5 whitespace-pre overflow-x-auto">
                      {line.content}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}

      {isExpanded && file.isBinary && (
        <div className="p-4 text-center text-muted-foreground text-sm">
          Binary file not shown
        </div>
      )}
    </div>
  );
}

export function DiffViewer({ parsedDiff, className }: DiffViewerProps) {
  const { files, stats } = parsedDiff;

  return (
    <Card className={className}>
      <CardHeader className="pb-4">
        <div className="flex items-center justify-between">
          <CardTitle className="text-lg">Diff Preview</CardTitle>
          <div className="flex items-center gap-3 text-sm">
            <span>{stats.files} file(s)</span>
            <span className="text-green-600 dark:text-green-400">+{stats.additions}</span>
            <span className="text-red-600 dark:text-red-400">-{stats.deletions}</span>
          </div>
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        {files.length === 0 ? (
          <div className="text-center py-8 text-muted-foreground">
            No files found in diff
          </div>
        ) : (
          files.map((file, idx) => (
            <FileViewer
              key={idx}
              file={file}
              defaultExpanded={files.length <= 3}
            />
          ))
        )}
      </CardContent>
    </Card>
  );
}
