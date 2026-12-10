
import { Catalog } from "./Catalog";

export function CatalogPage() {
  return (
    <>
      <section className="hero" aria-labelledby="inicio">
        <div className="hero-content">
          <h1 id="inicio">
            Entrena tu
            <br className="hero-break" /> comunicación oral
          </h1>

          <p>
            Explora retos en español de 60 a 90 segundos
            para practicar cómo expresas tus ideas.
          </p>
        </div>

        <div className="hero-wave" aria-hidden="true">
          {Array.from({ length: 17 }, (_, index) => (
            <span key={index} />
          ))}
        </div>
      </section>

      <Catalog />
    </>
  );
}
