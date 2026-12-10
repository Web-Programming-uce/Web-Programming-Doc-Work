
import { http, HttpResponse } from "msw/http";
import type { Challenge } from "../../features/challenges/api";

export const mockChallenges: Challenge[] = [
  {
    id: "interview",
    title: "Entrevista laboral",
    description: "Explica tus fortalezas con un ejemplo.",
    language: "ES",
    durationSeconds: 90,
    difficulty: "MEDIUM",
    objective: "INTERVIEW",
    active: true,
  },
  {
    id: "intro",
    title: "Preséntate",
    description: "Presenta tus estudios e intereses.",
    language: "ES",
    durationSeconds: 60,
    difficulty: "EASY",
    objective: "PRESENTATION",
    active: true,
  },
  {
    id: "project",
    title: "Defiende tu proyecto",
    description: "Explica el problema y la solución.",
    language: "ES",
    durationSeconds: 90,
    difficulty: "MEDIUM",
    objective: "PRESENTATION",
    active: true,
  },
];

export const handlers = [
  http.get("*/api/v1/challenges", () => {
    return HttpResponse.json(mockChallenges);
  }),

  http.get(
    "*/api/v1/challenges/:id",
    ({ params }) => {
      const challenge = mockChallenges.find(
        (item) => item.id === params.id,
      );

      if (!challenge) {
        return HttpResponse.json(
          {
            status: 404,
            error: "Not Found",
            message: "Challenge not found",
          },
          { status: 404 },
        );
      }

      return HttpResponse.json(challenge);
    },
  ),
];
