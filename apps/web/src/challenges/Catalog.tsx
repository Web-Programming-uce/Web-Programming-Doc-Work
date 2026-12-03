import { useEffect, useRef, useState } from "react";
import { fetchChallenges, type Challenge } from "./api";
import { ChallengeCard } from "./ChallengeCard";

type CatalogState =
  | { status: "loading" }
  | { status: "error" }
  | { status: "ready"; challenges: Challenge[] };

function catalogStatus(state: CatalogState): string {
  if (state.status === "loading") return "Cargando retos…";
  if (state.status === "error") return "";

  const count = state.challenges.length;
  return count === 1 ? "1 reto disponible" : `${count} retos disponibles`;
}

export function Catalog() {
  const [request, setRequest] = useState(0);
  const [state, setState] = useState<CatalogState>({ status: "loading" });
  const heading = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    const controller = new AbortController();
    let active = true;
    const timeout = window.setTimeout(() => controller.abort(), 15_000);

    void fetchChallenges(controller.signal)
      .then((challenges) => {
        if (active) setState({ status: "ready", challenges });
      })
      .catch(() => {
        if (active) setState({ status: "error" });
      })
      .finally(() => window.clearTimeout(timeout));

    return () => {
      active = false;
      window.clearTimeout(timeout);
      controller.abort();
    };
  }, [request]);

  function retry() {
    heading.current?.focus();
    setState({ status: "loading" });
    setRequest((previous) => previous + 1);
  }

  return (
    <section className="catalog" aria-labelledby="catalogo">
      <div className="catalog-heading">
        <h2 id="catalogo" ref={heading} tabIndex={-1}>Retos disponibles</h2>
        <p className="catalog-status" role="status">{catalogStatus(state)}</p>
      </div>

      {state.status === "loading" && (
        <div className="state-panel" aria-hidden="true">
          <span className="spinner" />
        </div>
      )}

      {state.status === "error" && (
        <div className="state-panel">
          <div role="alert">
            <h3>No pudimos cargar los retos</h3>
            <p>Verifica tu conexión e inténtalo de nuevo.</p>
          </div>
          <button className="action" type="button" onClick={retry}>Reintentar</button>
        </div>
      )}

      {state.status === "ready" && (state.challenges.length === 0 ? (
        <div className="state-panel">
          <h3>Aún no hay retos disponibles</h3>
          <p>Vuelve más tarde para consultar el catálogo.</p>
        </div>
      ) : (
        <ul className="challenge-grid" role="list">
          {state.challenges.map((challenge) => (
            <li key={challenge.id}>
              <ChallengeCard challenge={challenge} />
            </li>
          ))}
        </ul>
      ))}
    </section>
  );
}
