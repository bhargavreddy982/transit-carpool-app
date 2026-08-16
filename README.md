# Transit — Graph-Backed Carpool Route Matching

A small full-stack app that matches riders with drivers by tracing actual route overlap
through a road-network graph — not just proximity or exact origin/destination matches.

Built for the Wexa AI full-stack assignment, backed by **CognoDB** (openCypher over Bolt).

## What it does

- Drivers post a ride (origin → destination, time, seats).
- Riders request a trip (pickup → drop-off, time).
- The app finds drivers whose route can reasonably absorb the rider's trip, ranked by
  **detour cost** — the extra distance the driver would have to travel to make the pickup
  and drop-off — computed with real shortest-path graph queries, not straight-line estimates.
- Every match includes an **explainability view**: the actual path through the road network,
  with the added detour segment visually highlighted.

## Tech stack

- **Frontend:** React + Vite, plain CSS (no framework), `react-router-dom`
- **Backend:** Node.js + Express, official `neo4j-driver` (CognoDB speaks Bolt/openCypher,
  so the standard driver works unmodified)
- **Database:** CognoDB (managed graph database, console.cognodb.com)

## Project structure

```
carpool-graph-app/
├── client/          React + Vite frontend
│   └── src/
│       ├── pages/           Dashboard, PostRide, RequestRide, Matches, MatchDetail,
│       │                    Requests (driver: incoming requests), MyRides (rider: request history)
│       ├── components/      Topbar, RouteDiagram (schematic graph visual), EmptyState, RolePicker
│       ├── context/         IdentityContext (who's using the app — no auth, just a name + role)
│       ├── utils/time.js    5-minute-interval time options shared by both ride forms
│       └── api.js           Fetch wrapper for the backend API
├── server/          Express API
│   └── src/
│       ├── db/driver.js     CognoDB (Neo4j driver) connection + verifyConnectivity()
│       ├── routes/          locations, rides, requests, matches — every Cypher query lives here
│       ├── utils/dbErrors.js  Shared "is the DB unreachable?" check + 503 response helper
│       └── scripts/seed.js  Seeds the road network + sample data
└── README.md
```

## Screenshots

_Add a few screenshots here before submitting — e.g. the dashboard, a match result with
the route diagram, and the requests/my-rides pages. Save them under `docs/screenshots/`
and reference them like:_

```md
![Dashboard](./docs/screenshots/dashboard.png)
![Match detail — route with detour highlighted](./docs/screenshots/match-detail.png)
```

## Setup

### 1. Provision CognoDB

Go to [console.cognodb.com](https://console.cognodb.com), create a free-tier instance, and
copy the Bolt connection URI, username, and password.

### 2. Backend

```bash
cd server
cp .env.example .env     # fill in your CognoDB URI/user/password
npm install
npm run seed              # loads the road network + sample rides/requests
npm run dev                # starts the API on http://localhost:4000
```

### 3. Frontend

```bash
cd client
cp .env.example .env      # defaults to http://localhost:4000/api, adjust if needed
npm install
npm run dev                # starts the app on http://localhost:5173
```

Open `http://localhost:5173` — you should see the dashboard with the seeded road network
and rides.

## Data model (graph schema)

**Nodes:** `User`, `Location`, `Ride`, `RideRequest`

**Relationships:**
- `(Location)-[:ROAD_TO {distance_km, avg_time_min}]->(Location)` — the road network
- `(User)-[:OFFERS]->(Ride)`, `(Ride)-[:STARTS_AT/:ENDS_AT]->(Location)`
- `(User)-[:REQUESTED]->(RideRequest)`, `(RideRequest)-[:PICKUP_AT/:DROPOFF_AT]->(Location)`

```mermaid
erDiagram
    USER ||--o{ RIDE : OFFERS
    USER ||--o{ RIDE_REQUEST : REQUESTED
    RIDE }o--|| LOCATION : STARTS_AT
    RIDE }o--|| LOCATION : ENDS_AT
    RIDE_REQUEST }o--|| LOCATION : PICKUP_AT
    RIDE_REQUEST }o--|| LOCATION : DROPOFF_AT
    LOCATION ||--o{ LOCATION : ROAD_TO

    USER {
        string id
        string name
        string role
    }
    LOCATION {
        string id
        string name
        float lat
        float lng
    }
    RIDE {
        string id
        string time
        int seats
        string status
    }
    RIDE_REQUEST {
        string id
        string time
        string status
    }
```

Note: `ROAD_TO` is a self-relationship on `Location` (each location connects to its
neighboring locations) — the ERD notation above shows it as a one-to-many self-loop, but
in the actual graph it's a symmetric edge with `distance_km` and `avg_time_min` properties,
created in both directions by the seed script.

## Example Cypher queries

**Multi-hop traversal (satisfies the 2+ hop requirement) and the "awkward in SQL" query —
both at once, in `server/src/routes/matches.js`:**

```cypher
MATCH (a:Location {id: $fromId}), (b:Location {id: $toId})
MATCH path = shortestPath((a)-[:ROAD_TO*..15]-(b))
RETURN reduce(d = 0.0, r in relationships(path) | d + r.distance_km) AS distance,
       [n IN nodes(path) | n.id] AS stops
```

This is called twice per candidate ride — once for the driver's baseline route, once for
the route with the rider's pickup/drop-off inserted — and the difference is the detour
cost that ranks matches. `*..15` means "traverse up to 15 relationships," so this
genuinely walks a variable, multi-hop path (in the seeded network, real shortest paths run
2-3 hops deep, e.g. `A → B → C → D`). A relational database has no native equivalent:
there's no built-in pathfinding operator, so the same logic would mean pulling the whole
`roads` table into application code and implementing Dijkstra's algorithm by hand — the
database would only ever act as a row store, not actually help with the traversal.

**Parameterization:** every query in this repo is called as `session.run(cypher, params)`
with `$paramName` placeholders (see `server/src/db/driver.js` and every file in
`server/src/routes/`) — no Cypher string is ever built by concatenating variables into
the query text.

## Why a graph database?

The core problem this app solves — *"whose route can reasonably absorb this rider's trip,
and by how much extra distance?"* — is fundamentally a **path-comparison problem over a
network**, not a lookup problem. That shape is what makes a graph database the right fit
here, for a few concrete reasons:

1. **Shortest-path is a native graph operation.** CognoDB (via Cypher) provides
   `shortestPath()` as a first-class query primitive. Finding the driver's baseline route
   and the route with a detour inserted is one query each. A relational database has no
   built-in pathfinding — you'd need to pull the road network into application memory and
   implement Dijkstra's or A* yourself, using the database only as a plain row store.

2. **The matching engine runs pathfinding repeatedly, for every candidate.** For one ride
   request, we compute multiple shortest paths against every scheduled ride (baseline route,
   plus the route with pickup/drop-off inserted). In CognoDB this is a fast, indexed,
   native traversal each time. In a relational schema, every one of these would mean
   re-running a hand-rolled graph algorithm in application code.

3. **The road network is naturally node-and-edge shaped.** Intersections connect to a
   handful of neighbors in an irregular way — there's no clean tabular normalization for
   this that doesn't just end up reinventing an adjacency list. Graph databases store this
   adjacency directly (index-free adjacency), so hopping to a neighboring location is a
   pointer follow, not an indexed lookup that gets more expensive as the network grows.

4. **Explainability comes naturally.** A match's "why" is literally the path returned by
   the query — we render it directly instead of reconstructing an explanation from joined
   rows after the fact.

**Where this trade-off cuts the other way:** for a road network this small, a relational
database with a recursive CTE could realistically also answer these queries — the
performance gap only becomes decisive at larger scale or greater traversal depth (e.g.
multi-driver chained rides, which the current schema is set up to support but the API
doesn't implement yet). The honest case for a graph database here is that the *query
patterns* — traversal, path comparison, path-as-output — are graph-native, which keeps the
code simpler and the mental model closer to the actual domain, even before raw performance
becomes the deciding factor.

## Known limitations / next steps

- No auth — anyone can post rides/requests as any name
- Matching only considers single-driver routes; multi-driver chained rides (transfers) are
  not yet implemented, though the schema supports adding them
- Road network is small seed data, not real map data
- No persistence beyond CognoDB itself (no caching layer)

### Road network (seed data)

```mermaid
graph LR
    A[Riverside Terminal] ---|3.2 km| B[Oak & 5th]
    B ---|2.8 km| C[Market Square]
    C ---|4.1 km| D[Tech Park]
    A ---|2.5 km| E[Greenwood Heights]
    E ---|3.6 km| F[Downtown Plaza]
    F ---|2.1 km| C
    F ---|4.8 km| G[University Gate]
    G ---|2.4 km| H[Harbor View]
    D ---|3.0 km| H
    B ---|3.3 km| F
```

This is the exact network created by `seed.js` — the same graph every `shortestPath()` query in
`matches.js` traverses. Distances are the real `ROAD_TO.distance_km` values stored on each edge.


![alt text](image.png)
![alt text](image-1.png)

YOUTUBE LINK : https://www.youtube.com/watch?v=ooHu4YEI13w
VERCEL LINK : https://transit-carpool-app.vercel.app/
