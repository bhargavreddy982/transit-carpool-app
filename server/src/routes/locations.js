import { Router } from "express";
import { getSession } from "../db/driver.js";
import { handleDbError } from "../utils/dbErrors.js";

const router = Router();

// GET /api/locations - all stops on the network
router.get("/", async (req, res) => {
  const session = getSession();
  try {
    const result = await session.run(
      `MATCH (l:Location) RETURN l.id AS id, l.name AS name, l.lat AS lat, l.lng AS lng`
    );
    const locations = result.records.map((r) => r.toObject());
    res.json(locations);
  } catch (err) {
    handleDbError(res, err, "Failed to fetch locations");
  } finally {
    await session.close();
  }
});

// GET /api/locations/network - full road network (nodes + edges), for rendering the map
router.get("/network", async (req, res) => {
  const session = getSession();
  try {
    const result = await session.run(
      `MATCH (a:Location)-[r:ROAD_TO]->(b:Location)
       RETURN a.id AS from, b.id AS to, r.distance_km AS distance_km, r.avg_time_min AS avg_time_min`
    );
    const edges = result.records.map((r) => r.toObject());
    res.json(edges);
  } catch (err) {
    handleDbError(res, err, "Failed to fetch network");
  } finally {
    await session.close();
  }
});

export default router;
