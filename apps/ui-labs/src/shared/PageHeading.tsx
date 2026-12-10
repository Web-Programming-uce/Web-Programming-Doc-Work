export function PageHeading({ title, description }: { title: string; description: string }) {
  return (
    <header className="lab-page-heading">
      <h1>{title}</h1>
      <p>{description}</p>
    </header>
  );
}
