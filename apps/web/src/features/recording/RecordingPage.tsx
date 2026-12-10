import { Button, Card, Skeleton } from "@skillcheck/ui";
import { useQuery } from "@tanstack/react-query";
import { Link, useParams } from "react-router-dom";
import { useChallengeQuery } from "../challenges/queries";
import { apiFetch, ApiClientError } from "../../shared/api/http";
import { RecordingPanel, type RecordingPanelProps } from "./components/RecordingPanel";
import "./recording.css";

function EnglishRecording(props: RecordingPanelProps) {
  const profile = useQuery({
    queryKey: ["me"],
    queryFn: ({ signal }) => apiFetch<{ entitlement: "FREE" | "DEMO_PREMIUM" }>("/me", { auth: true, signal }),
    meta: { inlineError: true },
  });

  if (profile.isPending) return <Card><p role="status">Comprobando tu plan…</p></Card>;
  if (profile.isError) return <Card>
    <p role="alert">No pudimos comprobar tu acceso al reto.</p>
    <Button variant="secondary" onClick={() => void profile.refetch()}>Reintentar</Button>
  </Card>;
  if (profile.data.entitlement !== "DEMO_PREMIUM") return <Card className="recording-context">
    <h2>Práctica en inglés</h2>
    <p>Necesitas el plan Premium de demostración para grabar este reto.</p>
    <Link className="recording-back" to="/perfil">Ver mi plan</Link>
  </Card>;
  return <RecordingPanel {...props} />;
}

export function RecordingPage(props: Omit<RecordingPanelProps, "challenge">) {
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
        {challenge.language === "EN" ?
          <EnglishRecording key={challenge.id} challenge={challenge} {...props} /> :
          <RecordingPanel key={challenge.id} challenge={challenge} {...props} />}
      </div>
    </section>
  );
}
