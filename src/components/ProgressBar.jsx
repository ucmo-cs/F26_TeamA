export function repaymentProgress(loan) {
  const original = Number(loan?.original_amount) || 0;
  if (original <= 0) return 0;
  const paid = Math.max(0, original - Number(loan.balance || 0));
  return Math.min(100, Math.round((paid / original) * 100));
}

export default function ProgressBar({ value = 0, label, detail }) {
  const pct = Math.max(0, Math.min(100, Number(value) || 0));

  return (
    <div className="progress-block">
      {(label || detail) && (
        <div className="progress-meta">
          {label && <span className="progress-label">{label}</span>}
          {detail && <span className="progress-detail">{detail}</span>}
        </div>
      )}
      <div
        className="progress-track"
        role="progressbar"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={pct}
        aria-label={label || 'Progress'}
      >
        <div className="progress-fill" style={{ width: `${pct}%` }} />
      </div>
    </div>
  );
}
