import { useReducer, useRef, type FormEvent } from "react";

export const challengeCopy = {
  title: "Presenta tu mejor idea",
  description: "Explica una idea, a quién ayudaría y qué harías para ponerla en práctica.",
  duration: "90 segundos",
  name: "Tu nombre",
  help: "Usa un nombre de ejemplo.",
  nameError: "Escribe un nombre para continuar.",
  consent: "Acepto participar en esta simulación.",
  start: "Comenzar",
  confirmTitle: "¿Comenzar el reto?",
  confirmDescription: "Vas a iniciar una simulación de 90 segundos.",
  cancel: "Cancelar",
  confirm: "Confirmar",
  success: "Simulación iniciada.",
  dismiss: "Cerrar notificación",
};

export const initialChallenge = { name: "", consent: false, touched: false, open: false, success: false };
type ChallengeState = typeof initialChallenge;
type ChallengeAction =
  | { type: "name"; value: string }
  | { type: "consent"; checked: boolean }
  | { type: "blur" | "request" | "cancel" | "confirm" | "dismiss" };

export function isChallengeReady(state: ChallengeState): boolean {
  return state.name.trim().length > 0 && state.consent;
}

export function challengeReducer(state: ChallengeState, action: ChallengeAction): ChallengeState {
  switch (action.type) {
    case "name": return { ...state, name: action.value };
    case "consent": return { ...state, consent: action.checked };
    case "blur": return { ...state, touched: true };
    case "request": return isChallengeReady(state) ? { ...state, open: true, success: false } : state;
    case "cancel": return { ...state, open: false };
    case "confirm": return state.open && isChallengeReady(state) ? { ...state, open: false, success: true } : state;
    case "dismiss": return { ...state, success: false };
  }
}

export function useChallenge() {
  const [state, dispatch] = useReducer(challengeReducer, initialChallenge);
  const start = useRef<HTMLButtonElement>(null);
  const ready = isChallengeReady(state);

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!ready) return;
    start.current?.focus();
    dispatch({ type: "request" });
  }

  function dismiss() {
    start.current?.focus();
    dispatch({ type: "dismiss" });
  }

  return {
    state,
    dispatch,
    start,
    submit,
    dismiss,
    ready,
    error: state.touched && !state.name.trim() ? challengeCopy.nameError : undefined,
  };
}
