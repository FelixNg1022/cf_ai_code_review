import type { CodeReview } from '@/types';

export function exportReviewAsMarkdown(review: CodeReview): string {
  const { code, language, review: reviewResult, timestamp } = review;
  const date = new Date(timestamp).toLocaleString();

  let markdown = `# Code Review\n\n`;
  markdown += `**Language:** ${language}\n`;
  markdown += `**Date:** ${date}\n`;
  markdown += `**Score:** ${reviewResult.score}/10\n\n`;
  markdown += `## Summary\n\n${reviewResult.summary}\n\n`;

  markdown += `## Code\n\n\`\`\`${language}\n${code}\n\`\`\`\n\n`;

  // Security issues
  if (reviewResult.categories.security.length > 0) {
    markdown += `## Security Issues\n\n`;
    reviewResult.categories.security.forEach((item) => {
      markdown += `### ${item.title} [${item.severity}]\n\n`;
      markdown += `${item.description}\n\n`;
      if (item.suggestion) {
        markdown += `**Suggestion:** ${item.suggestion}\n\n`;
      }
      if (item.codeExample) {
        markdown += `**Example fix:**\n\`\`\`${language}\n${item.codeExample}\n\`\`\`\n\n`;
      }
    });
  }

  // Performance issues
  if (reviewResult.categories.performance.length > 0) {
    markdown += `## Performance Issues\n\n`;
    reviewResult.categories.performance.forEach((item) => {
      markdown += `### ${item.title} [${item.severity}]\n\n`;
      markdown += `${item.description}\n\n`;
      if (item.suggestion) {
        markdown += `**Suggestion:** ${item.suggestion}\n\n`;
      }
    });
  }

  // Quality issues
  if (reviewResult.categories.quality.length > 0) {
    markdown += `## Code Quality Issues\n\n`;
    reviewResult.categories.quality.forEach((item) => {
      markdown += `### ${item.title} [${item.severity}]\n\n`;
      markdown += `${item.description}\n\n`;
    });
  }

  // Best practices
  if (reviewResult.categories.bestPractices.length > 0) {
    markdown += `## Best Practices\n\n`;
    reviewResult.categories.bestPractices.forEach((item) => {
      markdown += `### ${item.title} [${item.severity}]\n\n`;
      markdown += `${item.description}\n\n`;
    });
  }

  // Bugs
  if (reviewResult.categories.bugs.length > 0) {
    markdown += `## Potential Bugs\n\n`;
    reviewResult.categories.bugs.forEach((item) => {
      markdown += `### ${item.title} [${item.severity}]\n\n`;
      markdown += `${item.description}\n\n`;
    });
  }

  // Follow-ups
  if (review.followups && review.followups.length > 0) {
    markdown += `## Follow-up Questions\n\n`;
    review.followups.forEach((followup) => {
      markdown += `### Q: ${followup.question}\n\n`;
      markdown += `A: ${followup.answer}\n\n`;
    });
  }

  return markdown;
}

export function downloadMarkdown(content: string, filename: string): void {
  const blob = new Blob([content], { type: 'text/markdown' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export function exportReviewAsJSON(review: CodeReview): void {
  const json = JSON.stringify(review, null, 2);
  const blob = new Blob([json], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `review-${review.id}.json`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}
