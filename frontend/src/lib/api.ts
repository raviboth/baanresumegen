const API_BASE = import.meta.env.VITE_API_BASE ?? "";

class ApiError extends Error {
  status: number;
  statusText: string;
  body: unknown;

  constructor(status: number, statusText: string, body: unknown) {
    super(`API Error ${status}: ${statusText}`);
    this.name = "ApiError";
    this.status = status;
    this.statusText = statusText;
    this.body = body;
  }

  /** Check whether this is a client error (4xx). */
  get isClientError(): boolean {
    return this.status >= 400 && this.status < 500;
  }

  /** Check whether this is a server error (5xx). */
  get isServerError(): boolean {
    return this.status >= 500;
  }

  /** Check whether this is a validation error (422). */
  get isValidationError(): boolean {
    return this.status === 422;
  }

  /** Check whether this is a not-found error (404). */
  get isNotFound(): boolean {
    return this.status === 404;
  }
}

/**
 * Determines whether an unknown error is a network/connectivity failure
 * (as opposed to an HTTP error response from the server).
 */
function isNetworkError(error: unknown): boolean {
  return (
    error instanceof TypeError &&
    (error.message.includes("fetch") ||
      error.message.includes("network") ||
      error.message.includes("Failed to fetch") ||
      error.message === "Network request failed")
  );
}

// ---------------------------------------------------------------------------
// Response interceptors
// ---------------------------------------------------------------------------

type ResponseInterceptor = (response: Response) => void | Promise<void>;

const responseInterceptors: ResponseInterceptor[] = [];

/**
 * Register a callback that runs on every successful fetch response
 * (before JSON parsing). Useful for global side-effects like logging
 * or refreshing auth tokens.
 *
 * Returns an unsubscribe function.
 */
function onResponse(interceptor: ResponseInterceptor): () => void {
  responseInterceptors.push(interceptor);
  return () => {
    const idx = responseInterceptors.indexOf(interceptor);
    if (idx !== -1) responseInterceptors.splice(idx, 1);
  };
}

// ---------------------------------------------------------------------------
// Core request function
// ---------------------------------------------------------------------------

async function request<T>(
  method: string,
  path: string,
  body?: unknown,
): Promise<T> {
  const headers: HeadersInit = {
    "Content-Type": "application/json",
  };

  const config: RequestInit = {
    method,
    headers,
    credentials: "include",
  };

  if (body !== undefined) {
    config.body = JSON.stringify(body);
  }

  let response: Response;

  try {
    response = await fetch(`${API_BASE}${path}`, config);
  } catch (error: unknown) {
    // Wrap network errors so callers get a consistent error shape
    if (isNetworkError(error)) {
      throw error; // Keep TypeError for useApiError to detect
    }
    throw error;
  }

  // Run response interceptors
  for (const interceptor of responseInterceptors) {
    await interceptor(response);
  }

  if (!response.ok) {
    let errorBody: unknown;
    try {
      const text = await response.text();
      try {
        errorBody = JSON.parse(text);
      } catch {
        errorBody = text;
      }
    } catch {
      errorBody = response.statusText;
    }
    throw new ApiError(response.status, response.statusText, errorBody);
  }

  if (response.status === 204) {
    return undefined as T;
  }

  return response.json() as Promise<T>;
}

// ---------------------------------------------------------------------------
// Public HTTP helpers
// ---------------------------------------------------------------------------

export function get<T>(path: string): Promise<T> {
  return request<T>("GET", path);
}

export function post<T>(path: string, body?: unknown): Promise<T> {
  return request<T>("POST", path, body);
}

export function put<T>(path: string, body?: unknown): Promise<T> {
  return request<T>("PUT", path, body);
}

export function del<T>(path: string): Promise<T> {
  return request<T>("DELETE", path);
}

export function patch<T>(path: string, body?: unknown): Promise<T> {
  return request<T>("PATCH", path, body);
}

export { ApiError, isNetworkError, onResponse };
