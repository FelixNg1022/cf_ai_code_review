import type { ReviewResult, AIBinding, AppConfig } from './types';
import { AIError } from './errors';

export async function reviewCode(
  code: string,
  language: string,
  ai: AIBinding,
  previousContext?: string,
  config?: AppConfig
): Promise<ReviewResult> {
  const llmConfig = config?.llm || {
    model: '@cf/meta/llama-3.3-70b-instruct-fp8-fast',
    maxTokens: 2000,
    temperature: 0.3,
  };

  const systemPrompt = `You are an expert code reviewer with deep knowledge of software engineering best practices, security, and performance optimization. Your role is to provide constructive, actionable feedback on code submissions.

Review Criteria:
1. Security vulnerabilities (SQL injection, XSS, CSRF, authentication issues, etc.)
2. Performance issues (inefficient algorithms, memory leaks, unnecessary computations)
3. Code quality (readability, maintainability, complexity)
4. Best practices (DRY, SOLID principles, design patterns)
5. Potential bugs and edge cases

Response Format: You MUST respond with valid JSON only, no markdown, no code blocks. Use this exact structure:
{
  "score": <number 1-10>,
  "summary": "<brief summary>",
  "categories": {
    "security": [{"severity": "critical|warning|info", "title": "...", "description": "...", "line": <optional>, "suggestion": "<optional>", "codeExample": "<optional>"}],
    "performance": [...],
    "quality": [...],
    "bestPractices": [...],
    "bugs": [...]
  }
}`;

  const userPrompt = `Review the following ${language} code:

\`\`\`${language}
${code}
\`\`\`

${previousContext ? `Previous review context:\n${previousContext}\n\n` : ''}Provide a comprehensive code review. Focus on actionable feedback.`;

  try {
    const response = await ai.run(llmConfig.model, {
      messages: [
        { role: 'system', content: systemPrompt },
        { role: 'user', content: userPrompt },
      ],
      max_tokens: llmConfig.maxTokens,
      temperature: llmConfig.temperature,
    });

    // Handle different response formats from Cloudflare Workers AI
    // Cloudflare Workers AI returns: { response: string }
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

    // Try to extract JSON from response
    let jsonStr = content.trim();

    // Remove markdown code blocks if present
    jsonStr = jsonStr.replace(/```json\n?/g, '').replace(/```\n?/g, '').trim();

    // Try to find JSON object
    const jsonMatch = jsonStr.match(/\{[\s\S]*\}/);
    if (jsonMatch) {
      jsonStr = jsonMatch[0];
    }

    let parsedResponse: any;
    try {
      parsedResponse = JSON.parse(jsonStr);
    } catch (e) {
      console.error('Failed to parse LLM response as JSON:', e);
      console.error('Response that failed to parse:', jsonStr.substring(0, 500));
      throw new AIError('Failed to parse AI response. The model may have returned invalid JSON.', e);
    }

    // Handle nested response structure: {"response": {...}}
    let reviewResult: ReviewResult;
    if (parsedResponse && typeof parsedResponse === 'object') {
      // If the response is wrapped in a "response" key, extract it
      if (parsedResponse.response && typeof parsedResponse.response === 'object') {
        reviewResult = parsedResponse.response;
      } else if (parsedResponse.score !== undefined || parsedResponse.categories !== undefined) {
        // It's already in the correct format
        reviewResult = parsedResponse;
      } else {
        // Try to find the review data in the response
        console.warn('Unexpected response structure, attempting to extract review data');
        reviewResult = parsedResponse;
      }
    } else {
      console.error('Parsed response is not an object:', typeof parsedResponse);
      throw new AIError('AI response is not a valid object');
    }

    // Validate and normalize the response
    reviewResult = validateAndNormalizeReview(reviewResult);

    return reviewResult;
  } catch (error) {
    if (error instanceof AIError) {
      throw error;
    }
    console.error('LLM error:', error);
    console.error('Error details:', {
      message: error instanceof Error ? error.message : String(error),
      stack: error instanceof Error ? error.stack : undefined,
    });
    throw new AIError('Failed to get code review from AI', error);
  }
}

export async function answerFollowUp(
  question: string,
  code: string,
  language: string,
  review: ReviewResult,
  ai: AIBinding,
  config?: AppConfig
): Promise<string> {
  const llmConfig = config?.followUpLLM || {
    model: '@cf/meta/llama-3.3-70b-instruct-fp8-fast',
    maxTokens: 1000,
    temperature: 0.5,
  };

  const systemPrompt = `You are an expert code reviewer helping a developer understand code review feedback. Provide clear, detailed explanations.`;

  const userPrompt = `The developer asked: "${question}"

Original code (${language}):
\`\`\`${language}
${code}
\`\`\`

Previous review summary:
${JSON.stringify(review, null, 2)}

Please provide a helpful answer to their question.`;

  try {
    const response = await ai.run(llmConfig.model, {
      messages: [
        { role: 'system', content: systemPrompt },
        { role: 'user', content: userPrompt },
      ],
      max_tokens: llmConfig.maxTokens,
      temperature: llmConfig.temperature,
    });

    // Handle different response formats from Cloudflare Workers AI
    let answer: string;
    if (typeof response === 'string') {
      answer = response;
    } else if (response && typeof response.response === 'string') {
      answer = response.response;
    } else if (response && typeof response.text === 'string') {
      answer = response.text;
    } else {
      answer = JSON.stringify(response);
    }
    if (!answer || answer.trim().length === 0) {
      throw new AIError('AI returned an empty response');
    }

    return answer.trim();
  } catch (error) {
    if (error instanceof AIError) {
      throw error;
    }
    console.error('LLM follow-up error:', error);
    throw new AIError('Failed to get answer from AI', error);
  }
}

function validateAndNormalizeReview(review: any): ReviewResult {
  // Ensure score is valid
  let score = typeof review.score === 'number' ? review.score : 5;
  score = Math.max(1, Math.min(10, Math.round(score)));

  // Ensure summary exists
  const summary = typeof review.summary === 'string' ? review.summary : 'No summary provided';

  // Ensure all categories exist and are arrays
  const categories = {
    security: Array.isArray(review.categories?.security) ? review.categories.security : [],
    performance: Array.isArray(review.categories?.performance) ? review.categories.performance : [],
    quality: Array.isArray(review.categories?.quality) ? review.categories.quality : [],
    bestPractices: Array.isArray(review.categories?.bestPractices)
      ? review.categories.bestPractices
      : [],
    bugs: Array.isArray(review.categories?.bugs) ? review.categories.bugs : [],
  };

  // Validate and normalize each review item
  const normalizeItem = (item: any) => {
    if (!item || typeof item !== 'object') return null;

    return {
      severity: ['critical', 'warning', 'info'].includes(item.severity) ? item.severity : 'info',
      title: typeof item.title === 'string' ? item.title : 'Issue',
      description: typeof item.description === 'string' ? item.description : '',
      line: typeof item.line === 'number' && item.line > 0 ? item.line : undefined,
      suggestion: typeof item.suggestion === 'string' ? item.suggestion : undefined,
      codeExample: typeof item.codeExample === 'string' ? item.codeExample : undefined,
    };
  };

  return {
    score,
    summary,
    categories: {
      security: categories.security.map(normalizeItem).filter((item) => item !== null),
      performance: categories.performance.map(normalizeItem).filter((item) => item !== null),
      quality: categories.quality.map(normalizeItem).filter((item) => item !== null),
      bestPractices: categories.bestPractices.map(normalizeItem).filter((item) => item !== null),
      bugs: categories.bugs.map(normalizeItem).filter((item) => item !== null),
    },
  };
}
