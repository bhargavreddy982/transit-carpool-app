import { Router } from "express";
import { randomUUID } from "crypto";
import { getSession } from "../db/driver.js";
import { handleDbError } from "../utils/dbErrors.js";

const router = Router();

// GET /api/requests - all pending ride requests
router.get("/", async (req, res) => {
  const session = getSession();
  try {
    const result = await session.run(
      `MATCH (rider:User)-[:REQUESTED]->(rr:RideRequest {status: "pending"})
       MATCH (rr)-[:PICKUP_AT]->(pickup), (rr)-[:DROPOFF_AT]->(dropoff)
       RETURN rr.id AS id, rider.name AS rider, pickup.id AS pickup, dropoff.id AS dropoff, rr.time AS time`
    );
    res.json(result.records.map((r) => r.toObject()));
  } catch (err) {
    handleDbError(res, err, "Failed to fetch requests");
  } finally {
    await session.close();
  }
});

// POST /api/requests - create a new ride request
// body: { riderName, pickup, dropoff, time }
router.post("/", async (req, res) => {
  const { riderName, pickup, dropoff, time } = req.body;
  if (!riderName || !pickup || !dropoff || !time) {
    return res.status(400).json({ error: "Missing required fields" });
  }
  const session = getSession();
  try {
    const riderId = "u_" + randomUUID().slice(0, 8);
    const requestId = "q_" + randomUUID().slice(0, 8);

    const result = await session.run(
      `MERGE (rider:User {name: $riderName})
       ON CREATE SET rider.id = $riderId, rider.role = "rider"
       WITH rider
       MATCH (pickup:Location {id: $pickup})
       MATCH (dropoff:Location {id: $dropoff})
       CREATE (rr:RideRequest {id: $requestId, time: $time, status: "pending"})
       MERGE (rider)-[:REQUESTED]->(rr)
       MERGE (rr)-[:PICKUP_AT]->(pickup)
       MERGE (rr)-[:DROPOFF_AT]->(dropoff)
       RETURN rr.id AS id, rider.name AS rider, pickup.id AS pickup, dropoff.id AS dropoff, rr.time AS time`,
      { riderName, pickup, dropoff, time, riderId, requestId }
    );
    res.status(201).json(result.records[0].toObject());
  } catch (err) {
    handleDbError(res, err, "Failed to create request");
  } finally {
    await session.close();
  }
});

// PATCH /api/requests/:id/status - move a ride request through its lifecycle
// body: { status, rideId } — rideId is required (and only used) when status is "matched"
// Valid transitions: pending -> matched -> accepted -> completed
router.patch("/:id/status", async (req, res) => {
  const { id } = req.params;
  const { status, rideId } = req.body;
  const ALLOWED_FROM = { matched: "pending", accepted: "matched", completed: "accepted" };

  if (!ALLOWED_FROM[status]) {
    return res.status(400).json({ error: "status must be one of: matched, accepted, completed" });
  }
  if (status === "matched" && !rideId) {
    return res.status(400).json({ error: "rideId is required to request a match" });
  }

  const session = getSession();
  try {
    const current = await session.run(
      `MATCH (rr:RideRequest {id: $id}) RETURN rr.status AS status`,
      { id }
    );
    if (current.records.length === 0) {
      return res.status(404).json({ error: "Ride request not found" });
    }
    const currentStatus = current.records[0].get("status");
    if (currentStatus !== ALLOWED_FROM[status]) {
      return res.status(409).json({
        error: `Cannot mark request as "${status}" from its current status "${currentStatus}"`,
      });
    }

    let result;
    if (status === "matched") {
      result = await session.run(
        `MATCH (rr:RideRequest {id: $id})
         MATCH (ride:Ride {id: $rideId})
         SET rr.status = "matched"
         MERGE (rr)-[:MATCHED_TO]->(ride)
         RETURN rr.id AS id, rr.status AS status, ride.id AS rideId`,
        { id, rideId }
      );
      if (result.records.length === 0) {
        return res.status(404).json({ error: "Ride not found" });
      }
    } else {
      result = await session.run(
        `MATCH (rr:RideRequest {id: $id})
         SET rr.status = $status
         RETURN rr.id AS id, rr.status AS status`,
        { id, status }
      );
    }
    res.json(result.records[0].toObject());
  } catch (err) {
    handleDbError(res, err, "Failed to update request status");
  } finally {
    await session.close();
  }
});

// GET /api/requests/mine/:riderName - a rider's own requests, across every status
// (pending, matched, accepted, completed), most recent first. Includes the matched
// driver + ride time/seats once a request has moved past "pending", so a rider can
// see a request through to "Ride completed" on their own page.
router.get("/mine/:riderName", async (req, res) => {
  const { riderName } = req.params;
  const session = getSession();
  try {
    const result = await session.run(
      `MATCH (rider:User {name: $riderName})-[:REQUESTED]->(rr:RideRequest)
       MATCH (rr)-[:PICKUP_AT]->(pickup), (rr)-[:DROPOFF_AT]->(dropoff)
       OPTIONAL MATCH (rr)-[:MATCHED_TO]->(ride:Ride)<-[:OFFERS]-(driver:User)
       RETURN rr.id AS id, rr.status AS status, rr.time AS time,
              pickup.id AS pickup, dropoff.id AS dropoff,
              driver.name AS driver, ride.id AS rideId, ride.seats AS seats
       ORDER BY rr.time DESC`,
      { riderName }
    );
    res.json(result.records.map((r) => r.toObject()));
  } catch (err) {
    handleDbError(res, err, "Failed to fetch your requests");
  } finally {
    await session.close();
  }
});

// GET /api/requests/incoming/:driverName - requests matched/accepted against this driver's rides
router.get("/incoming/:driverName", async (req, res) => {
  const { driverName } = req.params;
  const session = getSession();
  try {
    const result = await session.run(
      `MATCH (driver:User {name: $driverName})-[:OFFERS]->(ride:Ride)
       MATCH (rr:RideRequest)-[:MATCHED_TO]->(ride)
       WHERE rr.status IN ["matched", "accepted"]
       MATCH (rider:User)-[:REQUESTED]->(rr)
       MATCH (rr)-[:PICKUP_AT]->(pickup), (rr)-[:DROPOFF_AT]->(dropoff)
       RETURN rr.id AS id, rr.status AS status, rider.name AS rider,
              pickup.id AS pickup, dropoff.id AS dropoff, rr.time AS time,
              ride.id AS rideId
       ORDER BY rr.time`,
      { driverName }
    );
    res.json(result.records.map((r) => r.toObject()));
  } catch (err) {
    handleDbError(res, err, "Failed to fetch incoming requests");
  } finally {
    await session.close();
  }
});

export default router;
