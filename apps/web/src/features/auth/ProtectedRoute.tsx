import { Navigate, Outlet, useLocation } from "react-router-dom";
import { useAuthStore } from "./authStore";

export function ProtectedRoute() {
  const status = useAuthStore((state) => state.status);
  const { pathname, search } = useLocation();
  if (status === "initializing") return <p role="status">Cargando sesión…</p>;
  return status === "authenticated" ? <Outlet /> :
    <Navigate replace to="/login" state={{ destination: pathname + search }} />;
}
