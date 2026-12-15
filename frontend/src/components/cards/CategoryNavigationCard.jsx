export default function CategoryNavigationCard({ name, icon, active, onClick }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      aria-label={`Filter by ${name}`}
      className={`category-chip ${active ? "active" : ""}`}
    >
      <i className={icon} aria-hidden="true"></i>
      <span className="text-capitalize">{name}</span>
    </button>
  );
}
