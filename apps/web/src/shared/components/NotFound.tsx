
import { Link } from "react-router-dom";

export function NotFound() {
  return (
    <section
      className="flex min-h-[50vh] flex-col items-center justify-center gap-5 text-center"
      aria-labelledby="not-found-title"
    >
      <p className="text-6xl font-bold text-ui-link">
        404
      </p>

      <h1
        id="not-found-title"
        className="text-3xl font-bold text-ui-text"
      >
        Página no encontrada
      </h1>

      <p className="text-ui-text-muted">
        La página que buscas no existe.
      </p>

      <Link
        to="/"
        className="inline-flex min-h-11 items-center rounded-xl bg-ui-primary px-5 py-2 font-semibold text-ui-on-primary hover:bg-ui-primary-hover"
      >
        Volver al catálogo
      </Link>
    </section>
  );
}
