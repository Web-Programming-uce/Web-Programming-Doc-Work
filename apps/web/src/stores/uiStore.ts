
import { create } from "zustand";

export type Language = "ES" | "EN";

export type ToastType =
  | "success"
  | "error"
  | "warning"
  | "info";

export interface Toast {
  id: string;
  message: string;
  type: ToastType;
}

interface UIState {
  language: Language;
  toasts: Toast[];

  setLanguage: (language: Language) => void;

  addToast: (
    message: string,
    type?: ToastType,
  ) => void;

  removeToast: (id: string) => void;

  clearToasts: () => void;
}

const LANGUAGE_STORAGE_KEY = "skillcheck-language";

function getStoredLanguage(): Language {
  try {
    const language = localStorage.getItem(
      LANGUAGE_STORAGE_KEY,
    );

    return language === "EN" ? "EN" : "ES";
  } catch {
    return "ES";
  }
}

function saveLanguage(language: Language): void {
  try {
    localStorage.setItem(
      LANGUAGE_STORAGE_KEY,
      language,
    );
  } catch {
    // Keep the current session usable when storage is unavailable.
  }
}

export const useUIStore = create<UIState>((set) => ({
  language: getStoredLanguage(),

  toasts: [],

  setLanguage: (language) => {
    saveLanguage(language);
    set({ language });
  },

  addToast: (message, type = "info") => {
    const toast: Toast = {
      id: crypto.randomUUID(),
      message,
      type,
    };

    set((state) => ({
      toasts: [...state.toasts, toast],
    }));
  },

  removeToast: (id) => {
    set((state) => ({
      toasts: state.toasts.filter(
        (toast) => toast.id !== id,
      ),
    }));
  },

  clearToasts: () => {
    set({ toasts: [] });
  },
}));
