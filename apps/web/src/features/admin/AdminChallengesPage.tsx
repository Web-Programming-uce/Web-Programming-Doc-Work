import { Button } from "@skillcheck/ui";
import { useState } from "react";
import type { Challenge } from "../challenges/api";
import { useAdminChallenges } from "./useAdminChallenges";
import { ChallengeFormDialog } from "./ChallengeFormDialog";
import { DeleteChallengeDialog } from "./DeleteChallengeDialog";
import { difficulties } from "./challengeSchema";

type Dialog = { type: "edit"; challenge?: Challenge } | { type: "delete"; challenge: Challenge };

export function AdminChallengesPage() {
  const [filters, setFilters] = useState({ q: "", language: "", difficulty: "", page: 0 });
  const [search, setSearch] = useState("");
  const [dialog, setDialog] = useState<Dialog | null>(null);
  const query = useAdminChallenges(filters);
  return <section className="recording-page">
    <h1>Administrar retos</h1>
    <Button onClick={() => setDialog({ type: "edit" })}>Nuevo reto</Button>
    <form className="workflow-filters" onSubmit={(event) => {
      event.preventDefault();
      setFilters({ ...filters, q: search.trim(), page: 0 });
    }}>
      <label>Buscar retos <input type="search" value={search} onChange={(event) => setSearch(event.target.value)} /></label>
      <Button type="submit">Buscar</Button>
      <label>Idioma <select value={filters.language} onChange={(event) => setFilters({ ...filters, language: event.target.value, page: 0 })}>
        <option value="">Todos</option><option value="ES">Español</option><option value="EN">Inglés</option>
      </select></label>
      <label>Dificultad <select value={filters.difficulty} onChange={(event) => setFilters({ ...filters, difficulty: event.target.value, page: 0 })}>
        <option value="">Todas</option>
        {difficulties.map((value) => <option key={value} value={value}>{value}</option>)}
      </select></label>
    </form>
    {query.isPending ? <p role="status">Cargando retos…</p> : query.isError ?
      <p role="alert">No pudimos cargar los retos. <button onClick={() => void query.refetch()}>Reintentar</button></p> :
      !query.data.content.length ? <p>No hay retos para estos filtros.</p> :
      <div className="workflow-table">
        <table aria-label="Retos">
          <thead><tr><th scope="col">Título</th><th scope="col">Idioma</th><th scope="col">Dificultad</th><th scope="col">Acciones</th></tr></thead>
          <tbody>{query.data.content.map((challenge) => <tr key={challenge.id}>
            <th scope="row">{challenge.title}</th><td>{challenge.language}</td><td>{challenge.difficulty}</td>
            <td><Button variant="secondary" onClick={() => setDialog({ type: "edit", challenge })}>Editar</Button>
              <Button variant="danger" onClick={() => setDialog({ type: "delete", challenge })}>Desactivar</Button></td>
          </tr>)}</tbody>
        </table>
      </div>}
    <nav className="workflow-filters" aria-label="Paginación">
      <Button variant="secondary" disabled={filters.page === 0 || query.isPlaceholderData}
        onClick={() => setFilters({ ...filters, page: filters.page - 1 })}>Anterior</Button>
      <span>Página {filters.page + 1}</span>
      <Button variant="secondary" disabled={!query.data || query.isPlaceholderData || filters.page + 1 >= query.data.totalPages}
        onClick={() => setFilters({ ...filters, page: filters.page + 1 })}>Siguiente</Button>
    </nav>
    {dialog?.type === "edit" && <ChallengeFormDialog challenge={dialog.challenge} close={() => setDialog(null)} />}
    {dialog?.type === "delete" && <DeleteChallengeDialog challenge={dialog.challenge} close={() => setDialog(null)} />}
  </section>;
}
