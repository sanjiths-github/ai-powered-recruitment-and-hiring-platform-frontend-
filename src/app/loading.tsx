export default function Loading() {
  return (
    <main id="main-content" className="center-page" aria-busy="true">
      <div className="skeleton" style={{ width: 280, height: 120 }} />
      <p>Loading your workspace…</p>
    </main>
  );
}
