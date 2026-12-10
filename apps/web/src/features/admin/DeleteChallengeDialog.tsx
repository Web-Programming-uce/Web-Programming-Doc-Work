import { Button, Modal } from "@skillcheck/ui";
import type { Challenge } from "../challenges/api";
import { useDeleteChallenge } from "./useAdminChallenges";
import { ApiClientError } from "../../shared/api/http";

export function DeleteChallengeDialog({ challenge, close }: { challenge: Challenge; close: () => void }) {
  const deletion = useDeleteChallenge();
  return <Modal open title="¿Desactivar reto?" role="alertdialog" closeLabel={null}
    description={`El reto ${challenge.title} se ocultará del catálogo. Los intentos existentes se conservarán.`}
    onOpenChange={(open) => { if (!open && !deletion.isPending) close(); }}>
    {deletion.isError && <p role="alert">{deletion.error instanceof ApiClientError && deletion.error.status === 409 ?
      "El servidor impidió desactivar este reto." : "No pudimos desactivar el reto. Inténtalo de nuevo."}</p>}
    <div className="recording-actions">
      <Button onClick={close} variant="secondary" disabled={deletion.isPending}>Cancelar</Button>
      <Button variant="danger" disabled={deletion.isPending} loading={deletion.isPending}
        onClick={() => { if (!deletion.isPending) deletion.mutate(challenge.id, { onSuccess: close }); }}>
        Desactivar
      </Button>
    </div>
  </Modal>;
}
