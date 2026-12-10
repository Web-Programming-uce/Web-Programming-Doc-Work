import { z } from "zod";

export const loginSchema = z.object({
  email: z.email("Ingresa un correo electrónico válido"),
  password: z.string().min(8, "Ingresa al menos 8 caracteres"),
});

export const registrationSchema = loginSchema.extend({
  displayName: z.string().trim().min(1, "Ingresa tu nombre"),
  confirmation: z.string(),
}).refine((value) => value.password === value.confirmation, {
  path: ["confirmation"],
  message: "Las contraseñas no coinciden",
});

export const preferencesSchema = z.object({
  preferredLanguage: z.enum(["ES", "EN"]),
  audioRetentionDays: z.number().int().min(1).max(30, "Selecciona entre 1 y 30 días"),
  weeklyReportOptIn: z.boolean(),
});
