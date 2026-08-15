/**
 * Seeds CognoDB with:
 *  - Location nodes forming a small road network (with ROAD_TO relationships)
 *  - A few sample Users, Rides, and RideRequests
 *
 * Run with: npm run seed
 */
import { getSession, closeDriver, verifyConnection } from "../db/driver.js";

const locations = [
  { id: "A", name: "Riverside Terminal", lat: 12.971, lng: 77.594 },
  { id: "B", name: "Oak & 5th", lat: 12.978, lng: 77.601 },
  { id: "C", name: "Market Square", lat: 12.983, lng: 77.609 },
  { id: "D", name: "Tech Park", lat: 12.991, lng: 77.621 },
  { id: "E", name: "Greenwood Heights", lat: 12.965, lng: 77.598 },
  { id: "F", name: "Downtown Plaza", lat: 12.979, lng: 77.612 },
  { id: "G", name: "University Gate", lat: 12.994, lng: 77.630 },
  { id: "H", name: "Harbor View", lat: 12.988, lng: 77.635 },
];

// [from, to, distance_km, avg_time_min]
const roads = [
  ["A", "B", 3.2, 7],
  ["B", "C", 2.8, 6],
  ["C", "D", 4.1, 9],
  ["A", "E", 2.5, 5],
  ["E", "F", 3.6, 8],
  ["F", "C", 2.1, 5],
  ["F", "G", 4.8, 10],
  ["G", "H", 2.4, 5],
  ["D", "H", 3.0, 7],
  ["B", "F", 3.3, 7],
];

const users = [
  { id: "u1", name: "Meera Kapoor", role: "driver" },
  { id: "u2", name: "Arjun Sinha", role: "driver" },
  { id: "u3", name: "Fatima Raza", role: "driver" },
  { id: "u4", name: "Devon Clarke", role: "driver" },
  { id: "u5", name: "You", role: "rider" },
];

const rides = [
  { id: "r1", driverId: "u1", from: "A", to: "D", time: "08:15", seats: 3 },
  { id: "r2", driverId: "u2", from: "E", to: "H", time: "08:30", seats: 2 },
  { id: "r3", driverId: "u3", from: "B", to: "G", time: "09:00", seats: 1 },
  { id: "r4", driverId: "u4", from: "A", to: "H", time: "08:45", seats: 4 },
];

async function run() {
  await verifyConnection();
  const session = getSession();
  try {
    console.log("[seed] Clearing existing data...");
    await session.run("MATCH (n) DETACH DELETE n");

    console.log("[seed] Creating constraints...");
    await session.run(
      "CREATE CONSTRAINT location_id IF NOT EXISTS FOR (l:Location) REQUIRE l.id IS UNIQUE"
    );
    await session.run(
      "CREATE CONSTRAINT user_id IF NOT EXISTS FOR (u:User) REQUIRE u.id IS UNIQUE"
    );
    await session.run(
      "CREATE CONSTRAINT ride_id IF NOT EXISTS FOR (r:Ride) REQUIRE r.id IS UNIQUE"
    );

    console.log("[seed] Creating locations...");
    for (const loc of locations) {
      await session.run(
        `MERGE (l:Location {id: $id}) SET l.name = $name, l.lat = $lat, l.lng = $lng`,
        loc
      );
    }

    console.log("[seed] Creating road network...");
    for (const [from, to, distance_km, avg_time_min] of roads) {
      await session.run(
        `MATCH (a:Location {id: $from}), (b:Location {id: $to})
         MERGE (a)-[r:ROAD_TO]->(b)
         SET r.distance_km = $distance_km, r.avg_time_min = $avg_time_min
         MERGE (b)-[r2:ROAD_TO]->(a)
         SET r2.distance_km = $distance_km, r2.avg_time_min = $avg_time_min`,
        { from, to, distance_km, avg_time_min }
      );
    }

    console.log("[seed] Creating users...");
    for (const u of users) {
      await session.run(
        `MERGE (u:User {id: $id}) SET u.name = $name, u.role = $role`,
        u
      );
    }

    console.log("[seed] Creating rides...");
    for (const ride of rides) {
      await session.run(
        `MATCH (driver:User {id: $driverId})
         MATCH (start:Location {id: $from})
         MATCH (dest:Location {id: $to})
         MERGE (r:Ride {id: $id})
         SET r.time = $time, r.seats = $seats, r.status = "scheduled"
         MERGE (driver)-[:OFFERS]->(r)
         MERGE (r)-[:STARTS_AT]->(start)
         MERGE (r)-[:ENDS_AT]->(dest)`,
        ride
      );
    }

    console.log("[seed] Done. Seeded", locations.length, "locations,", roads.length, "roads,", rides.length, "rides.");
  } finally {
    await session.close();
    await closeDriver();
  }
}

run().catch((err) => {
  console.error("[seed] Failed:", err);
  process.exit(1);
});
