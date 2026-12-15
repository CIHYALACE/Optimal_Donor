export default function ProgressBar({ currentAmount, totalAmount }) {
  const current = Number(currentAmount) || 0;
  const total = Number(totalAmount) || 0;
  const rawPercentage = total <= 0 ? 0 : (current / total) * 100;
  const clampedPercentage = Math.min(100, Math.max(0, Number.isFinite(rawPercentage) ? rawPercentage : 0));
  const displayPercentage = clampedPercentage.toFixed(1);

  return (
    <div className="progress" style={{ height: "1.1rem" }}>
      <div
        className="progress-bar bg-success"
        role="progressbar"
        style={{ width: `${clampedPercentage}%` }}
        aria-valuenow={Math.round(clampedPercentage)}
        aria-valuemin="0"
        aria-valuemax="100"
      >
        {displayPercentage}%
      </div>
    </div>
  );
}
