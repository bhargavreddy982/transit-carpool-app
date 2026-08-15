import { useEffect, useState } from "react";
import { api } from "../api";
import EmptyState from "../components/EmptyState";
import { useIdentity } from "../context/IdentityContext";

const COLORS = { amber: "#F2A93C", teal: "#2BB3AC", coral: "#FF6B5B", violet: "#8B7FD1" };
function initials(name) {
  return name.split(" ").map((w) => w[0]).slice(0, 2).join("");
}

export default function Requests() {
  const { identity } = useIdentity();
  const [items, setItems] = useState([]);
  const [locations, setLocations] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [busyId, setBusyId] = useState(null);

  function load() {
    setLoading(true);
    setError(null);
    Promise.all([api.getIncomingRequests(identity.name), api.getLocations()])
      .then(([reqs, locs]) => {
        setItems(reqs);
        setLocations(locs);
      })
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false));
  }

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function locName(id) {
    return locations.find((l) => l.id === id)?.name || id;
  }

  async function handleAccept(id) {
    setBusyId(id);
    try {
      await api.acceptRequest(id);
      load();
    } catch (e) {
      setError(e.message);
      setBusyId(null);
    }
  }

  async function handleComplete(id) {
    setBusyId(id);
    try {
      await api.completeRequest(id);
      load();
    } catch (e) {
      setError(e.message);
      setBusyId(null);
    }
  }

  return (
    <div>
      <div className="page-head">
        <div className="eyebrow">Driver</div>
        <h2>Ride requests</h2>
        <p>Riders who've requested a seat on one of your rides.</p>
      </div>

      {error && <div className="error-banner">Couldn't load requests: {error}</div>}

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
            title="No requests yet"
            description="When a rider requests a seat on one of your rides, it'll show up here for you to accept."
          />
        </div>
      )}

      {!loading && items.length > 0 && (
        <div className="card" style={{ padding: "8px 20px" }}>
          {items.map((it, i) => {
            const colorKey = Object.keys(COLORS)[i % 4];
            return (
              <div key={it.id} className="match-card">
                <div className="match-left">
                  <div className="avatar" style={{ background: COLORS[colorKey] }}>{initials(it.rider)}</div>
                  <div>
                    <div className="match-name">{it.rider}</div>
                    <div className="match-sub mono">{locName(it.pickup)} → {locName(it.dropoff)} · {it.time}</div>
                  </div>
                </div>
                <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                  <span className={`detour-badge ${it.status === "accepted" ? "badge-good" : "badge-ok"}`}>
                    {it.status}
                  </span>
                  {it.status === "matched" && (
                    <button className="btn btn-primary" disabled={busyId === it.id} onClick={() => handleAccept(it.id)}>
                      {busyId === it.id ? "Accepting…" : "Accept"}
                    </button>
                  )}
                  {it.status === "accepted" && (
                    <button className="btn btn-ghost" disabled={busyId === it.id} onClick={() => handleComplete(it.id)}>
                      {busyId === it.id ? "Completing…" : "Mark trip complete"}
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
