import { HttpErrorResponse } from '@angular/common/http';

export function readApiError(error: unknown): string {
  if (error instanceof HttpErrorResponse) {
    const body = error.error;
    if (typeof body === 'string' && body.trim().length > 0) {
      return body;
    }
    if (body && typeof body === 'object') {
      const record = body as Record<string, unknown>;
      for (const key of ['message', 'detail', 'title', 'error']) {
        const value = record[key];
        if (typeof value === 'string' && value.trim().length > 0) {
          return value;
        }
      }
    }
    if (error.status === 0) {
      return 'Cannot reach the server. Start the Spring Boot app on port 8080, then try again.';
    }
    if (error.status > 0) {
      return `Request failed (${error.status}). Please try again.`;
    }
  }
  return 'Something went wrong. Please try again.';
}
