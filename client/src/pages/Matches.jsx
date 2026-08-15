import { useEffect, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { api } from "../api";
import EmptyState from "../components/EmptyState";

const COLORS = { amber: "#F2A93C", teal: "#2BB3AC", coral: "#FF6B5B", violet: "#8B7FD1" };
function initials(name) {
  return name.split(" ").map((w) => w[0]).slice(0, 2).join("");
}

export default function Matches() {
  const location = useLocation();
  const navigate = useNavigate();
  const [requests, setRequests] = useState([]);
  const [locations, setLocations] = useState([]);
  const [activeRequestId, setActiveRequestId] = useState(location.state?.requestId || null);
  const [result, setResult] = useState(null); // { pickup, dropoff, matches }
  const [loadingMatches, setLoadingMatches] = useState(false);
  const [loadingRequests, setLoadingRequests] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    Promise.all([api.getRequests(), api.getLocations()])
      .then(([reqs, locs]) => {
        setRequests(reqs);
        setLocations(locs);
        if (!activeRequestId && reqs.length) setActiveRequestId(reqs[0].id);
      })
      .finally(() => setLoadingRequests(false));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function locName(id) {
    return locations.find((l) => l.id === id)?.name || id;
  }

  function runSearch() {
    if (!activeRequestId) return;
    setLoadingMatches(true);
    setError(null);
    api.getMatches(activeRequestId)
      .then(setResult)
      .catch((e) => setError(e.message))
      .finally(() => setLoadingMatches(false));
  }

  const activeRequest = requests.find((r) => r.id === activeRequestId);

  if (loadingRequests) {
    return (
      <div>
        <div className="page-head"><h2>Find matches</h2></div>
        <div className="card">
          <div className="skeleton" style={{ height: 20, width: "50%", marginBottom: 10 }} />
          <div className="skeleton" style={{ height: 14, width: "70%" }} />
        </div>
      </div>
    );
  }

  if (!requests.length) {
    return (
      <div>
        <div className="page-head"><h2>Find matches</h2></div>
        <div className="card">
          <EmptyState
            title="No requests yet"
            description="Post a ride request first — then we can search the network for drivers headed your way."
            navTo="/request-ride"
            navLabel="Request a ride"
          />
        </div>
      </div>
    );
  }

  return (
    <div>
      <div className="page-head">
        <div className="eyebrow">Matching for</div>
        <h2>{locName(activeRequest.pickup)} → {locName(activeRequest.dropoff)}</h2>
        <p className="mono">Requested for {activeRequest.time}</p>
      </div>

      {requests.length > 1 && (
        <div className="card" style={{ marginBottom: 16 }}>
          <label>Choose a request</label>
          <select value={activeRequestId} onChange={(e) => { setActiveRequestId(e.target.value); setResult(null); }}>
            {requests.map((r) => (
              <option key={r.id} value={r.id}>{locName(r.pickup)} → {locName(r.dropoff)} ({r.time})</option>
            ))}
          </select>
        </div>
      )}

      {error && <div className="error-banner">Couldn't fetch matches: {error}</div>}

      {loadingMatches && (
        <div className="card">
          {[1, 2, 3].map((i) => (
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

      {!loadingMatches && result && result.matches.length > 0 && (
        <div className="card" style={{ padding: "8px 20px" }}>
          {result.matches.map((m, i) => {
            const colorKey = Object.keys(COLORS)[i % 4];
            return (
              <div key={m.id} className="match-card">
                <div className="match-left">
                  <div className="avatar" style={{ background: COLORS[colorKey] }}>{initials(m.driver)}</div>
                  <div>
                    <div className="match-name">{m.driver}</div>
                    <div className="match-sub mono">{locName(m.from)} → {locName(m.to)} · {m.time} · {m.seats} seats</div>
                  </div>
                </div>
                <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
                  <span className={`detour-badge ${m.detourKm <= 3 ? "badge-good" : "badge-ok"}`}>
                    +{m.detourKm} km · {m.detourMin} min detour
                  </span>
                  <button className="btn btn-ghost"
                    onClick={() => navigate(`/matches/${m.id}`, { state: { match: m, request: activeRequest, colorKey } })}>
                    View route
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {!loadingMatches && result && result.matches.length === 0 && (
        <div className="card">
          <EmptyState
            title="No drivers match right now"
            description="Nobody heading your way within a reasonable detour at the moment. Try a different pickup point or check back later."
          />
        </div>
      )}

      {!loadingMatches && !result && (
        <div className="card">
          <EmptyState title="Ready to search"
            description="We'll compare your requested trip against every active driver route on the network." />
          <div style={{ padding: "0 20px 20px", textAlign: "center" }}>
            <button className="btn btn-primary" onClick={runSearch}>Search the network</button>
          </div>
        </div>
      )}
    </div>
  );
}
