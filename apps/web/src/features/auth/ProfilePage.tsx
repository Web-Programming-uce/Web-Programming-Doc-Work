import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Button, Checkbox, Select, TextField } from "@skillcheck/ui";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import type { z } from "zod";
import { ApiClientError, apiFetch } from "../../shared/api/http";
import { preferencesSchema } from "./schemas";

type Preferences = z.infer<typeof preferencesSchema>;
interface Profile {
  id: string;
  email: string;
  displayName: string;
  roles: string[];
  entitlement: string;
  preferences: Preferences;
}

export function ProfilePage() {
  const profile = useQuery({
    queryKey: ["me"],
    meta: { inlineError: true },
    queryFn: ({ signal }) => apiFetch<Profile>("/me", { auth: true, signal }),
  });

  return <section className="grid max-w-lg gap-ui-md py-8">
    <h1>Perfil</h1>
    {profile.isPending ? <p role="status">Cargando perfil…</p> : profile.data ?
      <PreferencesForm profile={profile.data} /> :
      <div>
        <p role="alert">No pudimos cargar tu perfil.</p>
        <Button variant="secondary" onClick={() => void profile.refetch()}>Reintentar</Button>
      </div>}
  </section>;
}

function PreferencesForm({ profile }: { profile: Profile }) {
  const queries = useQueryClient();
  const { register, handleSubmit, setError, reset, formState: { errors } } = useForm<Preferences>({
    resolver: zodResolver(preferencesSchema),
    defaultValues: profile.preferences,
  });
  const save = useMutation({
    meta: { inlineError: true },
    mutationFn: (body: Preferences) => apiFetch<Profile>("/me/preferences", { auth: true, method: "PUT", body }),
    onSuccess: (updated) => {
      queries.setQueryData(["me"], updated);
      reset(updated.preferences);
    },
    onError: (error) => {
      if (error instanceof ApiClientError && error.fieldErrors.length) {
        for (const { field } of error.fieldErrors) {
          if (Object.hasOwn(preferencesSchema.shape, field)) {
            setError(field as keyof Preferences, { message: "Revisa este valor." }, { shouldFocus: true });
          }
        }
      }
    },
  });

  return <>
    <p>{profile.displayName} · {profile.email}</p>
    <p>Plan: {profile.entitlement}</p>
    <form className="grid gap-ui-md" noValidate onSubmit={handleSubmit((values) => { if (!save.isPending) save.mutate(values); })}>
      <Select label="Idioma preferido" {...register("preferredLanguage")} error={errors.preferredLanguage?.message}>
        <option value="ES">Español</option><option value="EN">Inglés</option>
      </Select>
      <TextField label="Retención de audio (días)" type="number" min={1} max={30}
        error={errors.audioRetentionDays?.message}
        {...register("audioRetentionDays", { valueAsNumber: true })} />
      <Checkbox label="Recibir informe semanal" {...register("weeklyReportOptIn")} error={errors.weeklyReportOptIn?.message} />
      <Button className="justify-self-start" type="submit" loading={save.isPending}>Guardar preferencias</Button>
      {save.isError && !Object.keys(errors).length && <p role="alert">No pudimos guardar tus preferencias.</p>}
      {save.isSuccess && <p role="status">Preferencias guardadas.</p>}
    </form>
  </>;
}
