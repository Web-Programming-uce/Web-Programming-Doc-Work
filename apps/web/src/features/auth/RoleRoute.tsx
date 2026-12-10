import { Link, Outlet } from "react-router-dom";
import { useAuthStore } from "./authStore";

export function RoleRoute({ role }: { role: string }) {
  const user = useAuthStore((state) => state.user);
  return user?.roles.includes(role) ? <Outlet /> :
    <section><h1>Sin permiso</h1><Link to="/">Volver al inicio</Link></section>;
}
