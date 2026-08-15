import { Router } from "express";
import { randomUUID } from "crypto";
import { getSession } from "../db/driver.js";
import { handleDbError } from "../utils/dbErrors.js";

const router = Router();

// GET /api/rides - all scheduled rides
router.get("/", async (req, res) => {
  const session = getSession();
  try {
    const result = await session.run(
      `MATCH (driver:User)-[:OFFERS]->(r:Ride {status: "scheduled"})
       MATCH (r)-[:STARTS_AT]->(start), (r)-[:ENDS_AT]->(dest)
       RETURN r.id AS id, driver.name AS driver, start.id AS from, dest.id AS to,
              r.time AS time, r.seats AS seats
       ORDER BY r.time`
    );
    res.json(result.records.map((r) => r.toObject()));
  } catch (err) {
    handleDbError(res, err, "Failed to fetch rides");
  } finally {
    await session.close();
  }
});

// POST /api/rides - post a new ride
// body: { driverName, from, to, time, seats }
router.post("/", async (req, res) => {
  const { driverName, from, to, time, seats } = req.body;
  if (!driverName || !from || !to || !time || !seats) {
    return res.status(400).json({ error: "Missing required fields" });
  }
  const session = getSession();
  try {
    const driverId = "u_" + randomUUID().slice(0, 8);
    const rideId = "r_" + randomUUID().slice(0, 8);

    const result = await session.run(
      `MERGE (driver:User {name: $driverName})
       ON CREATE SET driver.id = $driverId, driver.role = "driver"
       WITH driver
       MATCH (start:Location {id: $from})
       MATCH (dest:Location {id: $to})
       CREATE (r:Ride {id: $rideId, time: $time, seats: $seats, status: "scheduled"})
       MERGE (driver)-[:OFFERS]->(r)
       MERGE (r)-[:STARTS_AT]->(start)
       MERGE (r)-[:ENDS_AT]->(dest)
       RETURN r.id AS id, driver.name AS driver, start.id AS from, dest.id AS to, r.time AS time, r.seats AS seats`,
      { driverName, from, to, time, seats: Number(seats), driverId, rideId }
    );
    res.status(201).json(result.records[0].toObject());
  } catch (err) {
    handleDbError(res, err, "Failed to create ride");
  } finally {
    await session.close();
  }
});

export default router;
