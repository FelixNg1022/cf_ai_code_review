import type { AppConfig } from './types';

export function getCorsHeaders(config: AppConfig, origin?: string | null): Record<string, string> {
  const headers: Record<string, string> = {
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
    // In development, when using credentials, we need to use specific origin
    if (origin) {
      headers['Access-Control-Allow-Origin'] = origin;
      headers['Vary'] = 'Origin';
      headers['Access-Control-Allow-Credentials'] = 'true';
    } else {
      headers['Access-Control-Allow-Origin'] = '*';
    }
  } else if (origin && config.allowedOrigins.includes(origin)) {
    // Allow specific origin
    headers['Access-Control-Allow-Origin'] = origin;
    headers['Vary'] = 'Origin';
    headers['Access-Control-Allow-Credentials'] = 'true';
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

export function addCorsHeaders(
  response: Response,
  config: AppConfig,
  origin?: string | null
): Response {
  const corsHeaders = getCorsHeaders(config, origin);
  const newHeaders = new Headers(response.headers);

  // Add CORS headers
  for (const [key, value] of Object.entries(corsHeaders)) {
    if (typeof value === 'string') {
      newHeaders.set(key, value);
    }
  }

  // Add credentials support for cookies
  if (origin && (config.allowedOrigins.includes('*') || config.allowedOrigins.includes(origin))) {
    newHeaders.set('Access-Control-Allow-Credentials', 'true');
    // When using credentials, we need to set the specific origin, not *
    if (config.allowedOrigins.includes('*') && origin) {
      newHeaders.set('Access-Control-Allow-Origin', origin);
      newHeaders.set('Vary', 'Origin');
    }
  }

  return new Response(response.body, {
    status: response.status,
    statusText: response.statusText,
    headers: newHeaders,
  });
}
