import { apiFetch } from "../../shared/api/http";
import type { Rank } from "@skillcheck/shared/rank";

export const attemptStatuses = ["CREATED", "UPLOADED", "PROCESSING", "SCORED", "REVIEW_REQUIRED", "FAILED"] as const;
export type AttemptStatus = typeof attemptStatuses[number];
export const statusLabels: Record<AttemptStatus, string> = {
  CREATED: "Creado", UPLOADED: "Enviado", PROCESSING: "Procesando", SCORED: "Evaluado",
  REVIEW_REQUIRED: "Requiere revisión", FAILED: "Error",
};
export const isPendingAttempt = (status: AttemptStatus | undefined) =>
  status === "UPLOADED" || status === "PROCESSING";

export interface AttemptSummary {
  id: string;
  challengeId: string;
  language: "ES" | "EN";
  status: AttemptStatus;
  durationMs: number | null;
  createdAt: string;
}

export interface Attempt extends AttemptSummary {
  updatedAt: string;
  expiresAt: string;
  score?: AttemptScore;
}

export interface AttemptScore {
  total: number;
  rank: Uppercase<Rank>;
  duration: { score: number; seconds: number | null };
  fillers: {
    score: number;
    per100Words: number;
    wordCount: number;
    confirmed: { word: string; count: number }[];
  };
  clarity: {
    score: number;
    mainIdea: number;
    example: number;
    closing: number;
    evidence: { criterion: string; span: string }[];
  };
  transcript: string;
  tip: string;
  methodology: { stt: string; llm: string; promptVersion: string; rubricVersion: string };
}

export interface Page<T> {
  content: T[];
  page: number;
  size: number;
  totalElements: number;
  totalPages: number;
}

export const attemptKey = (id: string) => ["attempt", id] as const;
export function getAttempt(id: string, signal?: AbortSignal) {
  return apiFetch<Attempt>(`/attempts/${encodeURIComponent(id)}`, { auth: true, signal });
}
export const isAttemptId = (value: unknown): value is string =>
  typeof value === "string" && /^[a-f\d]{8}(?:-[a-f\d]{4}){3}-[a-f\d]{12}$/i.test(value);
