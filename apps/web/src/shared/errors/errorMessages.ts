import { ApiClientError, NetworkError, TimeoutError } from "../api/http";
import { useUIStore, type Language } from "../../stores/uiStore";

const messages = {
  ES: {
    400: "Revisa los datos e inténtalo de nuevo.",
    401: "Tu sesión venció. Vuelve a iniciar sesión.",
    403: "Sin permiso",
    404: "No encontramos el recurso.",
    409: "Los datos cambiaron. Actualiza e inténtalo de nuevo.",
    413: "El archivo supera el tamaño permitido.",
    429: "Demasiadas solicitudes. Inténtalo en unos instantes.",
    network: "No pudimos conectar con el servidor.",
    timeout: "La solicitud tardó demasiado.",
    server: "El servicio no está disponible. Inténtalo de nuevo.",
    unknown: "Ocurrió un error. Inténtalo de nuevo.",
  },
  EN: {
    400: "Check the submitted information and try again.",
    401: "Your session expired. Sign in again.",
    403: "Permission denied.",
    404: "We could not find that resource.",
    409: "The data changed. Refresh and try again.",
    413: "The file exceeds the allowed size.",
    429: "Too many requests. Try again shortly.",
    network: "We could not connect to the server.",
    timeout: "The request took too long.",
    server: "The service is unavailable. Try again.",
    unknown: "Something went wrong. Try again.",
  },
};

export function errorMessage(error: unknown, language: Language) {
  const localized = messages[language];
  if (error instanceof NetworkError) return localized.network;
  if (error instanceof TimeoutError) return localized.timeout;
  if (error instanceof ApiClientError) {
    if (error.status >= 500) return localized.server;
    if (Object.hasOwn(localized, error.status)) return localized[error.status as 400];
  }
  return localized.unknown;
}

export function notifyRequestError(error: unknown, inline?: unknown) {
  if (inline || (error instanceof Error && error.name === "AbortError")) return;
  if (error instanceof ApiClientError && (error.status === 401 || error.fieldErrors.length)) return;
  const ui = useUIStore.getState();
  const message = errorMessage(error, ui.language);
  if (!ui.toasts.some((toast) => toast.message === message)) ui.addToast(message, "error");
}
