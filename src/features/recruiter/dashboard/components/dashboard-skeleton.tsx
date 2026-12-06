export function DashboardSkeleton() {
  return (
    <div className="dashboard-content" aria-busy="true" aria-label="Loading recruiter dashboard">
      <div className="skeleton" style={{ width: '65%', height: 60 }} />
      <div className="statistics-grid">
        {[1, 2, 3, 4].map((number) => (
          <div key={number} className="skeleton" style={{ height: 115 }} />
        ))}
      </div>
      <div className="skeleton" style={{ height: 78 }} />
      <div className="skeleton" style={{ height: 94 }} />
      <div className="skeleton" style={{ height: 230 }} />
      <div className="recent-grid">
        {[1, 2, 3].map((number) => (
          <div className="skeleton" style={{ height: 200 }} key={number} />
        ))}
      </div>
      <div className="skeleton" style={{ height: 180 }} />
    </div>
  );
}
