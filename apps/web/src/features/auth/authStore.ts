import { create } from "zustand";
import type { AuthClient, Identity } from "./AuthClient";

interface AuthState {
  user: Identity | null;
  status: "initializing" | "anonymous" | "authenticated";
  client: AuthClient | null;
  signOut: () => Promise<void>;
  completeSignIn: () => Promise<boolean>;
}

export const useAuthStore = create<AuthState>(() => ({
  user: null,
  status: "initializing",
  client: null,
  signOut: async () => {},
  completeSignIn: async () => false,
}));
