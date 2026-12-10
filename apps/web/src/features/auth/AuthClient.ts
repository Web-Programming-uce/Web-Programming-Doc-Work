export interface Identity {
  id: string;
  roles: string[];
}

export interface AuthClient {
  user: Identity | null;
  initialize(): Promise<string | undefined>;
  login(destination: string, email?: string): Promise<void>;
  register(destination: string, email?: string): Promise<void>;
  logout(): Promise<void>;
  clear(): Promise<void>;
  cancelLogin?(): Promise<void>;
  getAccessToken(): Promise<string | null>;
  renew(): Promise<string | null>;
}

export function safeDestination(value: unknown): string {
  return typeof value === "string" && /^\/(?![\\/])[^\\\s]*$/.test(value) &&
    !/^\/(login|registro)([/?#]|$)/.test(value) ? value : "/";
}
