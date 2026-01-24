import { describe, it, expect } from 'vitest';
import { getConfig, SUPPORTED_LANGUAGES } from '../config';
import type { Env } from '../types';

describe('Config', () => {
  const mockEnv: Env = {
    AI: {} as any,
    SESSION_STORE: {} as any,
    USER_STORE: {} as any,
    SHARED_REVIEWS: {} as any,
    AUTH_STATE: {} as any,
    GITHUB_CLIENT_ID: 'test-client-id',
    GITHUB_CLIENT_SECRET: 'test-client-secret',
    AUTH_SECRET: 'test-auth-secret',
  };

  it('should return default config', () => {
    const config = getConfig(mockEnv);
    expect(config.maxCodeLength).toBe(50 * 1024);
    expect(config.sessionTTLDays).toBe(30);
    expect(config.allowedOrigins).toEqual(['*']);
  });

  it('should use environment variables when provided', () => {
    const env: Env = {
      ...mockEnv,
      MAX_CODE_LENGTH: '100000',
      SESSION_TTL_DAYS: '60',
      ALLOWED_ORIGINS: 'http://localhost:3000,http://localhost:5173',
    };
    const config = getConfig(env);
    expect(config.maxCodeLength).toBe(100000);
    expect(config.sessionTTLDays).toBe(60);
    expect(config.allowedOrigins).toEqual([
      'http://localhost:3000',
      'http://localhost:5173',
    ]);
  });

  it('should have correct LLM defaults', () => {
    const config = getConfig(mockEnv);
    expect(config.llm.model).toBe('@cf/meta/llama-3.3-70b-instruct');
    expect(config.llm.maxTokens).toBe(2000);
    expect(config.llm.temperature).toBe(0.3);
  });

  it('should have correct follow-up LLM defaults', () => {
    const config = getConfig(mockEnv);
    expect(config.followUpLLM.model).toBe('@cf/meta/llama-3.3-70b-instruct');
    expect(config.followUpLLM.maxTokens).toBe(1000);
    expect(config.followUpLLM.temperature).toBe(0.5);
  });

  it('should restrict CORS in production', () => {
    const env: Env = {
      ...mockEnv,
      ENVIRONMENT: 'production',
    };
    const config = getConfig(env);
    expect(config.allowedOrigins).toEqual([]);
  });

  it('should have all supported languages', () => {
    expect(SUPPORTED_LANGUAGES).toContain('javascript');
    expect(SUPPORTED_LANGUAGES).toContain('typescript');
    expect(SUPPORTED_LANGUAGES).toContain('python');
    expect(SUPPORTED_LANGUAGES.length).toBeGreaterThan(0);
  });
});
