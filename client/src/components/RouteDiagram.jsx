const COLORS = { amber: "#F2A93C", teal: "#2BB3AC", coral: "#FF6B5B", violet: "#8B7FD1" };

/**
 * Renders the road network as a schematic diagram (transit-map style).
 * - locations: [{id, name, lat, lng}]  (lat/lng used as plot coordinates for the schematic)
 * - edges: [{from, to}]
 * - highlightPath / dimPath: arrays of location ids to draw as a route line
 * - detourFrom / detourTo: ids of the inserted pickup/dropoff, drawn in coral
 */
export default function RouteDiagram({
  locations = [],
  edges = [],
  highlightPath = [],
  dimPath = [],
  detourFrom = null,
  detourTo = null,
  showLabels = true,
}) {
  if (!locations.length) return null;

  // Normalize lat/lng into a 0-520 x 0-340 schematic canvas
  const lats = locations.map((l) => l.lat);
  const lngs = locations.map((l) => l.lng);
  const minLat = Math.min(...lats), maxLat = Math.max(...lats);
  const minLng = Math.min(...lngs), maxLng = Math.max(...lngs);
  const W = 520, H = 340, PAD = 40;
  const project = (loc) => ({
    x: PAD + ((loc.lng - minLng) / (maxLng - minLng || 1)) * (W - PAD * 2),
    y: H - PAD - ((loc.lat - minLat) / (maxLat - minLat || 1)) * (H - PAD * 2),
  });
  const byId = Object.fromEntries(locations.map((l) => [l.id, { ...l, ...project(l) }]));

  return (
    <svg viewBox={`0 0 ${W} ${H}`} xmlns="http://www.w3.org/2000/svg" style={{ width: "100%", height: "100%" }}>
      {edges.map((e, i) => {
        const a = byId[e.from], b = byId[e.to];
        if (!a || !b) return null;
        return (
          <line key={i} x1={a.x} y1={a.y} x2={b.x} y2={b.y}
            stroke="rgba(255,255,255,0.12)" strokeWidth="3" strokeLinecap="round" />
        );
      })}
      {dimPath.slice(0, -1).map((id, i) => {
        const a = byId[id], b = byId[dimPath[i + 1]];
        if (!a || !b) return null;
        return (
          <line key={"dim" + i} x1={a.x} y1={a.y} x2={b.x} y2={b.y}
            stroke="rgba(255,255,255,0.35)" strokeWidth="3" strokeDasharray="2 6" strokeLinecap="round" />
        );
      })}
      {highlightPath.slice(0, -1).map((id, i) => {
        const nextId = highlightPath[i + 1];
        const a = byId[id], b = byId[nextId];
        if (!a || !b) return null;
        const isDetour = detourFrom && (id === detourFrom || nextId === detourFrom || id === detourTo || nextId === detourTo);
        return (
          <line key={"hl" + i} x1={a.x} y1={a.y} x2={b.x} y2={b.y}
            stroke={isDetour ? COLORS.coral : COLORS.teal} strokeWidth="4.5" strokeLinecap="round" />
        );
      })}
      {locations.map((l) => {
        const p = byId[l.id];
        const onPath = highlightPath.includes(l.id) || dimPath.includes(l.id);
        return (
          <g key={l.id}>
            <circle cx={p.x} cy={p.y} r={onPath ? 7 : 5}
              fill={onPath ? "#fff" : "rgba(255,255,255,0.35)"}
              stroke={COLORS.violet} strokeWidth={onPath ? 2 : 0} />
            {showLabels && onPath && (
              <text x={p.x + 10} y={p.y - 8} fontFamily="IBM Plex Mono" fontSize="10" fill="rgba(255,255,255,0.75)">
                {l.name}
              </text>
            )}
          </g>
        );
      })}
    </svg>
  );
}
