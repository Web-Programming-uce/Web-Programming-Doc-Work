import { Button, Select, useTheme, type Theme } from "@skillcheck/ui";
import { useEffect, useRef } from "react";
import { Link, Outlet, useLocation } from "react-router-dom";
import { useAuthStore } from "../../features/auth/authStore";
import { useUIStore } from "../../stores/uiStore";

export function Layout() {
  const { user, signOut } = useAuthStore();
  const language = useUIStore((state) => state.language);
  const setLanguage = useUIStore((state) => state.setLanguage);
  const { theme, setTheme } = useTheme();
  const { pathname } = useLocation();
  const previousPath = useRef(pathname);
  const main = useRef<HTMLElement>(null);

  useEffect(() => {
    if (previousPath.current !== pathname) {
      previousPath.current = pathname;
      main.current?.focus();
    }
  }, [pathname]);

  return (
    <>
      <a className="skip-link" href="#contenido" onClick={(event) => {
        event.preventDefault();
        main.current?.focus();
      }}>
        Saltar al contenido
      </a>

      <header className="border-b border-ui-divider bg-ui-surface pt-[env(safe-area-inset-top)]">
        <div className="page-width flex min-h-[4.6rem] flex-wrap items-center justify-between gap-3 py-2">
          <Link to="/" className="inline-flex min-h-11 items-center gap-2.5 text-xl font-bold tracking-tight">
            <span className="grid size-8 place-items-center rounded-ui-md bg-ui-primary" aria-hidden="true">
              <span className="mt-[-0.15rem] h-[0.44rem] w-[0.78rem] -rotate-45 border-b-[0.14rem] border-l-[0.14rem] border-ui-on-primary" />
            </span>
            SkillCheck
          </Link>

          <nav aria-label="Navegación principal" className="shell-nav flex flex-wrap items-center gap-2">
            <Link to="/">Catálogo</Link>
            {user ? <>
              <Link to="/panel">Panel</Link>
              <Link to="/historial">Historial</Link>
              <Link to="/perfil">Perfil</Link>
              {user.roles.includes("ADMIN") && <Link to="/admin/retos">Administrar retos</Link>}
              <Button variant="ghost" size="sm" onClick={() => void signOut().catch(() => undefined)}>
                Cerrar sesión
              </Button>
            </> : <Link to="/login">Iniciar sesión</Link>}
          </nav>

          <div className="flex flex-wrap items-end gap-2">
            <div className="inline-flex gap-1" role="group" aria-label="Idioma de los retos">
              <Button aria-label="Español" size="sm" variant={language === "ES" ? "primary" : "secondary"}
                aria-pressed={language === "ES"} onClick={() => setLanguage("ES")}>ES</Button>
              <Button aria-label="Inglés" size="sm" variant={language === "EN" ? "primary" : "secondary"}
                aria-pressed={language === "EN"} onClick={() => setLanguage("EN")}>EN</Button>
            </div>
            <Select label="Tema" value={theme} onChange={(event) => setTheme(event.target.value as Theme)}>
              <option value="system">Sistema</option>
              <option value="light">Claro</option>
              <option value="dark">Oscuro</option>
            </Select>
          </div>
        </div>
      </header>

      <main id="contenido" tabIndex={-1} ref={main} className="page-width main-content">
        <Outlet />
      </main>
    </>
  );
}
