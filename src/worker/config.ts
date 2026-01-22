import type { Env, AppConfig } from './types';

// Supported programming languages
export const SUPPORTED_LANGUAGES = [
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
] as const;

export type SupportedLanguage = typeof SUPPORTED_LANGUAGES[number];

// Default configuration
const DEFAULT_CONFIG: AppConfig = {
  maxCodeLength: 50 * 1024, // 50KB
  allowedLanguages: [...SUPPORTED_LANGUAGES],
  sessionTTLDays: 30,
  allowedOrigins: ['*'], // Will be restricted in production
  llm: {
    model: '@cf/meta/llama-3.3-70b-instruct-fp8-fast',
    maxTokens: 2000,
    temperature: 0.3,
  },
  followUpLLM: {
    model: '@cf/meta/llama-3.3-70b-instruct-fp8-fast',
    maxTokens: 1000,
    temperature: 0.5,
  },
};

export function getConfig(env: Env): AppConfig {
  const config = { ...DEFAULT_CONFIG };

  // Override with environment variables if provided
  if (env.MAX_CODE_LENGTH) {
    config.maxCodeLength = parseInt(env.MAX_CODE_LENGTH, 10);
  }

  if (env.SESSION_TTL_DAYS) {
    config.sessionTTLDays = parseInt(env.SESSION_TTL_DAYS, 10);
  }

  if (env.ALLOWED_ORIGINS) {
    config.allowedOrigins = env.ALLOWED_ORIGINS.split(',').map((o) => o.trim());
  } else if (env.ENVIRONMENT === 'production') {
    // In production, default to empty array (no CORS) unless explicitly set
    config.allowedOrigins = [];
  }

  return config;
}
