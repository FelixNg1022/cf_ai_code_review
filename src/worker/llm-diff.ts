import type { AIBinding, DiffReviewResult, AppConfig, ParsedDiff } from './types';
import { getDiffContent, getDiffSummary } from './diff';

const DIFF_REVIEW_PROMPT = `You are a senior code reviewer analyzing a code diff. Review the changes and provide feedback focusing on:

1. **Security**: Look for security vulnerabilities, unsafe patterns, or exposure of sensitive data
2. **Bugs**: Identify potential bugs, logic errors, or edge cases not handled
3. **Code Quality**: Check for code smells, readability issues, or maintainability concerns
4. **Best Practices**: Ensure adherence to coding standards and best practices
5. **Performance**: Identify potential performance issues in the changes

Focus ONLY on the changed lines (additions and modifications), not the entire codebase context.

Respond with a JSON object in this exact format:
{
  "score": <number 1-10>,
  "summary": "<brief overall assessment>",
  "fileReviews": [
    {
      "path": "<file path>",
      "issues": [
        {
          "severity": "<critical|warning|info>",
          "title": "<short title>",
          "description": "<detailed description>",
          "line": <line number if applicable, null otherwise>,
          "suggestion": "<how to fix>",
          "codeExample": "<optional fixed code>"
        }
      ],
      "suggestions": ["<improvement suggestion>"]
    }
  ],
  "overallSuggestions": ["<general improvement>"]
}

Important:
- Score 8-10: Excellent changes, minimal or no issues
- Score 6-7: Good changes with minor issues
- Score 4-5: Changes need improvement
- Score 1-3: Critical issues that should be addressed before merging
- Focus on actionable feedback
- Be constructive and specific`;

export async function reviewDiff(
  parsedDiff: ParsedDiff,
  ai: AIBinding,
  config: AppConfig,
  additionalContext?: string
): Promise<DiffReviewResult> {
  const diffContent = getDiffContent(parsedDiff);
  const diffSummary = getDiffSummary(parsedDiff);

  const userMessage = `Here is the diff to review:

${diffSummary}

---

${diffContent}

${additionalContext ? `\nAdditional context: ${additionalContext}` : ''}

Please review these changes and provide your feedback in the specified JSON format.`;

  try {
    const response = await ai.run(config.llm.model, {
      messages: [
        { role: 'system', content: DIFF_REVIEW_PROMPT },
        { role: 'user', content: userMessage },
      ],
      max_tokens: config.llm.maxTokens,
      temperature: config.llm.temperature,
    });

    // Handle different response formats from Cloudflare Workers AI
    let content: string;
    if (typeof response === 'string') {
      content = response;
    } else if (response && typeof response.response === 'string') {
      content = response.response;
    } else if (response && typeof response.text === 'string') {
      content = response.text;
    } else {
      content = JSON.stringify(response);
    }

    const result = parseResponse(content);
    return normalizeResult(result, parsedDiff);
  } catch (error) {
    console.error('Error reviewing diff:', error);
    throw new Error('Failed to generate diff review');
  }
}

function parseResponse(response: string): DiffReviewResult {
  // Try to extract JSON from the response
  let jsonStr = response;

  // Check if response is wrapped in markdown code block
  const jsonMatch = response.match(/```(?:json)?\s*([\s\S]*?)```/);
  if (jsonMatch) {
    jsonStr = jsonMatch[1].trim();
  }

  // Try to find JSON object in the response
  const objectMatch = jsonStr.match(/\{[\s\S]*\}/);
  if (objectMatch) {
    jsonStr = objectMatch[0];
  }

  try {
    return JSON.parse(jsonStr);
  } catch (e) {
    // Return a default result if parsing fails
    return {
      score: 5,
      summary: 'Unable to parse review response. Please try again.',
      fileReviews: [],
      overallSuggestions: [],
    };
  }
}

function normalizeResult(result: DiffReviewResult, parsedDiff: ParsedDiff): DiffReviewResult {
  // Ensure score is within bounds
  result.score = Math.max(1, Math.min(10, Math.round(result.score || 5)));

  // Ensure arrays exist
  result.fileReviews = result.fileReviews || [];
  result.overallSuggestions = result.overallSuggestions || [];

  // Normalize file reviews
  result.fileReviews = result.fileReviews.map((fr) => ({
    path: fr.path || 'unknown',
    issues: (fr.issues || []).map((issue) => ({
      severity: ['critical', 'warning', 'info'].includes(issue.severity)
        ? issue.severity
        : 'info',
      title: issue.title || 'Issue',
      description: issue.description || '',
      line: typeof issue.line === 'number' ? issue.line : undefined,
      suggestion: issue.suggestion,
      codeExample: issue.codeExample,
    })),
    suggestions: fr.suggestions || [],
  }));

  // Ensure summary exists
  if (!result.summary) {
    const issueCount = result.fileReviews.reduce(
      (sum, fr) => sum + fr.issues.length,
      0
    );
    result.summary = `Found ${issueCount} issue(s) across ${parsedDiff.files.length} file(s).`;
  }

  return result;
}
