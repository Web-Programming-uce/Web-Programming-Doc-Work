import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { Link, useSearchParams } from "react-router-dom";
import { apiFetch } from "../../shared/api/http";
import { attemptStatuses, statusLabels, type AttemptSummary, type Page } from "./api";

export function HistoryPage() {
  const [params, setParams] = useSearchParams();
  const requestedPage = Number(params.get("page") ?? 0);
  const page = Number.isSafeInteger(requestedPage) && requestedPage >= 0 ? requestedPage : 0;
  const language = ["ES", "EN"].find((value) => params.get("language") === value) ?? "";
  const status = attemptStatuses.find((value) => params.get("status") === value) ?? "";
  const query = useQuery({
    queryKey: ["attempts", language, status, page],
    queryFn: ({ signal }) => {
      const queryParams = new URLSearchParams({ page: String(page), size: "10" });
      if (language) queryParams.set("language", language);
      if (status) queryParams.set("status", status);
      return apiFetch<Page<AttemptSummary>>(`/attempts?${queryParams}`, { auth: true, signal });
    },
    placeholderData: keepPreviousData,
    meta: { inlineError: true },
  });

  function update(key: string, value: string) {
    const next = new URLSearchParams(params);
    if (key !== "page") next.delete("page");
    if (value) next.set(key, value);
    else next.delete(key);
    setParams(next);
  }

  return <section className="recording-page">
    <h1>Historial</h1>
    <label>Idioma <select value={language} onChange={(event) => update("language", event.target.value)}>
      <option value="">Todos</option><option value="ES">Español</option><option value="EN">Inglés</option>
    </select></label>
    <label>Estado <select value={status} onChange={(event) => update("status", event.target.value)}>
      <option value="">Todos</option>
      {attemptStatuses.map((value) => <option key={value} value={value}>{statusLabels[value]}</option>)}
    </select></label>
    {query.isPending ? <p role="status">Cargando intentos…</p> :
      query.isError ? <p role="alert">No pudimos cargar el historial. <button onClick={() => void query.refetch()}>Reintentar</button></p> :
      !query.data.content.length ? <p>No hay intentos para estos filtros.</p> :
      <ul>{query.data.content.map((item) => <li key={item.id}>
        <Link to={`/intentos/${item.id}`}>{item.challengeId} · {new Date(item.createdAt).toLocaleDateString("es")} · {statusLabels[item.status]}</Link>
      </li>)}</ul>}
    <nav aria-label="Paginación">
      <button disabled={page === 0 || query.isPlaceholderData} onClick={() => update("page", String(page - 1))}>Anterior</button>
      <span> Página {page + 1} </span>
      <button disabled={!query.data || query.isPlaceholderData || page + 1 >= query.data.totalPages}
        onClick={() => update("page", String(page + 1))}>Siguiente</button>
    </nav>
  </section>;
}
