import express from "express";
import cors from "cors";
import dotenv from "dotenv";
import { verifyConnection } from "./db/driver.js";
import locationsRouter from "./routes/locations.js";
import ridesRouter from "./routes/rides.js";
import requestsRouter from "./routes/requests.js";
import matchesRouter from "./routes/matches.js";

dotenv.config();

const app = express();
app.use(cors());
app.use(express.json());

app.get("/api/health", (req, res) => res.json({ ok: true }));

app.use("/api/locations", locationsRouter);
app.use("/api/rides", ridesRouter);
app.use("/api/requests", requestsRouter);
app.use("/api/matches", matchesRouter);

const PORT = process.env.PORT || 4000;

async function start() {
  try {
    await verifyConnection();
  } catch (err) {
    console.warn(
      "[startup] Could not connect to CognoDB. Check your .env file. Server will still start, but API calls will fail until the DB is reachable."
    );
  }
  app.listen(PORT, () => {
    console.log(`[server] Listening on http://localhost:${PORT}`);
  });
}

start();
