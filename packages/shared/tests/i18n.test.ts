import en from "@skillcheck/shared/i18n/en.json";
import es from "@skillcheck/shared/i18n/es.json";
import { describe, expect, it } from "vitest";

function flatten(input: object, parent = "", messages = new Map<string, string>()): Map<string, string> {
  for (const [key, value] of Object.entries(input)) {
    const path = parent ? `${parent}.${key}` : key;
    if (typeof value === "string") {
      messages.set(path, value);
    } else if (value && typeof value === "object" && !Array.isArray(value) && Object.keys(value).length) {
      flatten(value, path, messages);
    } else {
      throw new Error(`Expected a translation string or a nonempty group at ${path}.`);
    }
  }
  return messages;
}

const messages = { es: flatten(es), en: flatten(en) };
const requiredSpanish = {
  "catalog.practice": "Practicar",
  "common.retry": "Reintentar",
  "permissions.allowMicrophone": "Permitir micrófono",
  "recording.timeRemaining": "Tiempo restante",
  "recording.start": "Comenzar a grabar",
  "recording.stop": "Detener grabación",
  "recording.redo": "Repetir",
  "recording.send": "Enviar grabación",
  "permissions.microphoneDenied": "No pudimos acceder al micrófono",
  "results.title": "Resultados",
  "results.total": "Puntaje total",
  "results.methodology": "Cómo se evaluó",
  "results.failed": "No pudimos evaluar tu audio",
  "history.title": "Historial",
  "common.language": "Idioma",
  "common.status": "Estado",
  "pagination.label": "Paginación",
  "pagination.previous": "Anterior",
  "pagination.next": "Siguiente",
  "auth.email": "Correo electrónico",
  "auth.password": "Contraseña",
  "auth.login": "Iniciar sesión",
  "auth.logout": "Cerrar sesión",
  "errors.http403": "Sin permiso",
  "admin.title": "Administrar retos",
  "admin.newChallenge": "Nuevo reto",
  "admin.edit": "Editar",
  "dashboard.title": "Panel",
  "errors.network": "Sin conexión",
  "privacy.recordingConsent": "Acepto que mi voz se grabe para recibir retroalimentación",
  "recording.shortWarning": "Tu grabación durará menos de 60 s y reducirá tu puntaje de duración",
};

describe("Spanish and English translation resources", () => {
  it("have matching keys at every level", () => {
    expect([...messages.es.keys()].sort()).toEqual([...messages.en.keys()].sort());
  });

  it("have no empty translations and keep every placeholder, including repeated placeholders", () => {
    const placeholders = (value: string) => [...value.matchAll(/\{[\w]+\}/g)].map(([key]) => key).sort();
    for (const [key, spanish] of messages.es) {
      const english = messages.en.get(key);
      expect(spanish.trim(), key).not.toBe("");
      expect(english?.trim(), key).toBeTruthy();
      expect(placeholders(english ?? ""), key).toEqual(placeholders(spanish));
    }
  });

  it("preserve the required Spanish labels and notices", () => {
    for (const [key, value] of Object.entries(requiredSpanish)) {
      expect(messages.es.get(key), key).toBe(value);
    }
  });

  it("cover the required HTTP, network and evaluation states", () => {
    const required = [
      "errors.http400", "errors.http401", "errors.http403", "errors.http404", "errors.http409",
      "errors.http429", "errors.http5xx", "errors.network", "errors.timeout",
      "evaluation.CREATED", "evaluation.UPLOADED", "evaluation.PROCESSING", "evaluation.SCORED",
      "evaluation.REVIEW_REQUIRED", "evaluation.FAILED",
      "navigation.home", "catalog.empty", "recording.timeRemaining", "results.title", "history.title",
      "auth.login", "auth.register", "profile.title", "admin.title", "dashboard.title",
      "accessibility.skipToContent", "notifications.preferencesSaved", "confirmations.deleteChallenge",
      "permissions.microphoneDenied", "privacy.recordingConsent", "loading.catalog",
    ];
    for (const locale of Object.values(messages)) {
      for (const key of required) expect(locale.get(key), key).toBeTruthy();
    }
  });
});
