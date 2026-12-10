import { ToastRegion as SharedToastRegion } from "@skillcheck/ui";
import { useUIStore } from "../../stores/uiStore";
import { useOnlineStatus } from "./useOnlineStatus";

export function ToastRegion() {
  const { toasts, language, removeToast } = useUIStore();
  const online = useOnlineStatus();
  return <>
    {!online && <p className="workflow-offline" role="status">{language === "ES" ? "Sin conexión" : "Offline"}</p>}
    <SharedToastRegion
      label={language === "ES" ? "Notificaciones" : "Notifications"}
      toasts={toasts.map(({ id, message, type }) => ({ id, message, variant: type }))}
      onDismiss={removeToast}
    />
  </>;
}
