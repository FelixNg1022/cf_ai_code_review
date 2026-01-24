// Custom error classes for better error handling

export class ValidationError extends Error {
  constructor(message: string, public statusCode: number = 400) {
    super(message);
    this.name = 'ValidationError';
  }
}

export class NotFoundError extends Error {
  constructor(message: string = 'Resource not found') {
    super(message);
    this.name = 'NotFoundError';
    Object.setPrototypeOf(this, NotFoundError.prototype);
  }
}

export class AIError extends Error {
  constructor(message: string, public originalError?: unknown) {
    super(message);
    this.name = 'AIError';
    Object.setPrototypeOf(this, AIError.prototype);
  }
}

export class StorageError extends Error {
  constructor(message: string, public originalError?: unknown) {
    super(message);
    this.name = 'StorageError';
    Object.setPrototypeOf(this, StorageError.prototype);
  }
}

export class AuthenticationError extends Error {
  statusCode = 401;
  constructor(message: string = 'Authentication required') {
    super(message);
    this.name = 'AuthenticationError';
    Object.setPrototypeOf(this, AuthenticationError.prototype);
  }
}

export class AuthorizationError extends Error {
  statusCode = 403;
  constructor(message: string = 'Access denied') {
    super(message);
    this.name = 'AuthorizationError';
    Object.setPrototypeOf(this, AuthorizationError.prototype);
  }
}

export function handleError(error: unknown, corsHeaders?: Record<string, string>): Response {
  console.error('Error:', error);

  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...corsHeaders,
  };

  if (error instanceof ValidationError) {
    return new Response(
      JSON.stringify({
        error: error.message,
        code: 'VALIDATION_ERROR',
      }),
      {
        status: error.statusCode,
        headers,
      }
    );
  }

  if (error instanceof NotFoundError) {
    return new Response(
      JSON.stringify({
        error: error.message,
        code: 'NOT_FOUND',
      }),
      {
        status: 404,
        headers,
      }
    );
  }

  if (error instanceof AIError) {
    return new Response(
      JSON.stringify({
        error: 'Failed to process AI request. Please try again.',
        code: 'AI_ERROR',
      }),
      {
        status: 503,
        headers,
      }
    );
  }

  if (error instanceof StorageError) {
    return new Response(
      JSON.stringify({
        error: 'Failed to save data. Please try again.',
        code: 'STORAGE_ERROR',
      }),
      {
        status: 500,
        headers,
      }
    );
  }

  if (error instanceof AuthenticationError) {
    return new Response(
      JSON.stringify({
        error: error.message,
        code: 'AUTHENTICATION_ERROR',
      }),
      {
        status: 401,
        headers,
      }
    );
  }

  if (error instanceof AuthorizationError) {
    return new Response(
      JSON.stringify({
        error: error.message,
        code: 'AUTHORIZATION_ERROR',
      }),
      {
        status: 403,
        headers,
      }
    );
  }

  // Generic error
  return new Response(
    JSON.stringify({
      error: 'An unexpected error occurred',
      code: 'INTERNAL_ERROR',
    }),
    {
      status: 500,
      headers,
    }
  );
}
