// FILE: api/client.ts - the ONLY place that calls the backend with fetch. Pages use `api.get(...)`, never fetch directly.
// Thin fetch wrapper: adds the JWT, parses JSON and turns the API error shape into an ApiError.
const BASE = (import.meta.env.VITE_API_URL || '') + '/api';
// The browser keeps the login token here so it survives a page refresh.
const TOKEN_KEY = 'wr_token';

// Our own error type: pages can check error.status (like 403) and read error.details (like the price).
export class ApiError extends Error {
  status: number;
  code: string;
  details?: unknown;

  constructor(status: number, code: string, message: string, details?: unknown) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

// try/catch: localStorage can be blocked (private mode), and the app must keep working without it.
export const tokenStore = {
  get: (): string | null => {
    try {
      return localStorage.getItem(TOKEN_KEY);
    } catch {
      return null;
    }
  },
  set: (token: string): void => {
    try {
      localStorage.setItem(TOKEN_KEY, token);
    } catch {
      /* storage unavailable */
    }
  },
  clear: (): void => {
    try {
      localStorage.removeItem(TOKEN_KEY);
    } catch {
      /* storage unavailable */
    }
  },
};

type Query = Record<string, string | number | undefined | null>;

interface ErrorBody {
  error?: { code?: string; message?: string; details?: unknown };
}

async function request<T>(method: string, path: string, options: { body?: unknown; query?: Query } = {}): Promise<T> {
  const { body, query } = options;
  // Build "?q=...&page=2", skipping empty values.
  const entries = Object.entries(query ?? {}).filter(([, v]) => v !== '' && v != null) as [string, string | number][];
  const qs = entries.length ? '?' + new URLSearchParams(entries.map(([k, v]) => [k, String(v)])) : '';
  const headers: Record<string, string> = {};
  const token = tokenStore.get();
  // Send the login token on every request (the backend's `authenticate` / `optionalAuth` read it).
  if (token) headers.Authorization = `Bearer ${token}`;
  if (body !== undefined) headers['Content-Type'] = 'application/json';

  let res: Response;
  try {
    res = await fetch(`${BASE}${path}${qs}`, {
      method,
      headers,
      body: body !== undefined ? JSON.stringify(body) : undefined,
    });
  // fetch only rejects when the network fails (no status at all), hence status 0.
  } catch {
    throw new ApiError(0, 'NETWORK_ERROR', 'Cannot reach the server. Please try again in a moment.');
  }
  // 204 = "done, no content" (like after DELETE), so there is no JSON to read.
  const data: unknown = res.status === 204 ? null : await res.json().catch(() => null);
  // fetch does NOT throw on 4xx/5xx. We throw an ApiError ourselves, copying the backend's { error: {code, message, details} }.
  if (!res.ok) {
    const e = (data as ErrorBody | null)?.error;
    throw new ApiError(res.status, e?.code ?? 'ERROR', e?.message ?? 'Something went wrong', e?.details);
  }
  return data as T;
}

// Generic <T>: the page says what shape it expects, like api.get<WorkDetail>(...). TypeScript trusts it; it does not check at runtime.
export const api = {
  get: <T>(path: string, query?: Query) => request<T>('GET', path, { query }),
  post: <T>(path: string, body?: unknown) => request<T>('POST', path, { body }),
  put: <T>(path: string, body?: unknown) => request<T>('PUT', path, { body }),
  patch: <T>(path: string, body?: unknown) => request<T>('PATCH', path, { body }),
  delete: <T>(path: string) => request<T>('DELETE', path),
};
