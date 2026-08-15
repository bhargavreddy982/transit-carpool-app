import { NavLink } from "react-router-dom";
import { useIdentity } from "../context/IdentityContext";

const COLORS = { amber: "#F2A93C", teal: "#2BB3AC", coral: "#FF6B5B", violet: "#8B7FD1" };

const NAV = [
  { to: "/", label: "Dashboard", color: "amber", end: true },
  { to: "/post-ride", label: "Post a ride", color: "teal" },
  { to: "/request-ride", label: "Request a ride", color: "coral" },
  { to: "/matches", label: "Find matches", color: "violet" },
  { to: "/my-rides", label: "My rides", color: "coral" },
  { to: "/requests", label: "Ride requests", color: "teal", driverOnly: true },
];

function initials(name) {
  return name.split(" ").map((w) => w[0]).slice(0, 2).join("").toUpperCase();
}

export default function Topbar() {
  const { identity, clearIdentity } = useIdentity();

  return (
    <header id="topbar">
      <div id="topbar-inner">
        <div className="brand">
          <svg width="22" height="22" viewBox="0 0 22 22" fill="none" aria-hidden="true">
            <circle cx="4" cy="17" r="2.4" fill={COLORS.amber} />
            <circle cx="11" cy="5" r="2.4" fill={COLORS.teal} />
            <circle cx="18" cy="17" r="2.4" fill={COLORS.coral} />
            <path d="M4 17 L11 5 L18 17" stroke="rgba(241,242,237,0.35)" strokeWidth="1.4" fill="none" />
          </svg>
          <div>
            <h1>Transit</h1>
            <span>Carpool route matching</span>
          </div>
        </div>

        <nav>
          <ul>
            {NAV.filter((n) => !n.driverOnly || identity?.role === "driver").map((n) => (
              <li key={n.to}>
                <NavLink to={n.to} end={n.end} className={({ isActive }) => (isActive ? "active" : "")}>
                  <span className="dot" style={{ background: COLORS[n.color] }} />
                  {n.label}
                </NavLink>
              </li>
            ))}
          </ul>
        </nav>

        {identity && (
          <div className="identity-chip">
            <div className="identity-avatar" style={{ background: identity.role === "driver" ? COLORS.teal : COLORS.coral }}>
              {initials(identity.name)}
            </div>
            <div className="identity-text">
              <div className="identity-name">{identity.name}</div>
              <div className="identity-role">{identity.role}</div>
            </div>
            <button onClick={clearIdentity} title="Switch role" className="identity-switch">
              Switch
            </button>
          </div>
        )}
      </div>
    </header>
  );
}
