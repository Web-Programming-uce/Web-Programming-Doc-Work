import { useRef } from "react";
import { Button, Card, Checkbox, Modal, TextField, ToastRegion } from "@skillcheck/ui";
import { ChallengeIntro } from "../shared/ChallengeIntro";
import { challengeCopy as copy, useChallenge } from "../shared/challenge";

export function SkillCheckReference() {
  const { state, dispatch, start, submit, dismiss, ready, error } = useChallenge();
  const cancel = useRef<HTMLButtonElement>(null);
  return (
    <Card className="lab-reference">
      <ChallengeIntro />
      <form className="lab-reference-form" noValidate onSubmit={submit}>
        <TextField label={copy.name} id="challenge-name" name="name" required maxLength={80}
          value={state.name} helpText={copy.help} error={error}
          onBlur={() => dispatch({ type: "blur" })}
          onChange={(event) => dispatch({ type: "name", value: event.target.value })} />
        <Checkbox label={copy.consent} required checked={state.consent}
          onChange={(event) => dispatch({ type: "consent", checked: event.target.checked })} />
        <Button ref={start} type="submit" className="lab-start" disabled={!ready}>{copy.start}</Button>
      </form>
      <Modal open={state.open} onOpenChange={() => dispatch({ type: "cancel" })}
        title={copy.confirmTitle} description={copy.confirmDescription}
        closeLabel={null} initialFocusRef={cancel}>
        <div className="lab-dialog-actions">
          <Button ref={cancel} variant="secondary" onClick={() => dispatch({ type: "cancel" })}>{copy.cancel}</Button>
          <Button onClick={() => dispatch({ type: "confirm" })}>{copy.confirm}</Button>
        </div>
      </Modal>
      <ToastRegion label="Notificaciones del reto" toasts={state.success ? [{
        id: "challenge-success", variant: "success", message: copy.success, dismissLabel: copy.dismiss,
      }] : []} onDismiss={dismiss} />
    </Card>
  );
}
