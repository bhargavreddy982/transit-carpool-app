import { useEffect, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { api } from "../api";
import RouteDiagram from "../components/RouteDiagram";
import EmptyState from "../components/EmptyState";

export default function MatchDetail() {
  const location = useLocation();
  const navigate = useNavigate();
  const { match, request } = location.state || {};
  const [locations, setLocations] = useState([]);
  const [edges, setEdges] = useState([]);
  const [requestState, setRequestState] = useState("idle"); // idle | requesting | requested | error
  const [requestError, setRequestError] = useState("");

  useEffect(() => {
    Promise.all([api.getLocations(), api.getNetwork()]).then(([locs, net]) => {
      setLocations(locs);
      setEdges(net);
    });
  }, []);

  function locName(id) {
    return locations.find((l) => l.id === id)?.name || id;
  }

  async function handleRequestMatch() {
    setRequestState("requesting");
    setRequestError("");
    try {
      await api.matchRequest(request.id, match.id);
      setRequestState("requested");
    } catch (err) {
      setRequestError(err.message);
      setRequestState("error");
    }
  }

  if (!match || !request) {
    return (
      <div className="card">
        <EmptyState title="Match not found" description="Head back and pick a match to view."
          navTo="/matches" navLabel="Back to matches" />
      </div>
    );
  }

  const path = match.routeStops || [match.from, request.pickup, request.dropoff, match.to];
  const dimPath = [match.from, match.to];

  return (
    <div>
      <button className="back-link" onClick={() => navigate(-1)}>← Back to matches</button>
      <div className="page-head">
        <div className="eyebrow">Route match</div>
        <h2>{match.driver}'s route, with your stop added</h2>
      </div>

      <div className="hero" style={{ padding: 20 }}>
        <div style={{ height: 320 }}>
          {locations.length > 0 && (
            <RouteDiagram
              locations={locations}
              edges={edges}
              highlightPath={path}
              dimPath={dimPath}
              detourFrom={request.pickup}
              detourTo={request.dropoff}
            />
          )}
        </div>
      </div>

      <div className="card">
        <div className="eyebrow">Why this match</div>
        <p style={{ fontSize: "0.9rem", color: "var(--ink-soft)", lineHeight: 1.6 }}>
          {match.driver} is already driving from <strong>{locName(match.from)}</strong> to{" "}
          <strong>{locName(match.to)}</strong>. Adding your pickup at <strong>{locName(request.pickup)}</strong> and
          drop-off at <strong>{locName(request.dropoff)}</strong> adds about{" "}
          <strong>{match.detourKm} km ({match.detourMin} min)</strong> to their trip — the dashed line shows their
          original direct route, the solid teal line shows the route with your stop, and the coral segment is the
          added detour. This path was computed with a graph shortest-path query over the road network, not a
          straight-line estimate.
        </p>
        <div className="stats-row">
          <div className="mini-stat"><div className="v">{match.detourKm} km</div><div className="l">Detour distance</div></div>
          <div className="mini-stat"><div className="v">{match.detourMin} min</div><div className="l">Added time</div></div>
          <div className="mini-stat"><div className="v">{match.seats}</div><div className="l">Seats free</div></div>
          <div className="mini-stat"><div className="v">{match.time}</div><div className="l">Departure</div></div>
        </div>
        <div className="divider" />
        {requestState === "requested" ? (
          <div style={{ color: "#1F8A8C", fontSize: "0.9rem", fontWeight: 600 }}>
            ✓ Requested — waiting for {match.driver.split(" ")[0]} to accept.
          </div>
        ) : (
          <button className="btn btn-primary" onClick={handleRequestMatch} disabled={requestState === "requesting"}>
            {requestState === "requesting" ? "Requesting…" : "Request this match"}
          </button>
        )}
        {requestState === "error" && (
          <div className="error-banner" style={{ marginTop: 10 }}>Couldn't request match: {requestError}</div>
        )}
      </div>
    </div>
  );
}
