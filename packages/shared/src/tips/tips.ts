export type TipCategory = "duration" | "fillers" | "clarity" | "recovery" | "preparation";
export type ClarityCriterion = "mainIdea" | "example" | "closing";
export type ClarityMark = 0 | 0.5 | 1;
export type TipStage = "recovery" | "preparation";

export type TipCondition =
  | { readonly kind: "shortDuration" }
  | { readonly kind: "longDuration" }
  | { readonly kind: "frequentFillers" }
  | { readonly kind: "missingClarity"; readonly criterion: ClarityCriterion }
  | { readonly kind: "stage"; readonly stage: TipStage };

export interface Tip {
  readonly id: string;
  readonly category: TipCategory;
  readonly condition: TipCondition;
  readonly text: { readonly es: string; readonly en: string };
}

export interface TipContext {
  readonly durationSeconds?: number | null;
  readonly fillersPer100?: number | null;
  readonly clarity?: Partial<Record<ClarityCriterion, ClarityMark | null>> | null;
  readonly stage?: TipStage;
}

export const tips: readonly Tip[] = [
  {
    id: "duration-add-detail", category: "duration", condition: { kind: "shortDuration" },
    text: {
      es: "Después de tu argumento principal, añade un detalle que explique por qué importa.",
      en: "After your main point, add one detail that explains why it matters.",
    },
  },
  {
    id: "duration-explain-outcome", category: "duration", condition: { kind: "shortDuration" },
    text: {
      es: "Amplía tu ejemplo con una consecuencia concreta antes de cerrar.",
      en: "Build on your example with one concrete outcome before closing.",
    },
  },
  {
    id: "duration-rehearse-sections", category: "duration", condition: { kind: "shortDuration" },
    text: {
      es: "Ensaya por separado la apertura, el desarrollo y el cierre para dar espacio a cada parte.",
      en: "Rehearse the opening, body, and closing separately so each part has room.",
    },
  },
  {
    id: "duration-cut-repetition", category: "duration", condition: { kind: "longDuration" },
    text: {
      es: "Identifica una idea repetida y conserva solo la versión más clara.",
      en: "Find one repeated idea and keep only the clearest version.",
    },
  },
  {
    id: "duration-one-example", category: "duration", condition: { kind: "longDuration" },
    text: {
      es: "Elige un solo ejemplo que sostenga tu idea y reserva los demás para preguntas.",
      en: "Pick one example that supports your point and save the others for questions.",
    },
  },
  {
    id: "duration-budget-closing", category: "duration", condition: { kind: "longDuration" },
    text: {
      es: "En el siguiente ensayo, marca el momento de pasar al cierre y termina con una frase.",
      en: "On your next run, decide when to move to the closing and end with one sentence.",
    },
  },
  {
    id: "fillers-pause-between-ideas", category: "fillers", condition: { kind: "frequentFillers" },
    text: {
      es: "Prueba una pausa breve y en silencio al pasar de una idea a otra.",
      en: "Try a brief, silent pause when you move from one point to the next.",
    },
  },
  {
    id: "fillers-practice-one-transition", category: "fillers", condition: { kind: "frequentFillers" },
    text: {
      es: "Ensaya tres veces la transición más difícil con un conector como «por ejemplo».",
      en: "Practice your hardest transition three times with a signpost such as “for example.”",
    },
  },
  {
    id: "fillers-split-a-sentence", category: "fillers", condition: { kind: "frequentFillers" },
    text: {
      es: "Divide una frase larga en dos y respira al terminar la primera.",
      en: "Split one long sentence in two and take a breath after the first.",
    },
  },
  {
    id: "fillers-check-context", category: "fillers", condition: { kind: "frequentFillers" },
    text: {
      es: "Revisa una frase señalada. Si la palabra aporta significado, consérvala. Si solo llena una pausa, ensaya sin ella.",
      en: "Review one flagged phrase. Keep the word if it adds meaning. If it only fills a pause, rehearse without it.",
    },
  },
  {
    id: "clarity-state-main-idea", category: "clarity", condition: { kind: "missingClarity", criterion: "mainIdea" },
    text: {
      es: "Abre con una oración que diga qué propones y para quién.",
      en: "Open with one sentence that says what you propose and who it is for.",
    },
  },
  {
    id: "clarity-test-takeaway", category: "clarity", condition: { kind: "missingClarity", criterion: "mainIdea" },
    text: {
      es: "Escribe lo que quieres que el público recuerde y úsalo como primera frase.",
      en: "Write down what you want the audience to remember and use it as your first sentence.",
    },
  },
  {
    id: "clarity-example-sequence", category: "clarity", condition: { kind: "missingClarity", criterion: "example" },
    text: {
      es: "Cuenta un ejemplo con una situación, una acción y un resultado.",
      en: "Tell an example with a situation, an action, and an outcome.",
    },
  },
  {
    id: "clarity-connection-to-example", category: "clarity", condition: { kind: "missingClarity", criterion: "example" },
    text: {
      es: "Después de contar el ejemplo, explica en una frase cómo demuestra tu idea.",
      en: "After telling the example, explain in one sentence how it illustrates your point.",
    },
  },
  {
    id: "clarity-close-next-step", category: "clarity", condition: { kind: "missingClarity", criterion: "closing" },
    text: {
      es: "Termina proponiendo una acción concreta que el público pueda tomar.",
      en: "Close by proposing one concrete action the audience can take.",
    },
  },
  {
    id: "clarity-close-with-takeaway", category: "clarity", condition: { kind: "missingClarity", criterion: "closing" },
    text: {
      es: "Dedica la última frase a resumir tu idea con palabras distintas a las de la apertura.",
      en: "Use your last sentence to restate your idea in different words from your opening.",
    },
  },
  {
    id: "recovery-return-to-point", category: "recovery", condition: { kind: "stage", stage: "recovery" },
    text: { es: "Respira y retoma con una idea", en: "Take a breath and continue with one point" },
  },
  {
    id: "recovery-restatement", category: "recovery", condition: { kind: "stage", stage: "recovery" },
    text: {
      es: "Si pierdes el hilo, vuelve con «mi punto principal es…» y completa esa frase.",
      en: "If you lose your train of thought, say “my main point is…” and finish that sentence.",
    },
  },
  {
    id: "recovery-skip-detail", category: "recovery", condition: { kind: "stage", stage: "recovery" },
    text: {
      es: "Si no recuerdas un detalle, pasa al siguiente punto que sí puedes explicar.",
      en: "If you cannot remember a detail, move to the next point you can explain.",
    },
  },
  {
    id: "recovery-correct-briefly", category: "recovery", condition: { kind: "stage", stage: "recovery" },
    text: {
      es: "Si te equivocas al decir un dato, corrígelo en una frase corta y continúa.",
      en: "If you state a detail incorrectly, correct it in one short sentence and continue.",
    },
  },
  {
    id: "preparation-write-three-prompts", category: "preparation", condition: { kind: "stage", stage: "preparation" },
    text: {
      es: "Anota tres palabras guía para recordar la apertura, el ejemplo y el cierre.",
      en: "Write three cue words for your opening, example, and closing.",
    },
  },
  {
    id: "preparation-time-a-run", category: "preparation", condition: { kind: "stage", stage: "preparation" },
    text: {
      es: "Haz un ensayo cronometrado en voz alta antes de grabar.",
      en: "Do one timed rehearsal out loud before recording.",
    },
  },
  {
    id: "preparation-check-audio", category: "preparation", condition: { kind: "stage", stage: "preparation" },
    text: {
      es: "Elige un lugar tranquilo y comprueba que el micrófono capte tu voz con claridad.",
      en: "Choose a quiet spot and check that your microphone picks up your voice clearly.",
    },
  },
  {
    id: "preparation-define-technical-word", category: "preparation", condition: { kind: "stage", stage: "preparation" },
    text: {
      es: "Elige un término técnico del reto y prepara una explicación sencilla para tu público.",
      en: "Pick one technical term from the challenge and prepare a plain-language explanation for your audience.",
    },
  },
  {
    id: "preparation-compare-rehearsals", category: "preparation", condition: { kind: "stage", stage: "preparation" },
    text: {
      es: "Elige una sola mejora para el segundo ensayo, como explicar mejor el ejemplo.",
      en: "Choose one improvement for your second rehearsal, such as explaining the example more clearly.",
    },
  },
];

function isMeasured(value: number | null | undefined): value is number {
  return typeof value === "number" && Number.isFinite(value) && value >= 0;
}

/** Filters the auxiliary catalog without estimating measurements or choosing the official backend tip. */
export function getApplicableTips(context: TipContext): readonly Tip[] {
  const { durationSeconds, fillersPer100, clarity, stage } = context;
  return tips.filter(({ condition }) => {
    switch (condition.kind) {
      case "shortDuration": return isMeasured(durationSeconds) && durationSeconds < 60;
      case "longDuration": return isMeasured(durationSeconds) && durationSeconds > 90;
      case "frequentFillers": return isMeasured(fillersPer100) && fillersPer100 > 5;
      case "missingClarity": return clarity?.[condition.criterion] === 0;
      case "stage": return stage === condition.stage;
    }
  });
}
