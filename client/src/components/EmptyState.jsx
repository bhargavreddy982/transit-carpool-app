import { useNavigate } from "react-router-dom";

export default function EmptyState({ title, description, navTo, navLabel }) {
  const navigate = useNavigate();
  return (
    <div className="empty">
      <svg width="48" height="48" viewBox="0 0 48 48" fill="none">
        <circle cx="24" cy="24" r="20" stroke="#8B7FD1" strokeWidth="2" strokeDasharray="4 5" />
        <circle cx="24" cy="24" r="4" fill="#FF6B5B" />
      </svg>
      <h3>{title}</h3>
      <p>{description}</p>
      {navTo && (
        <div style={{ marginTop: 16 }}>
          <button className="btn btn-primary" onClick={() => navigate(navTo)}>
            {navLabel}
          </button>
        </div>
      )}
    </div>
  );
}
