
import { useRef } from "react";
import { Button, Spinner } from "@skillcheck/ui";
import { ChallengeCard } from "./ChallengeCard";
import { useChallengesQuery } from "./queries";
import { useUIStore } from "../../stores/uiStore";

export function Catalog() {
  const heading = useRef<HTMLHeadingElement>(null);

  const language = useUIStore(
  (state) => state.language,
  );

  const {
    data: allChallenges = [],
    isPending,
    isError,
    refetch,
  } = useChallengesQuery();

  const challenges = allChallenges.filter(
    (challenge) => challenge.language === language,
  );

  function retry() {
    heading.current?.focus();
    void refetch();
  }

  function catalogStatus(): string {
    if (isPending) {
      return "Cargando retos…";
    }

    if (isError) {
      return "";
    }

    const count = challenges.length;

    return count === 1
      ? "1 reto disponible"
      : `${count} retos disponibles`;
  }

  return (
    <section
      className="mt-[clamp(1.8rem,5vw,3.5rem)]"
      aria-labelledby="catalogo"
    >
      <div className="mb-[1.05rem] flex flex-wrap items-center justify-between gap-x-4 gap-y-1">
        <h2
          id="catalogo"
          ref={heading}
          tabIndex={-1}
          className="text-[clamp(1.45rem,3vw,2rem)] font-bold tracking-tight text-ui-text"
        >
          Retos disponibles
        </h2>

        <p
          className="text-[0.92rem] leading-normal text-ui-text-muted"
          role="status"
        >
          {catalogStatus()}
        </p>
      </div>

      {isPending && (
        <div
          className="grid min-h-36 place-items-center rounded-2xl border border-ui-divider bg-ui-surface p-5"
          aria-hidden="true"
        >
          <Spinner />
        </div>
      )}

      {isError && (
        <div className="grid min-h-36 place-content-center justify-items-center gap-3 rounded-2xl border border-ui-divider bg-ui-surface p-5 text-center">
          <div role="alert">
            <h3 className="text-lg font-semibold text-ui-text">
              No pudimos cargar los retos
            </h3>

            <p className="mt-2 text-sm text-ui-text-muted">
              Verifica tu conexión e inténtalo de nuevo.
            </p>
          </div>

          <Button onClick={retry}>
            Reintentar
          </Button>
        </div>
      )}

      {!isPending &&
        !isError &&
        (challenges.length === 0 ? (
          <div className="grid min-h-36 place-content-center justify-items-center gap-3 rounded-2xl border border-ui-divider bg-ui-surface p-5 text-center">
            <h3 className="text-lg font-semibold text-ui-text">
              Aún no hay retos disponibles
            </h3>

            <p className="text-sm text-ui-text-muted">
              Vuelve más tarde para consultar el catálogo.
            </p>
          </div>
        ) : (
          <ul
            className="m-0 grid list-none grid-cols-1 gap-4 p-0 min-[38.01rem]:grid-cols-2 min-[62.01rem]:grid-cols-3"
            role="list"
          >
            {challenges.map((challenge) => (
              <li key={challenge.id}>
                <ChallengeCard challenge={challenge} />
              </li>
            ))}
          </ul>
        ))}
    </section>
  );
}
