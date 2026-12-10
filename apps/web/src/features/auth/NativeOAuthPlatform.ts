import { Capacitor, registerPlugin } from "@capacitor/core";
import { invoke, isTauri } from "@tauri-apps/api/core";

export type NativePlatform = "android" | "windows";

interface AuthorizationRequest {
  url: string;
  state: string;
}

export interface NativeOAuthBridge {
  prepare(): Promise<{ redirectUri: string }>;
  authorize(request: AuthorizationRequest): Promise<{ url: string }>;
  cancel(): Promise<void>;
  openLogout(request: { url: string }): Promise<void>;
}

export function runningNativePlatform(): NativePlatform | "unsupported" | null {
  if (Capacitor.isNativePlatform()) return Capacitor.getPlatform() === "android" ? "android" : "unsupported";
  return isTauri() ? "windows" : null;
}

export function nativeOAuthBridge(platform: NativePlatform): NativeOAuthBridge | null {
  if (runningNativePlatform() !== platform) return null;
  if (platform === "android") return registerPlugin<NativeOAuthBridge>("SkillCheckNativeOAuth");
  return {
    prepare: () => invoke("native_oauth_prepare"),
    authorize: ({ url, state }) => invoke("native_oauth_authorize", { url, state }),
    cancel: () => invoke("native_oauth_cancel"),
    openLogout: ({ url }) => invoke("native_oauth_open_logout", { url }),
  };
}

export function isNativeRedirect(platform: NativePlatform, value: string): boolean {
  if (platform === "android") return value === "edu.uce.skillcheck.mobile:/oauth/callback";
  return /^http:\/\/127\.0\.0\.1:[1-9]\d{0,4}\/oauth\/callback$/.test(value)
    && new URL(value).port !== "";
}
