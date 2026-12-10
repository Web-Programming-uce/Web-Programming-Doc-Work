import { Button, Card, Skeleton } from "@skillcheck/ui";
import { Link, useParams } from "react-router-dom";
import { useChallengeQuery } from "../challenges/queries";
import { ApiClientError } from "../../shared/api/http";
import { RecordingPanel } from "./components/RecordingPanel";
import "@skillcheck/ui/tokens.css";
import "@skillcheck/ui/fonts.css";
import "@skillcheck/ui/components.css";
import "./recording.css";

export function RecordingPage() {
  const { challengeId = "" } = useParams();
  const query = useChallengeQuery(challengeId);

  if (query.isPending) return <section className="recording-page"><h1>Grabación</h1><p role="status">Cargando reto…</p><Skeleton /></section>;
  if (query.isError || !query.data) {
    const missing = query.error instanceof ApiClientError && query.error.status === 404;
    return <section className="recording-page"><h1>Grabación</h1><p role="alert">{missing ? "No encontramos este reto" : "No pudimos cargar el reto"}</p>{!missing && <Button onClick={() => void query.refetch()}>Reintentar</Button>} <Link className="recording-back" to="/">Volver al catálogo</Link></section>;
  }
  const challenge = query.data;
  return (
    <section className="recording-page">
      <Link className="recording-back" to="/">Volver al catálogo</Link>
      <div className="recording-grid">
        <Card className="recording-context">
          <h1>{challenge.title}</h1>
          <p>{challenge.description}</p>
          <p>Idioma: {challenge.language === "ES" ? "Español" : "Inglés"}</p>
          <p>Duración objetivo: {challenge.durationSeconds} segundos</p>
          <p>Tu audio se mantiene en memoria hasta que decidas enviarlo o descartarlo.</p>
        </Card>
        <RecordingPanel key={challenge.id} challenge={challenge} />
      </div>
    </section>
  );
}