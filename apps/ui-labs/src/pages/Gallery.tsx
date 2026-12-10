import { useRef, useState } from "react";
import {
  Badge, Button, Card, Checkbox, Modal, ProgressRing, RankBadge, Select, Skeleton, Spinner,
  TextField, TimerDisplay, Toast, ToastRegion, type ButtonVariant, type Rank, type ToastEntry,
} from "@skillcheck/ui";
import { PageHeading } from "../shared/PageHeading";
import { SkillCheckReference } from "./SkillCheckReference";

const buttonVariants: ButtonVariant[] = ["primary", "secondary", "ghost", "danger"];
const ranks: Rank[] = ["iron", "bronze", "silver", "gold", "platinum", "diamond"];

export function Component() {
  const [loading, setLoading] = useState(false);
  const [showErrors, setShowErrors] = useState(false);
  const [seconds, setSeconds] = useState(45);
  const [dialog, setDialog] = useState<"regular" | "confirm" | null>(null);
  const [toast, setToast] = useState(true);
  const [toasts, setToasts] = useState<ToastEntry[]>([]);
  const nextToastId = useRef(0);
  const cancel = useRef<HTMLButtonElement>(null);

  function announce(message: string, variant: ToastEntry["variant"] = "info") {
    const id = String(nextToastId.current++);
    setToasts([{ id, message, variant, dismissLabel: "Cerrar aviso" }]);
  }

  return (
    <>
      <PageHeading title="SkillCheck UI" description="Prueba el reto de referencia y explora los componentes del producto." />
      <SkillCheckReference />
      <section className="lab-catalog" aria-labelledby="catalog-title">
        <h2 id="catalog-title">Catálogo de componentes</h2>
        <div className="lab-catalog-grid">
          <Card className="lab-sample">
            <h3>Botones</h3>
            <div className="lab-row">
              {buttonVariants.map((variant, index) => {
                const label = ["Principal", "Secundario", "Sutil", "Peligro"][index];
                return <Button key={variant} variant={variant} onClick={() => announce(`Botón ${label.toLowerCase()} activado.`)}>{label}</Button>;
              })}
            </div>
            <div className="lab-row">
              <Button size="sm" variant="secondary" onClick={() => announce("Tamaño pequeño activado.")}>Pequeño</Button>
              <Button size="md" variant="secondary" onClick={() => announce("Tamaño mediano activado.")}>Mediano</Button>
              <Button size="lg" variant="secondary" onClick={() => announce("Tamaño grande activado.")}>Grande</Button>
              <Button disabled>Deshabilitado</Button>
            </div>
          </Card>
          <Card className="lab-sample">
            <h3>Formularios</h3>
            <TextField label="Correo de ejemplo" type="email" helpText="Ejemplo: ada@example.test"
              error={showErrors ? "Ingresa un correo válido." : undefined} />
            <Select label="Idioma" defaultValue="es" error={showErrors ? "Revisa la selección." : undefined}>
              <option value="es">Español</option><option value="en">Inglés</option>
            </Select>
            <Checkbox label="Recordar selección" error={showErrors ? "Revisa la selección." : undefined} />
            <Button variant="secondary" aria-pressed={showErrors} onClick={() => setShowErrors(!showErrors)}>Mostrar errores de ejemplo</Button>
          </Card>
          <Card className="lab-sample">
            <h3>Rangos y estados</h3>
            <div className="lab-row">{ranks.map((rank) => <RankBadge key={rank} rank={rank} />)}</div>
            <div className="lab-row">
              <Badge>Borrador</Badge><Badge variant="success">Completado</Badge>
              <Badge variant="warning">Revisar</Badge><Badge variant="error">Error</Badge>
            </div>
          </Card>
          <Card className="lab-sample">
            <h3>Progreso y tiempo</h3>
            <div className="lab-row">
              <ProgressRing value={90 - seconds} max={90} label="Progreso del reto" />
              <TimerDisplay seconds={seconds} label="Tiempo restante del ejemplo" announceEverySeconds={15} />
            </div>
            <label htmlFor="seconds">Segundos restantes</label>
            <input id="seconds" type="range" min={0} max={90} value={seconds}
              onChange={(event) => setSeconds(event.target.valueAsNumber)} />
          </Card>
          <Card className="lab-sample">
            <h3>Diálogos y notificaciones</h3>
            <div className="lab-row">
              <Button variant="secondary" onClick={() => setDialog("regular")}>Abrir diálogo</Button>
              <Button variant="secondary" onClick={() => setDialog("confirm")}>Abrir confirmación</Button>
              <Button onClick={() => announce("Se guardó el ejemplo.", "success")}>Mostrar aviso</Button>
              <Button variant="ghost" onClick={() => setToast(true)}>Mostrar ejemplo de Toast</Button>
            </div>
            {toast && <Toast message="Modo de práctica disponible." dismissLabel="Cerrar ejemplo de Toast"
              onDismiss={() => setToast(false)} />}
            <ToastRegion label="Avisos del catálogo" toasts={toasts} onDismiss={() => setToasts([])} />
          </Card>
          <Card className="lab-sample">
            <h3>Estados de carga</h3>
            <div className="lab-row">
              <Button variant="secondary" aria-pressed={loading} onClick={() => setLoading(!loading)}>Alternar carga</Button>
              <Button loading={loading} onClick={() => announce("Datos disponibles.")}>Consultar ejemplo</Button>
            </div>
            <div role="status" className="lab-row">
              {loading ? <><Spinner /> Cargando ejemplo…</> : "Datos de ejemplo disponibles."}
            </div>
            {loading && <Skeleton variant="block" />}
          </Card>
        </div>
      </section>
      <Modal open={dialog === "regular"} onOpenChange={() => setDialog(null)} title="Detalles del ejemplo" closeLabel="Cerrar">
        <p>Usa Tab para recorrer el diálogo y Escape para cerrarlo.</p>
      </Modal>
      <Modal open={dialog === "confirm"} onOpenChange={() => setDialog(null)} role="alertdialog"
        title="¿Confirmar el ejemplo?" description="Puedes volver al catálogo en cualquier momento."
        initialFocusRef={cancel} closeLabel={null}>
        <div className="lab-dialog-actions">
          <Button ref={cancel} variant="secondary" onClick={() => setDialog(null)}>Cancelar</Button>
          <Button onClick={() => { setDialog(null); announce("Ejemplo confirmado.", "success"); }}>Confirmar</Button>
        </div>
      </Modal>
    </>
  );
}
