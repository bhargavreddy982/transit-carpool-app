import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { api } from "../api";
import EmptyState from "../components/EmptyState";
import { useIdentity } from "../context/IdentityContext";

const COLORS = { amber: "#F2A93C", teal: "#2BB3AC", coral: "#FF6B5B", violet: "#8B7FD1" };

const STATUS_META = {
  pending: { label: "Finding drivers", cls: "badge-ok" },
  matched: { label: "Waiting on driver", cls: "badge-ok" },
  accepted: { label: "Confirmed", cls: "badge-good" },
  completed: { label: "Ride completed", cls: "badge-done" },
};

function initials(name) {
  return name.split(" ").map((w) => w[0]).slice(0, 2).join("");
}

export default function MyRides() {
  const { identity } = useIdentity();
  const navigate = useNavigate();
  const [items, setItems] = useState([]);
  const [locations, setLocations] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    Promise.all([api.getMyRequests(identity.name), api.getLocations()])
      .then(([reqs, locs]) => {
        setItems(reqs);
        setLocations(locs);
      })
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function locName(id) {
    return locations.find((l) => l.id === id)?.name || id;
  }

  const active = items.filter((it) => it.status !== "completed");
  const completed = items.filter((it) => it.status === "completed");

  function Row({ it }) {
    const meta = STATUS_META[it.status] || { label: it.status, cls: "badge-ok" };
    return (
      <div className="match-card">
        <div className="match-left">
          <div className="avatar" style={{ background: it.driver ? COLORS.teal : "rgba(255,255,255,0.12)" }}>
            {it.driver ? initials(it.driver) : "?"}
          </div>
          <div>
            <div className="match-name">{locName(it.pickup)} → {locName(it.dropoff)}</div>
            <div className="match-sub mono">
              {it.time}
              {it.driver ? ` · with ${it.driver}` : " · no driver matched yet"}
            </div>
          </div>
        </div>
        <span className={`detour-badge ${meta.cls}`}>{meta.label}</span>
      </div>
    );
  }

  return (
    <div>
      <div className="page-head">
        <div className="eyebrow">Rider</div>
        <h2>My rides</h2>
        <p>Every ride you've requested, from first search to completed trip.</p>
      </div>

      {error && <div className="error-banner">Couldn't load your rides: {error}</div>}

      {loading && (
        <div className="card">
          {[1, 2].map((i) => (
            <div key={i} style={{ display: "flex", gap: 14, alignItems: "center", padding: "14px 0" }}>
              <div className="skeleton" style={{ width: 40, height: 40, borderRadius: "50%" }} />
              <div style={{ flex: 1 }}>
                <div className="skeleton" style={{ width: "40%", height: 14, marginBottom: 8 }} />
                <div className="skeleton" style={{ width: "60%", height: 12 }} />
              </div>
            </div>
          ))}
        </div>
      )}

      {!loading && items.length === 0 && (
        <div className="card">
          <EmptyState
            title="No rides requested yet"
            description="Once you request a ride, you'll be able to track it here from search through to completion."
            navTo="/request-ride"
            navLabel="Request a ride"
          />
        </div>
      )}

      {!loading && active.length > 0 && (
        <div className="card" style={{ padding: "8px 20px" }}>
          <div className="eyebrow" style={{ padding: "12px 0 4px" }}>In progress</div>
          {active.map((it) => <Row key={it.id} it={it} />)}
        </div>
      )}

      {!loading && completed.length > 0 && (
        <div className="card" style={{ padding: "8px 20px", marginTop: 16 }}>
          <div className="eyebrow" style={{ padding: "12px 0 4px" }}>Completed</div>
          {completed.map((it) => <Row key={it.id} it={it} />)}
        </div>
      )}

      {!loading && items.length > 0 && (
        <div style={{ marginTop: 20, textAlign: "center" }}>
          <button className="btn btn-ghost" onClick={() => navigate("/request-ride")}>Request another ride</button>
        </div>
      )}
    </div>
  );
}
