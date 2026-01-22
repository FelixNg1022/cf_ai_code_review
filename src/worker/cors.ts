import type { AppConfig } from './types';

export function getCorsHeaders(config: AppConfig, origin?: string | null): HeadersInit {
  const headers: HeadersInit = {
    'Content-Type': 'application/json',
    'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type',
  };

  // Handle CORS origin
  if (config.allowedOrigins.length === 0) {
    // No CORS allowed (production default)
    return headers;
  }

  if (config.allowedOrigins.includes('*')) {
    // Allow all origins (development)
    headers['Access-Control-Allow-Origin'] = '*';
  } else if (origin && config.allowedOrigins.includes(origin)) {
    // Allow specific origin
    headers['Access-Control-Allow-Origin'] = origin;
    headers['Vary'] = 'Origin';
  }

  return headers;
}

export function handleCorsPreflight(config: AppConfig, origin?: string | null): Response {
  const headers = getCorsHeaders(config, origin);
  return new Response(null, {
    status: 204,
    headers,
  });
}
