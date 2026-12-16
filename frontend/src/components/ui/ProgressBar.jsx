export default function ProgressBar({
  currentAmount,
  totalAmount,
  showPercent = false,
  ariaLabel = "Campaign funding progress",
}) {
  const current = Number(currentAmount) || 0;
  const total = Number(totalAmount) || 0;
  const rawPercentage = total <= 0 ? 0 : (current / total) * 100;
  const clamped = Math.min(100, Math.max(0, Number.isFinite(rawPercentage) ? rawPercentage : 0));

  return (
    <div>
      <div
        className="od-progress-track"
        role="progressbar"
        aria-label={ariaLabel}
        aria-valuenow={Math.round(clamped)}
        aria-valuemin="0"
        aria-valuemax="100"
      >
        <div className="od-progress-fill" style={{ width: `${clamped}%` }} />
      </div>
      {showPercent && (
        <div className="d-flex justify-content-end mt-1">
          <small className="fw-semibold" style={{ color: "var(--brand-700)" }}>
            {clamped.toFixed(0)}% funded
          </small>
        </div>
      )}
    </div>
  );
}
