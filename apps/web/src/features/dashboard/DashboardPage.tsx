import { Button, Card, Skeleton } from "@skillcheck/ui";
import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { useAuthStore } from "../auth/authStore";
import { apiFetch } from "../../shared/api/http";
import { Sparkline, type ScorePoint } from "./Sparkline";

interface Summary {
  attemptsTotal: number;
  attemptsLast7Days: number;
  averageScore: number | null;
  bestScore: number | null;
  currentRank: string | null;
  scoreByDay: ScorePoint[];
  fillersPer100ByLanguage: { language: string; value: number | null }[];
}

interface AdminSummary {
  usersTotal: number;
  attemptsTotal: number;
  attemptsByStatus: Record<string, number>;
  avgScoreByLanguage: Record<string, number | null>;
}

function PersonalSummary() {
  const query = useQuery({
    queryKey: ["dashboard", "personal"],
    queryFn: ({ signal }) => apiFetch<Summary>("/dashboard/summary", { auth: true, signal }),
    meta: { inlineError: true },
  });
  if (query.isPending) return <><p role="status">Cargando panel…</p><Skeleton /></>;
  if (query.isError) return <p role="alert">No pudimos cargar el panel. <Button onClick={() => void query.refetch()}>Reintentar</Button></p>;
  const data = query.data;
  return <>
    <dl className="dashboard-metrics">
      <Card><dt>Intentos</dt><dd>{data.attemptsTotal}</dd></Card>
      <Card><dt>Intentos en los últimos 7 días</dt><dd>{data.attemptsLast7Days}</dd></Card>
      <Card><dt>Puntaje promedio</dt><dd>{data.averageScore ?? "No disponible"}</dd></Card>
      <Card><dt>Mejor puntaje</dt><dd>{data.bestScore ?? "No disponible"}</dd></Card>
      <Card><dt>Rango actual</dt><dd>{data.currentRank ?? "No disponible"}</dd></Card>
    </dl>
    <Card><h2>Progresión de puntajes</h2>{data.scoreByDay.length ?
      <Sparkline points={data.scoreByDay} /> : <p>Todavía no hay evaluaciones con puntaje</p>}</Card>
    <Card><h2>Muletillas por cada 100 palabras</h2>
      {data.fillersPer100ByLanguage?.length ? <table aria-label="Muletillas por idioma">
        <thead><tr><th scope="col">Idioma</th><th scope="col">Promedio</th></tr></thead>
        <tbody>{data.fillersPer100ByLanguage.map(({ language, value }) =>
          <tr key={language}><th scope="row">{language}</th><td>{value ?? "No disponible"}</td></tr>)}</tbody>
      </table> : <p>No disponible</p>}
    </Card>
  </>;
}

function AggregateSummary() {
  const query = useQuery({
    queryKey: ["dashboard", "admin"],
    queryFn: ({ signal }) => apiFetch<AdminSummary>("/admin/dashboard/summary", { auth: true, signal }),
    meta: { inlineError: true },
  });
  if (query.isPending) return <p role="status">Cargando panel…</p>;
  if (query.isError) return <p role="alert">No pudimos cargar el panel. <Button onClick={() => void query.refetch()}>Reintentar</Button></p>;
  return <Card>
    <h2>Resumen de la plataforma</h2>
    <dl>
      <dt>Usuarios</dt><dd>{query.data.usersTotal}</dd>
      <dt>Intentos</dt><dd>{query.data.attemptsTotal}</dd>
      {Object.entries(query.data.attemptsByStatus).map(([status, count]) =>
        <div key={status}><dt>{status}</dt><dd>{count}</dd></div>)}
      {Object.entries(query.data.avgScoreByLanguage).map(([language, score]) =>
        <div key={language}><dt>Puntaje promedio · {language}</dt><dd>{score ?? "No disponible"}</dd></div>)}
    </dl>
  </Card>;
}

export function DashboardPage() {
  const admin = useAuthStore((state) => state.user?.roles.includes("ADMIN"));
  const [showAggregate, setShowAggregate] = useState(Boolean(admin));
  return <section className="recording-page">
    <h1>Panel</h1>
    {admin && <label>Vista del panel <select value={showAggregate ? "aggregate" : "personal"}
      onChange={(event) => setShowAggregate(event.target.value === "aggregate")}>
      <option value="personal">Mi progreso</option><option value="aggregate">Resumen de la plataforma</option>
    </select></label>}
    {admin && showAggregate ? <AggregateSummary /> : <PersonalSummary />}
  </section>;
}
