import type { Rank } from "@skillcheck/shared/rank";
import messages from "@skillcheck/shared/i18n/es.json";
import { Button, Card, RankBadge, Skeleton } from "@skillcheck/ui";
import { Link, useParams } from "react-router-dom";
import { isAttemptId, isPendingAttempt, type AttemptScore } from "./api";
import { ScoreRing } from "./ScoreRing";
import { useAttemptStatus } from "./useAttemptStatus";

const labels = messages.results;
const format = new Intl.NumberFormat("es");
const clarityLabels = {
  mainIdea: labels.mainIdea,
  example: labels.example,
  closing: labels.closing,
};

function ScoreDetails({ score, language }: { score: AttemptScore; language: "ES" | "EN" }) {
  const { total, rank, duration, fillers, clarity, transcript, tip, methodology } = score;
  const contentLanguage = language.toLowerCase();

  return <>
    <p>Evaluación de demostración. Usa una transcripción sintética y reglas de claridad.</p>
    <div className="results-grid">
      <Card>
        <h2>{labels.total}</h2>
        <ScoreRing score={total} label={labels.total} />
        <p>{labels.rank} <RankBadge rank={rank.toLowerCase() as Rank} /></p>
      </Card>
      <Card>
        <h2>{labels.duration}</h2>
        {duration.seconds !== null && <p>{format.format(duration.seconds)} s</p>}
        <p>{duration.score} / 100</p>
      </Card>
      <Card>
        <h2>{labels.fillers}</h2>
        <p>{fillers.score} / 100</p>
        <p>{format.format(fillers.per100Words)} muletillas por cada 100 palabras</p>
        <p>{fillers.wordCount} palabras</p>
        {fillers.confirmed.length > 0 && <ul lang={contentLanguage} className="results-evidence">
          {fillers.confirmed.map(({ word, count }) => <li key={word}><span>{word}</span> ({count})</li>)}
        </ul>}
      </Card>
      <Card>
        <h2>{labels.clarity}</h2>
        <p>{clarity.score} / 100</p>
        <dl>
          <dt>{labels.mainIdea}</dt><dd>{format.format(clarity.mainIdea)} / 1</dd>
          <dt>{labels.example}</dt><dd>{format.format(clarity.example)} / 1</dd>
          <dt>{labels.closing}</dt><dd>{format.format(clarity.closing)} / 1</dd>
        </dl>
        {clarity.evidence.length > 0 && <ul className="results-evidence">
          {clarity.evidence.map(({ criterion, span }) => <li key={`${criterion}:${span}`}>
            {Object.hasOwn(clarityLabels, criterion) && <>{clarityLabels[criterion as keyof typeof clarityLabels]}{" "}</>}
            <q lang={contentLanguage}>{span}</q>
          </li>)}
        </ul>}
      </Card>
    </div>
    {tip && <Card><h2>{labels.officialTip}</h2><p lang={contentLanguage}>{tip}</p></Card>}
    {transcript && <details>
      <summary>{labels.transcript}</summary>
      <p lang={contentLanguage}>{transcript}</p>
    </details>}
    <details>
      <summary>{labels.methodology}</summary>
      <p>{labels.methodDetails}</p>
      <dl>
        <dt>Método de transcripción</dt><dd>{methodology.stt}</dd>
        <dt>Método de claridad</dt><dd>{methodology.llm}</dd>
        <dt>Versión de instrucciones</dt><dd>{methodology.promptVersion}</dd>
        <dt>Versión de rúbrica</dt><dd>{methodology.rubricVersion}</dd>
      </dl>
    </details>
  </>;
}

export function ResultsPage() {
  const { attemptId = "" } = useParams();
  const result = useAttemptStatus(attemptId);
  const attempt = result.data;

  return <section className="recording-page results-page">
    <h1>{labels.title}</h1>
    {!isAttemptId(attemptId) ? <p role="alert">No encontramos este intento.</p> :
      result.isPending ? <><p role="status">Cargando resultados…</p><Skeleton /></> :
      result.isError || !attempt ? <div role="alert">No pudimos cargar los resultados. <Button variant="secondary" onClick={() => void result.refetch()}>Reintentar</Button></div> :
      isPendingAttempt(attempt.status) ? <><p role="status">{labels.pending}…</p><Skeleton /></> :
      attempt.status === "REVIEW_REQUIRED" || attempt.status === "FAILED" || attempt.status === "CREATED" ?
        <><div role="alert">
          <p>{attempt.status === "CREATED" ? "El audio aún no se ha enviado." : labels.failed}</p>
          {attempt.status === "REVIEW_REQUIRED" && <p>{labels.reviewRequired}. {labels.reviewDetails}.</p>}
        </div>
          <Link to={`/retos/${encodeURIComponent(attempt.challengeId)}/grabar`}>Repetir</Link></> :
        attempt.score ? <ScoreDetails score={attempt.score} language={attempt.language} /> :
          <div role="alert">No pudimos recuperar la puntuación. <Button variant="secondary" onClick={() => void result.refetch()}>Reintentar</Button></div>}
    <p><Link to="/historial">Volver al historial</Link></p>
  </section>;
}
