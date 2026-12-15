export default function CategoryNavigationCard({ name, icon, active, onClick }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      aria-label={`Filter by ${name}`}
      className={`btn category-card d-flex flex-column align-items-center justify-content-center px-3 py-2 rounded ${
        active ? "btn-success text-white" : "btn-light text-dark"
      }`}
      style={{ minWidth: "100px" }}
    >
      <i className={`${icon} fs-4 mb-1`} aria-hidden="true"></i>
      <span className="small fw-semibold">{name}</span>
    </button>
  );
}
