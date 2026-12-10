import { useRef } from "react";
import { Alert, Button, Card, ChakraProvider, Checkbox, Dialog, Field, Input, Portal } from "@chakra-ui/react";
import { ChallengeIntro } from "../shared/ChallengeIntro";
import { challengeCopy as copy, useChallenge } from "../shared/challenge";
import { PageHeading } from "../shared/PageHeading";
import { chakraSystem } from "../theme/chakraSystem";

function ChakraReference() {
  const { state, dispatch, start, submit, dismiss, ready, error } = useChallenge();
  const portal = useRef<HTMLDivElement>(null);
  const cancel = useRef<HTMLButtonElement>(null);

  return (
    <div className="lab-chakra" ref={portal}>
      <Card.Root className="lab-reference" bg="labSurface" color="skill.fg" borderColor="labDivider" borderRadius="labPanel">
        <ChallengeIntro />
        <form className="lab-reference-form" noValidate onSubmit={submit}>
          <Field.Root required invalid={Boolean(error)}>
            <Field.Label fontWeight="semibold">{copy.name}</Field.Label>
            <Input colorPalette="skill" name="name" maxLength={80} value={state.name}
              bg="labSurface" borderColor="labBorder" fontFamily="body"
              onBlur={() => dispatch({ type: "blur" })}
              onChange={(event) => dispatch({ type: "name", value: event.target.value })} />
            <Field.HelperText color="labMuted">{copy.help}</Field.HelperText>
            {error && <Field.ErrorText color="labError">{error}</Field.ErrorText>}
          </Field.Root>
          <Checkbox.Root colorPalette="skill" required minH="labTarget" checked={state.consent}
            onCheckedChange={({ checked }) => dispatch({ type: "consent", checked: checked === true })}>
            <Checkbox.HiddenInput />
            <Checkbox.Control borderColor="labBorder" />
            <Checkbox.Label>{copy.consent}</Checkbox.Label>
          </Checkbox.Root>
          <Button ref={start} type="submit" className="lab-start" colorPalette="skill" disabled={!ready}>{copy.start}</Button>
        </form>
        <Dialog.Root open={state.open} onOpenChange={({ open }) => { if (!open) dispatch({ type: "cancel" }); }}
          initialFocusEl={() => cancel.current} finalFocusEl={() => start.current}
          closeOnInteractOutside={false} motionPreset="none" placement="center" lazyMount unmountOnExit>
          <Portal container={portal}>
            <Dialog.Backdrop />
            <Dialog.Positioner>
              <Dialog.Content className="lab-kit-dialog" bg="labSurface" color="skill.fg" borderRadius="labPanel">
                <Dialog.Header><Dialog.Title>{copy.confirmTitle}</Dialog.Title></Dialog.Header>
                <Dialog.Body><Dialog.Description color="labMuted">{copy.confirmDescription}</Dialog.Description></Dialog.Body>
                <Dialog.Footer className="lab-dialog-actions">
                  <Button ref={cancel} colorPalette="skill" variant="outline"
                    onClick={() => dispatch({ type: "cancel" })}>{copy.cancel}</Button>
                  <Button colorPalette="skill" onClick={() => dispatch({ type: "confirm" })}>{copy.confirm}</Button>
                </Dialog.Footer>
              </Dialog.Content>
            </Dialog.Positioner>
          </Portal>
        </Dialog.Root>
        <div role="status" aria-label="Notificaciones del reto">
          {state.success && (
            <Alert.Root role="presentation" status="success" bg="skill.muted" color="labSuccess">
              <Alert.Title>{copy.success}</Alert.Title>
              <Button colorPalette="skill" variant="ghost" onClick={dismiss}>{copy.dismiss}</Button>
            </Alert.Root>
          )}
        </div>
      </Card.Root>
    </div>
  );
}

export function Component() {
  return (
    <>
      <PageHeading title="Chakra UI" description="El mismo reto con los componentes y el sistema de diseño de Chakra UI v3." />
      <ChakraProvider value={chakraSystem}><ChakraReference /></ChakraProvider>
    </>
  );
}
