import neo4j from "neo4j-driver";
import dotenv from "dotenv";

dotenv.config();

const { COGNODB_URI, COGNODB_USER, COGNODB_PASSWORD } = process.env;

if (!COGNODB_URI || !COGNODB_USER || !COGNODB_PASSWORD) {
  console.warn(
    "[db] Missing CognoDB connection env vars. Copy .env.example to .env and fill in your instance details from console.cognodb.com."
  );
}

// CognoDB speaks openCypher over Bolt (5.0-5.4), so the standard Neo4j
// JavaScript driver works against it unmodified - no custom SDK needed.
export const driver = neo4j.driver(
  COGNODB_URI,
  neo4j.auth.basic(COGNODB_USER, COGNODB_PASSWORD)
);

export async function verifyConnection() {
  await driver.verifyConnectivity();
  console.log("[db] Connected to CognoDB");
}

export function getSession() {
  const session = driver.session();
  const originalRun = session.run.bind(session);
  // Log every Cypher query and its parameters to the terminal as it runs -
  // useful for seeing exactly what the app is doing against CognoDB in real time.
  session.run = (cypher, params = {}) => {
    console.log("\n[cypher] " + cypher.trim().replace(/\s+/g, " "));
    if (params && Object.keys(params).length) {
      console.log("[params] ", params);
    }
    return originalRun(cypher, params);
  };
  return session;
}

export async function closeDriver() {
  await driver.close();
}
