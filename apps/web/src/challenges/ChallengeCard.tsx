import { useId } from "react";
import type { Challenge } from "./api";

export function ChallengeCard({ challenge }: { challenge: Challenge }) {
  const headingId = useId();

  return (
    <article className="challenge-card" aria-labelledby={headingId}>
      <span className="card-mark" aria-hidden="true">
        <span />
        <span />
        <span />
        <span />
      </span>
      <h3 id={headingId}>{challenge.title}</h3>
      <p>{challenge.description}</p>
      <dl className="challenge-details">
        <div>
          <dt>Idioma</dt>
          <dd>Español</dd>
        </div>
        <div>
          <dt>Duración</dt>
          <dd><time dateTime={`PT${challenge.durationSeconds}S`}>{challenge.durationSeconds} segundos</time></dd>
        </div>
      </dl>
    </article>
  );
}
