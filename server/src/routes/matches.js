import { Router } from "express";
import { getSession } from "../db/driver.js";
import { handleDbError } from "../utils/dbErrors.js";

const router = Router();

// A detour beyond this is considered "not really on the driver's way" and is
// filtered out rather than surfaced as a match. Tuned to this seed network's
// scale (edges are ~2-5km); expose as a query param so it's not a hidden magic number.
const DEFAULT_MAX_DETOUR_KM = 6;

/**
 * Computes the shortest-path distance (in km) between two Location ids
 * by summing ROAD_TO.distance_km along the shortest path.
 */
async function shortestDistance(session, fromId, toId) {
  // shortestPath with `*..15` has an implicit minimum of 1 relationship, so when
  // fromId === toId (e.g. a driver's ride starts exactly at the rider's pickup point)
  // the query can't express "0 hops" - it would instead find the shortest *cycle*
  // back to the same node and return that inflated distance. Handle it directly.
  if (fromId === toId) {
    return { distance: 0, stops: [fromId] };
  }
  const result = await session.run(
    `MATCH (a:Location {id: $fromId}), (b:Location {id: $toId})
     MATCH path = shortestPath((a)-[:ROAD_TO*..15]-(b))
     RETURN reduce(d = 0.0, r in relationships(path) | d + r.distance_km) AS distance,
            [n IN nodes(path) | n.id] AS stops
     `,
    { fromId, toId }
  );
  if (result.records.length === 0) return null;
  const rec = result.records[0];
  return { distance: rec.get("distance"), stops: rec.get("stops") };
}

// GET /api/matches/:requestId - find and rank drivers for a ride request
// This is the graph-native core feature: for each candidate ride, we compute
// the driver's baseline shortest path (no passenger) and the shortest path
// with the rider's pickup/dropoff inserted. The difference is the "detour cost" -
// the extra distance the driver would need to travel to give this rider a lift.
router.get("/:requestId", async (req, res) => {
  const { requestId } = req.params;
  const maxDetourKm = req.query.maxDetourKm ? Number(req.query.maxDetourKm) : DEFAULT_MAX_DETOUR_KM;
  let session;
  try {
    session = getSession();
    const reqResult = await session.run(
      `MATCH (rr:RideRequest {id: $requestId})-[:PICKUP_AT]->(pickup)
       MATCH (rr)-[:DROPOFF_AT]->(dropoff)
       RETURN pickup.id AS pickup, dropoff.id AS dropoff`,
      { requestId }
    );
    if (reqResult.records.length === 0) {
      return res.status(404).json({ error: "Ride request not found" });
    }
    const { pickup, dropoff } = reqResult.records[0].toObject();

    const ridesResult = await session.run(
      `MATCH (driver:User)-[:OFFERS]->(r:Ride {status: "scheduled"})
       MATCH (r)-[:STARTS_AT]->(start), (r)-[:ENDS_AT]->(dest)
       RETURN r.id AS id, driver.name AS driver, start.id AS from, dest.id AS to,
              r.time AS time, r.seats AS seats`
    );
    const rides = ridesResult.records.map((r) => r.toObject());

    const matches = [];
    for (const ride of rides) {
      if (ride.seats < 1) continue; // no free seats - not a real candidate

      const baseline = await shortestDistance(session, ride.from, ride.to);
      if (!baseline) continue;

      // Route with the rider's pickup and dropoff inserted along the way
      const legA = await shortestDistance(session, ride.from, pickup);
      const legB = await shortestDistance(session, pickup, dropoff);
      const legC = await shortestDistance(session, dropoff, ride.to);
      if (!legA || !legB || !legC) continue;

      const withDetour = legA.distance + legB.distance + legC.distance;
      const detourKm = Math.max(0, withDetour - baseline.distance);
      if (detourKm > maxDetourKm) continue; // too far out of the driver's way - not a real match

      const detourMin = Math.round(detourKm * 2.2); // rough avg speed conversion

      matches.push({
        ...ride,
        baselineKm: Math.round(baseline.distance * 10) / 10,
        detourKm: Math.round(detourKm * 10) / 10,
        detourMin,
        routeStops: [...legA.stops, ...legB.stops.slice(1), ...legC.stops.slice(1)],
      });
    }

    matches.sort((a, b) => a.detourKm - b.detourKm);
    res.json({ pickup, dropoff, matches });
  } catch (err) {
    handleDbError(res, err, "Failed to compute matches");
  } finally {
    if (session) await session.close();
  }
});

export default router;