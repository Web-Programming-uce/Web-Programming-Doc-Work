import { z } from "zod";

export const difficulties = ["EASY", "MEDIUM", "HARD"] as const;
export const objectives = ["PRESENTATION", "INTERVIEW", "GROUP"] as const;

export const fieldsSchema = z.object({
  title: z.string().trim().min(1, "Escribe el título").max(200, "Usa hasta 200 caracteres"),
  description: z.string().max(2000, "Usa hasta 2000 caracteres"),
  language: z.enum(["ES", "EN"]),
  durationSeconds: z.number().int().min(60, "Mínimo 60 segundos").max(90, "Máximo 90 segundos"),
  difficulty: z.enum(difficulties),
  objective: z.enum(objectives),
});
export const createChallengeSchema = fieldsSchema.extend({
  id: z.string().regex(/^[a-z0-9-]{3,64}$/, "Usa de 3 a 64 letras minúsculas, números o guiones"),
});
