export default function Loading() {
  return (
    <main className="company-page" aria-busy="true">
      <p>Loading matching data…</p>
      <div className="skeleton" style={{ height: 120, marginBottom: 20 }} />
      <div className="skeleton" style={{ height: 400 }} />
    </main>
  );
}
