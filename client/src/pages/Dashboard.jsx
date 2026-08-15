import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { api } from "../api";
import RouteDiagram from "../components/RouteDiagram";
import { useIdentity } from "../context/IdentityContext";

const COLORS = { amber: "#F2A93C", teal: "#2BB3AC", coral: "#FF6B5B", violet: "#8B7FD1" };
function initials(name) {
  return name.split(" ").map((w) => w[0]).slice(0, 2).join("");
}

export default function Dashboard() {
  const { identity } = useIdentity();
  const navigate = useNavigate();
  const [locations, setLocations] = useState([]);
  const [edges, setEdges] = useState([]);
  const [rides, setRides] = useState([]);
  const [requests, setRequests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    Promise.all([api.getLocations(), api.getNetwork(), api.getRides(), api.getRequests()])
      .then(([locs, net, r, req]) => {
        setLocations(locs);
        setEdges(net);
        setRides(r);
        setRequests(req);
      })
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false));
  }, []);

  return (
    <div>
      <div className="hero">
        <div className="hero-content">
          <h2>{identity ? `Welcome back, ${identity.name.split(" ")[0]}.` : "Get where you're going, share the ride there."}</h2>
          <p>
            Every ride and request lives on a shared road network — matches are found by tracing
            actual overlapping routes, not just nearby zip codes.
          </p>
          <div style={{ marginTop: 18 }}>
            <button className="btn btn-primary"
              onClick={() => navigate(identity?.role === "driver" ? "/post-ride" : "/request-ride")}>
              {identity?.role === "driver" ? "Post a ride" : "Request a ride"}
            </button>
          </div>
        </div>
        <div className="hero-diagram">
          {!loading && locations.length > 0 && (
            <RouteDiagram
              locations={locations}
              edges={edges}
              highlightPath={rides[0] ? [rides[0].from, rides[0].to] : []}
              dimPath={[]}
            />
          )}
        </div>
      </div>

      {error && <div className="error-banner">Couldn't load data: {error}. Is the API server running?</div>}

      <div className="grid-3">
        <div className="stat-card">
          <div className="num">{loading ? "…" : rides.length}</div>
          <div className="label">Active rides today</div>
        </div>
        <div className="stat-card">
          <div className="num">{loading ? "…" : requests.length}</div>
          <div className="label">Pending requests</div>
        </div>
        <div className="stat-card">
          <div className="num">{loading ? "…" : locations.length}</div>
          <div className="label">Stops on the network</div>
        </div>
      </div>

      <div className="card" style={{ marginTop: 16 }}>
        <div className="eyebrow">Recent rides offered</div>
        {loading &&
          [1, 2, 3].map((i) => (
            <div key={i} style={{ display: "flex", gap: 14, alignItems: "center", padding: "14px 0" }}>
              <div className="skeleton" style={{ width: 40, height: 40, borderRadius: "50%" }} />
              <div style={{ flex: 1 }}>
                <div className="skeleton" style={{ width: "40%", height: 14, marginBottom: 8 }} />
                <div className="skeleton" style={{ width: "60%", height: 12 }} />
              </div>
            </div>
          ))}
        {!loading && rides.length === 0 && (
          <p style={{ color: "var(--muted)", fontSize: "0.9rem", padding: "12px 0" }}>
            No rides posted yet. Be the first to offer one.
          </p>
        )}
        {!loading &&
          rides.slice(0, 3).map((r, i) => {
            const colorKey = Object.keys(COLORS)[i % 4];
            return (
              <div key={r.id} className="match-card" style={{ padding: "14px 0" }}>
                <div className="match-left">
                  <div className="avatar" style={{ background: COLORS[colorKey] }}>{initials(r.driver)}</div>
                  <div>
                    <div className="match-name">{r.driver}</div>
                    <div className="match-sub mono">{r.from} → {r.to} · {r.time}</div>
                  </div>
                </div>
                <div className="match-sub">{r.seats} seats</div>
              </div>
            );
          })}
      </div>
    </div>
  );
}
