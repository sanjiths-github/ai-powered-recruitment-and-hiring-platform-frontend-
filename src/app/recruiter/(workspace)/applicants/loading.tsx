export default function Loading() {
  return (
    <div className="company-page" aria-busy="true">
      <p>Loading applications…</p>
      <div className="skeleton" style={{ height: 300 }} />
    </div>
  );
}
