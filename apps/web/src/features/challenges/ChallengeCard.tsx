
import { useId } from "react";
import { Link } from "react-router-dom";
import type { Challenge } from "./api";

export function ChallengeCard({ challenge }: { challenge: Challenge }) {
  const headingId = useId();

  return (
    <article
      className="flex h-full flex-col rounded-2xl border border-ui-divider bg-ui-surface p-[clamp(1.05rem,2.6vw,1.65rem)] shadow-ui-sm [overflow-wrap:anywhere]"
      aria-labelledby={headingId}
    >
      <span
        className="mb-4 flex size-[2.65rem] items-center justify-center gap-[0.16rem] rounded-xl bg-ui-surface-raised text-ui-link"
        aria-hidden="true"
      >
        <span className="h-[0.55rem] w-[0.15rem] rounded-full bg-current" />
        <span className="h-[1.04rem] w-[0.15rem] rounded-full bg-current" />
        <span className="h-[0.78rem] w-[0.15rem] rounded-full bg-current" />
        <span className="h-[0.55rem] w-[0.15rem] rounded-full bg-current" />
      </span>

      <h3
        id={headingId}
        className="text-[1.15rem] font-semibold leading-[1.3] tracking-tight text-ui-text"
      >
        {challenge.title}
      </h3>

      <p className="mt-[0.42rem] text-[0.95rem] leading-[1.55] text-ui-text-muted">
        {challenge.description}
      </p>

      <dl className="mt-auto flex flex-wrap gap-x-6 gap-y-3 pt-[1.1rem]">
        <div className="border-t border-ui-divider pt-3">
          <dt className="text-[0.79rem] text-ui-text-muted">
            Idioma
          </dt>

          <dd className="mt-1 text-sm font-semibold text-ui-text">
            {challenge.language === "ES" ? "Español" : "Inglés"}
          </dd>
        </div>

        <div className="border-t border-ui-divider pt-3">
          <dt className="text-[0.79rem] text-ui-text-muted">
            Duración
          </dt>

          <dd className="mt-1 text-sm font-semibold text-ui-text">
            <time dateTime={`PT${challenge.durationSeconds}S`}>
              {challenge.durationSeconds} segundos
            </time>
          </dd>
        </div>
      </dl>

      <Link
        to={`/retos/${encodeURIComponent(challenge.id)}/grabar`}
        className="mt-5 inline-flex min-h-11 w-full items-center justify-center rounded-xl bg-ui-primary px-4 py-3 text-sm font-semibold text-ui-on-primary transition-colors hover:bg-ui-primary-hover"
      >
        Practicar
      </Link>
    </article>
  );
}
