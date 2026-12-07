import { useId } from "react";
import type { Challenge } from "./api";
import { PracticeStudio } from "../practice/PracticeStudio";
import { useState } from "react";

export function ChallengeCard({ challenge }: { challenge: Challenge }) {
  const [isPracticing, setIsPracticing] = useState(false);
  const headingId = useId();

  const handlePractice = () => setIsPracticing(true);

  const handleClose = () => setIsPracticing(false);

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
       <button className="action" type="button" onClick={handlePractice}>
        Practicar
      </button>
      {isPracticing && (
        <PracticeStudio
          challenge={challenge}
          onFinish={({ elapsedSeconds, reachedMinimum }) => {
            setIsPracticing(false);
            alert(`Práctica finalizada: ${elapsedSeconds}s ${reachedMinimum ? 'mínimo alcanzado' : 'parcial'}`);
          }}
          onClose={handleClose}
        />
      )}
    </article>
  );
}
