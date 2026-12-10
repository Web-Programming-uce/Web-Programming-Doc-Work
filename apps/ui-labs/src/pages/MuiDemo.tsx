import Alert from "@mui/material/Alert";
import Button from "@mui/material/Button";
import Card from "@mui/material/Card";
import Checkbox from "@mui/material/Checkbox";
import Dialog from "@mui/material/Dialog";
import DialogActions from "@mui/material/DialogActions";
import DialogContent from "@mui/material/DialogContent";
import DialogContentText from "@mui/material/DialogContentText";
import DialogTitle from "@mui/material/DialogTitle";
import FormControlLabel from "@mui/material/FormControlLabel";
import TextField from "@mui/material/TextField";
import { ThemeProvider as MuiProvider } from "@mui/material/styles";
import { useTheme } from "@skillcheck/ui";
import { ChallengeIntro } from "../shared/ChallengeIntro";
import { challengeCopy as copy, useChallenge } from "../shared/challenge";
import { PageHeading } from "../shared/PageHeading";
import { muiTheme } from "../theme/muiTheme";

function MuiReference() {
  const { state, dispatch, start, submit, dismiss, ready, error } = useChallenge();
  const { resolvedTheme } = useTheme();

  return (
    <div data-lab-mui={resolvedTheme}>
      <Card variant="outlined" className="lab-reference" sx={{ borderRadius: "var(--sc-radius-lg)" }}>
        <ChallengeIntro />
        <form className="lab-reference-form" noValidate onSubmit={submit}>
          <TextField id="challenge-name" name="name" required label={copy.name} value={state.name}
            error={Boolean(error)} helperText={error ? <>{copy.help}<br /><span>{error}</span></> : copy.help}
            slotProps={{ htmlInput: { maxLength: 80 } }}
            onBlur={() => dispatch({ type: "blur" })}
            onChange={(event) => dispatch({ type: "name", value: event.target.value })} />
          <FormControlLabel label={copy.consent} sx={{ m: 0, minHeight: "max(44px, var(--sc-min-target-size))" }}
            control={<Checkbox checked={state.consent} slotProps={{ input: { required: true } }}
              onChange={(event) => dispatch({ type: "consent", checked: event.target.checked })} />} />
          <Button ref={start} variant="contained" disableElevation type="submit" className="lab-start" disabled={!ready}>{copy.start}</Button>
        </form>
        <Dialog open={state.open} data-lab-mui={resolvedTheme} aria-labelledby="mui-confirm-title"
          aria-describedby="mui-confirm-description"
          onClose={(_event, reason) => { if (reason !== "backdropClick") dispatch({ type: "cancel" }); }}>
          <DialogTitle id="mui-confirm-title">{copy.confirmTitle}</DialogTitle>
          <DialogContent>
            <DialogContentText id="mui-confirm-description">{copy.confirmDescription}</DialogContentText>
          </DialogContent>
          <DialogActions className="lab-dialog-actions">
            <Button autoFocus variant="outlined" onClick={() => dispatch({ type: "cancel" })}>{copy.cancel}</Button>
            <Button variant="contained" disableElevation onClick={() => dispatch({ type: "confirm" })}>{copy.confirm}</Button>
          </DialogActions>
        </Dialog>
        <div role="status" aria-label="Notificaciones del reto">
          {state.success && (
            <Alert severity="success" role="presentation" sx={{ backgroundColor: "var(--sc-color-surface-raised)", color: "var(--sc-color-success-text)" }}
              action={<Button onClick={dismiss}>{copy.dismiss}</Button>}>
              {copy.success}
            </Alert>
          )}
        </div>
      </Card>
    </div>
  );
}

export function Component() {
  return (
    <>
      <PageHeading title="Material UI" description="El mismo reto con los componentes y esquemas de color de Material UI." />
      <MuiProvider theme={muiTheme} colorSchemeNode={null} storageManager={null} noSsr>
        <MuiReference />
      </MuiProvider>
    </>
  );
}
