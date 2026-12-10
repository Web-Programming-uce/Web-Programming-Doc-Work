import { zodResolver } from "@hookform/resolvers/zod";
import messages from "@skillcheck/shared/i18n/es.json";
import { Button, Checkbox } from "@skillcheck/ui";
import { useForm } from "react-hook-form";
import { z } from "zod";

const consentSchema = z.object({
  consent: z.boolean().refine((value) => value, {
    message: "Debes aceptar el consentimiento para continuar.",
  }),
});

type ConsentValues = z.infer<typeof consentSchema>;

interface ConsentFormProps {
  busy: boolean;
  locked?: boolean;
  canRequest: boolean;
  onConsentChange: (consent: boolean) => void;
  onRequest: () => Promise<void>;
}

export function ConsentForm({ busy, locked = false, canRequest, onConsentChange, onRequest }: ConsentFormProps) {
  const { register, handleSubmit, watch, formState: { errors } } = useForm<ConsentValues>({
    resolver: zodResolver(consentSchema),
    defaultValues: { consent: false },
  });
  const consent = watch("consent");
  const field = register("consent");

  return (
    <form onSubmit={handleSubmit(async () => { if (!busy && canRequest) await onRequest(); })} noValidate>
      <fieldset className="recording-consent">
        <legend>Consentimiento de grabación</legend>
        <Checkbox
          {...field}
          disabled={locked}
          label={messages.privacy.recordingConsent}
          error={errors.consent?.message}
          onChange={(event) => {
            void field.onChange(event);
            onConsentChange(event.target.checked);
          }}
        />
        {(canRequest || busy) && <Button type="submit" size="lg" disabled={!consent || !canRequest || busy} loading={busy}>
          Permitir micrófono
        </Button>}
      </fieldset>
    </form>
  );
}
