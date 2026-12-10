import { useId } from "react";

export interface ScorePoint { date: string; avg: number | null }

export function Sparkline({ points }: { points: ScorePoint[] }) {
  const titleId = useId();
  const plot = points.flatMap(({ avg }, index) => avg === null ? [] : [{
    x: points.length === 1 ? 150 : 8 + index * 284 / (points.length - 1), y: 92 - avg * 0.84,
  }]);
  if (!points.length) return <p>No hay puntajes todavía.</p>;
  return <>
    {plot.length > 0 && <svg viewBox="0 0 300 100" role="img" aria-labelledby={titleId} className="dashboard-chart">
      <title id={titleId}>Progresión de puntajes</title>
      <polyline points={plot.map(({ x, y }) => `${x},${y}`).join(" ")} fill="none" stroke="currentColor" strokeWidth="2" />
      {plot.map(({ x, y }) => <circle key={x} cx={x} cy={y} r="3" fill="currentColor" />)}
    </svg>}
    <table className="sr-only">
      <caption>Progresión de puntajes por día</caption>
      <thead><tr><th scope="col">Fecha</th><th scope="col">Puntaje promedio</th></tr></thead>
      <tbody>{points.map(({ date, avg }) => <tr key={date}><th scope="row">{date}</th><td>{avg ?? "No disponible"}</td></tr>)}</tbody>
    </table>
  </>;
}
