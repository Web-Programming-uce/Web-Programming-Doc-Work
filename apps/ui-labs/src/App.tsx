import { useEffect, useRef } from "react";
import { Link, NavLink, Outlet, useLocation, useNavigation } from "react-router";
import { Select, Spinner, useTheme, type Theme } from "@skillcheck/ui";

const routes = [
  { to: "/ui", label: "SkillCheck UI" },
  { to: "/chakra", label: "Chakra UI" },
  { to: "/mui", label: "Material UI" },
];

export function LoadingRoute() {
  return <div className="lab-loading" role="status"><Spinner /> Cargando demostración…</div>;
}

export function UnknownRoute() {
  return (
    <div className="lab-page-heading">
      <h1>Ruta desconocida</h1>
      <p>Elige una de las tres demostraciones del laboratorio.</p>
      <Link to="/ui">Volver a la galería</Link>
    </div>
  );
}

export function App() {
  const { theme, setTheme } = useTheme();
  const { pathname } = useLocation();
  const pending = useNavigation();
  const content = useRef<HTMLElement>(null);
  const previousPath = useRef(pathname);

  useEffect(() => {
    if (previousPath.current !== pathname) {
      previousPath.current = pathname;
      content.current?.focus();
    }
  }, [pathname]);

  return (
    <>
      <a className="lab-skip" href="#lab-content" onClick={(event) => {
        event.preventDefault();
        content.current?.focus();
      }}>Saltar al contenido</a>
      <header className="lab-masthead">
        <div className="lab-width lab-header">
          <div className="lab-brand"><span aria-hidden="true" />SkillCheck <small>Laboratorio UI</small></div>
          <Select label="Tema" id="lab-theme" value={theme} onChange={(event) => setTheme(event.target.value as Theme)}>
            <option value="system">Automático</option>
            <option value="light">Claro</option>
            <option value="dark">Oscuro</option>
          </Select>
        </div>
        <nav className="lab-width lab-navigation" aria-label="Bibliotecas">
          {routes.map(({ to, label }) => <NavLink key={to} to={to}>{label}</NavLink>)}
        </nav>
      </header>
      <main className="lab-width lab-main" id="lab-content" ref={content} tabIndex={-1}>
        {pending.state !== "idle" && <LoadingRoute />}
        <Outlet />
      </main>
    </>
  );
}
