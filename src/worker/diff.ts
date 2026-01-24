import type { ParsedDiff, DiffFile, DiffHunk, DiffLine } from './types';

export function parseDiff(diffText: string): ParsedDiff {
  const files: DiffFile[] = [];
  let currentFile: DiffFile | null = null;
  let currentHunk: DiffHunk | null = null;
  let oldLineNumber = 0;
  let newLineNumber = 0;

  const lines = diffText.split('\n');
  let i = 0;

  while (i < lines.length) {
    const line = lines[i];

    // Match diff header: diff --git a/path b/path
    if (line.startsWith('diff --git')) {
      if (currentFile) {
        if (currentHunk) {
          currentFile.hunks.push(currentHunk);
        }
        files.push(currentFile);
      }

      const match = line.match(/diff --git a\/(.+) b\/(.+)/);
      currentFile = {
        oldPath: match ? match[1] : '',
        newPath: match ? match[2] : '',
        hunks: [],
      };
      currentHunk = null;
      i++;
      continue;
    }

    // Match new file mode
    if (line.startsWith('new file mode') && currentFile) {
      currentFile.isNew = true;
      i++;
      continue;
    }

    // Match deleted file mode
    if (line.startsWith('deleted file mode') && currentFile) {
      currentFile.isDeleted = true;
      i++;
      continue;
    }

    // Match binary file
    if (line.includes('Binary files') && currentFile) {
      currentFile.isBinary = true;
      i++;
      continue;
    }

    // Skip index, ---, +++ lines
    if (
      line.startsWith('index ') ||
      line.startsWith('--- ') ||
      line.startsWith('+++ ')
    ) {
      i++;
      continue;
    }

    // Match hunk header: @@ -old,count +new,count @@
    const hunkMatch = line.match(/@@ -(\d+)(?:,(\d+))? \+(\d+)(?:,(\d+))? @@/);
    if (hunkMatch && currentFile) {
      if (currentHunk) {
        currentFile.hunks.push(currentHunk);
      }

      oldLineNumber = parseInt(hunkMatch[1], 10);
      newLineNumber = parseInt(hunkMatch[3], 10);

      currentHunk = {
        oldStart: oldLineNumber,
        oldCount: hunkMatch[2] ? parseInt(hunkMatch[2], 10) : 1,
        newStart: newLineNumber,
        newCount: hunkMatch[4] ? parseInt(hunkMatch[4], 10) : 1,
        lines: [],
      };
      i++;
      continue;
    }

    // Parse diff content lines
    if (currentHunk) {
      let diffLine: DiffLine | null = null;

      if (line.startsWith('+')) {
        diffLine = {
          type: 'addition',
          content: line.slice(1),
          newLineNumber: newLineNumber++,
        };
      } else if (line.startsWith('-')) {
        diffLine = {
          type: 'deletion',
          content: line.slice(1),
          oldLineNumber: oldLineNumber++,
        };
      } else if (line.startsWith(' ') || line === '') {
        diffLine = {
          type: 'context',
          content: line.startsWith(' ') ? line.slice(1) : line,
          oldLineNumber: oldLineNumber++,
          newLineNumber: newLineNumber++,
        };
      }

      if (diffLine) {
        currentHunk.lines.push(diffLine);
      }
    }

    i++;
  }

  // Add the last file and hunk
  if (currentFile) {
    if (currentHunk) {
      currentFile.hunks.push(currentHunk);
    }
    files.push(currentFile);
  }

  // Calculate stats
  let additions = 0;
  let deletions = 0;

  files.forEach((file) => {
    file.hunks.forEach((hunk) => {
      hunk.lines.forEach((diffLine) => {
        if (diffLine.type === 'addition') additions++;
        if (diffLine.type === 'deletion') deletions++;
      });
    });
  });

  return {
    files,
    stats: {
      additions,
      deletions,
      files: files.length,
    },
  };
}

export function getDiffSummary(parsedDiff: ParsedDiff): string {
  const { files, stats } = parsedDiff;

  const fileList = files.map((f) => {
    if (f.isNew) return `+ ${f.newPath} (new file)`;
    if (f.isDeleted) return `- ${f.oldPath} (deleted)`;
    if (f.isBinary) return `~ ${f.newPath} (binary)`;
    return `~ ${f.newPath}`;
  });

  return `${stats.files} file(s) changed, ${stats.additions} insertions(+), ${stats.deletions} deletions(-)\n\nFiles:\n${fileList.join('\n')}`;
}

export function getDiffContent(parsedDiff: ParsedDiff): string {
  return parsedDiff.files
    .filter((f) => !f.isBinary)
    .map((file) => {
      const header = `File: ${file.newPath}${file.isNew ? ' (new)' : ''}${file.isDeleted ? ' (deleted)' : ''}`;
      const content = file.hunks
        .map((hunk) =>
          hunk.lines
            .map((line) => {
              const prefix =
                line.type === 'addition' ? '+' : line.type === 'deletion' ? '-' : ' ';
              return `${prefix}${line.content}`;
            })
            .join('\n')
        )
        .join('\n...\n');
      return `${header}\n${content}`;
    })
    .join('\n\n---\n\n');
}
