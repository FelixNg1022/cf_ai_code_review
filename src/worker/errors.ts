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

export function handleError(error: unknown): Response {
  console.error('Error:', error);

  if (error instanceof ValidationError) {
    return new Response(
      JSON.stringify({
        error: error.message,
        code: 'VALIDATION_ERROR',
      }),
      {
        status: error.statusCode,
        headers: { 'Content-Type': 'application/json' },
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
        headers: { 'Content-Type': 'application/json' },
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
        headers: { 'Content-Type': 'application/json' },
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
        headers: { 'Content-Type': 'application/json' },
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
      headers: { 'Content-Type': 'application/json' },
    }
  );
}
