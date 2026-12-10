import { Button, Modal } from "@skillcheck/ui";
import { Formik, Form, Field, type FormikErrors } from "formik";
import type { z } from "zod";
import type { Challenge } from "../challenges/api";
import { ApiClientError, apiFetch } from "../../shared/api/http";
import { useRefreshChallenges } from "./useAdminChallenges";
import { createChallengeSchema, difficulties, fieldsSchema, objectives } from "./challengeSchema";

type Values = z.infer<typeof createChallengeSchema>;
const fields = [
  ["id", "Identificador", undefined],
  ["title", "Título", undefined],
  ["description", "Descripción", undefined],
  ["language", "Idioma", ["ES", "EN"]],
  ["durationSeconds", "Duración (segundos)", undefined],
  ["difficulty", "Dificultad", difficulties],
  ["objective", "Objetivo", objectives],
] as const;

export function ChallengeFormDialog({ challenge, close }: { challenge?: Challenge; close: () => void }) {
  const refresh = useRefreshChallenges();
  const schema = challenge ? fieldsSchema : createChallengeSchema;
  const initialValues: Values = {
    id: challenge?.id ?? "",
    title: challenge?.title ?? "",
    description: challenge?.description ?? "",
    language: challenge?.language ?? "ES",
    durationSeconds: challenge?.durationSeconds ?? 60,
    difficulty: challenge?.difficulty ?? "EASY",
    objective: challenge?.objective ?? "PRESENTATION",
  };
  return <Formik initialValues={initialValues} validate={(values) => {
    const parsed = schema.safeParse(values);
    const errors: FormikErrors<Values> = {};
    if (!parsed.success) for (const issue of parsed.error.issues) errors[issue.path[0] as keyof Values] = issue.message;
    return errors;
  }} onSubmit={async (values, helpers) => {
    helpers.setStatus(undefined);
    try {
      const updated = await apiFetch<Challenge>(challenge ? `/challenges/${encodeURIComponent(challenge.id)}` : "/challenges", {
        method: challenge ? "PUT" : "POST",
        auth: true,
        body: schema.parse(values),
      });
      await refresh(updated.id);
      close();
    } catch (error) {
      if (error instanceof ApiClientError) {
        if (error.status === 409 && !challenge) {
          helpers.setErrors({ id: "Ya existe un reto con este identificador." });
          return;
        }
        const errors: FormikErrors<Values> = {};
        for (const { field } of error.fieldErrors) {
          if (Object.hasOwn(schema.shape, field)) errors[field as keyof Values] = "Revisa este valor.";
        }
        if (Object.keys(errors).length) {
          helpers.setErrors(errors);
          return;
        }
      }
      helpers.setStatus("No pudimos guardar el reto. Inténtalo de nuevo.");
    }
  }}>
    {({ errors, touched, isSubmitting, status }) => <Modal open title={challenge ? "Editar reto" : "Nuevo reto"}
      onOpenChange={(open) => { if (!open && !isSubmitting) close(); }} closeLabel={null}>
      <Form noValidate>
        {fields.map(([name, label, choices]) => {
          const error = touched[name] ? errors[name] : undefined;
          return <div key={name} className="workflow-field">
            <label htmlFor={`challenge-${name}`}>{label}</label>
            <Field id={`challenge-${name}`} name={name}
              as={choices ? "select" : name === "description" ? "textarea" : "input"}
              type={name === "durationSeconds" ? "number" : "text"}
              disabled={isSubmitting || (name === "id" && Boolean(challenge))}
              aria-invalid={Boolean(error)} aria-describedby={error ? `challenge-error-${name}` : undefined}>
              {choices?.map((choice) => <option key={choice} value={choice}>{choice}</option>)}
            </Field>
            {error && <p id={`challenge-error-${name}`} role="alert">{error}</p>}
          </div>;
        })}
        {status && <p role="alert">{status}</p>}
        <div className="recording-actions">
          <Button type="button" variant="secondary" disabled={isSubmitting} onClick={close}>Cancelar</Button>
          <Button type="submit" loading={isSubmitting} disabled={isSubmitting}>Guardar reto</Button>
        </div>
      </Form>
    </Modal>}
  </Formik>;
}
