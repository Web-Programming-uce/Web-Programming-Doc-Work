
export interface FieldError {
  field: string;
  message: string;
}

export class ApiClientError extends Error {
  constructor(
    public readonly status: number,
    message: string,
    public readonly fieldErrors: FieldError[] = [],
  ) {
    super(message);
    this.name = "ApiClientError";
  }
}

export class NetworkError extends Error {
  constructor(message = "Unable to connect to the server") {
    super(message);
    this.name = "NetworkError";
  }
}

export class TimeoutError extends Error {
  constructor(message = "The request exceeded the time limit") {
    super(message);
    this.name = "TimeoutError";
  }
}

type TokenGetter = () => string | null | Promise<string | null>;

let tokenGetter: TokenGetter = () => null;

export function setTokenGetter(getter: TokenGetter): void {
  tokenGetter = getter;
}

interface SessionTransport {
  token: TokenGetter;
  renew: TokenGetter;
  signal: () => AbortSignal;
  mock: boolean;
}
let sessionTransport: SessionTransport | undefined;
export function configureSession(transport?: SessionTransport) { sessionTransport = transport; }
export function getSessionSignal() { return sessionTransport?.signal(); }
export async function getSessionToken() { return (sessionTransport?.token ?? tokenGetter)(); }
export function protectedApiUrl(path: string) {
  return sessionTransport?.mock ? `/mock-session/api/v1${path}` : getApiUrl(path);
}
export interface ApiFetchOptions {
  idempotencyKey?: string;
  method?: "GET" | "POST" | "PUT" | "PATCH" | "DELETE";
  body?: unknown;
  signal?: AbortSignal;
  auth?: boolean;
}

export function getApiUrl(path: string): string {
  const origin =
    import.meta.env.VITE_API_BASE_URL?.trim().replace(/\/+$/, "") ?? "";

  const normalizedPath = path.startsWith("/") ? path : `/${path}`;

  return `${origin}/api/v1${normalizedPath}`;
}

function parseFieldErrors(value: unknown): FieldError[] {
  if (!Array.isArray(value)) return [];

  return value.filter((item): item is FieldError => {
    if (typeof item !== "object" || item === null) return false;

    const fieldError = item as Record<string, unknown>;

    return (
      typeof fieldError.field === "string" &&
      typeof fieldError.message === "string"
    );
  });
}

export async function apiFetch<T>(
  path: string,
  options: ApiFetchOptions = {},
): Promise<T> {
  const {
    method = "GET",
    body,
    signal: requestSignal,
    auth = false,
  } = options;

  const transport = auth ? sessionTransport : undefined;
  const sessionSignal = transport?.signal();
  const signal = requestSignal && sessionSignal ? AbortSignal.any([requestSignal, sessionSignal]) :
    requestSignal ?? sessionSignal;
  const controller = new AbortController();
  let timedOut = false;

  const abortRequest = () => {
    controller.abort(signal?.reason);
  };

  if (signal?.aborted) {
    abortRequest();
  } else {
    signal?.addEventListener("abort", abortRequest, { once: true });
  }

  const timeout = setTimeout(() => {
    timedOut = true;
    controller.abort();
  }, 15_000);

  try {
    const headers: Record<string, string> = {
      Accept: "application/json",
    };

    if (auth) {
      const token = await getSessionToken();

      if (!token) {
        throw new ApiClientError(401, "Authentication required");
      }

      headers.Authorization = `Bearer ${token}`;
    }

    if (body !== undefined) {
      headers["Content-Type"] = "application/json";
    }

    if (options.idempotencyKey) headers["Idempotency-Key"] = options.idempotencyKey;
    const send = () => fetch(auth && transport?.mock ? `/mock-session/api/v1${path}` : getApiUrl(path), {
      method,
      headers,
      body: body === undefined ? undefined : JSON.stringify(body),
      credentials: "omit",
      signal: controller.signal,
    });

    controller.signal.throwIfAborted();
    let response = await send();
    if (response.status === 401 && transport) {
      controller.signal.throwIfAborted();
      const latest = await transport.token();
      const token = latest && headers.Authorization !== `Bearer ${latest}` ? latest : await transport.renew();
      if (token && method === "GET") {
        controller.signal.throwIfAborted();
        headers.Authorization = `Bearer ${token}`;
        response = await send();
      }
    }

    if (!response.ok) {
      const payload: unknown = await response.json().catch(() => null);

      const error =
        typeof payload === "object" && payload !== null
          ? (payload as Record<string, unknown>)
          : {};

      throw new ApiClientError(
        response.status,
        typeof error.message === "string"
          ? error.message
          : `HTTP ${response.status}`,
        parseFieldErrors(error.fieldErrors),
      );
    }

    if (response.status === 204 || response.status === 205) {
      return undefined as T;
    }

    return (await response.json()) as T;
  } catch (error) {
    if (signal?.aborted) {
      throw signal.reason ?? error;
    }

    if (timedOut) {
      throw new TimeoutError();
    }

    if (error instanceof ApiClientError) {
      throw error;
    }

    if (error instanceof TypeError) {
      throw new NetworkError();
    }

    throw error;
  } finally {
    clearTimeout(timeout);
    signal?.removeEventListener("abort", abortRequest);
  }
}
