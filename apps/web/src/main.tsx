import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { Catalog } from "./challenges/Catalog";
import "./styles.css";

function SkillCheck() {
  return (
    <>
      <a className="skip-link" href="#contenido">Saltar al contenido</a>
      <header className="site-header">
        <div className="page-width header-content">
          <a className="wordmark" href="#inicio">
            <span className="brand-mark" aria-hidden="true"><span /></span>
            SkillCheck
          </a>
          <nav aria-label="Navegación principal">
            <a className="nav-link" href="#catalogo">Catálogo</a>
          </nav>
        </div>
      </header>

      <main className="page-width main-content" id="contenido" tabIndex={-1}>
        <section className="hero" aria-labelledby="inicio">
          <div className="hero-content">
            <h1 id="inicio">Entrena tu<br className="hero-break" /> comunicación oral</h1>
            <p>Explora retos en español de 60 a 90 segundos para practicar cómo expresas tus ideas.</p>
          </div>
          <div className="hero-wave" aria-hidden="true">
            {Array.from({ length: 17 }, (_, index) => <span key={index} />)}
          </div>
        </section>

        <Catalog />
      </main>
    </>
  );
}

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <SkillCheck />
  </StrictMode>,
);
