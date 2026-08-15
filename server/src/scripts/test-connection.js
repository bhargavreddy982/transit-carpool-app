/**
 * Quick standalone connectivity check.
 * Run with: node src/scripts/test-connection.js
 * Confirms the driver can reach CognoDB and run a basic Cypher query
 * before you run the full seed script.
 */
import neo4j from "neo4j-driver";
import dotenv from "dotenv";
dotenv.config();

const { COGNODB_URI, COGNODB_USER, COGNODB_PASSWORD } = process.env;

console.log("[test] URI:", COGNODB_URI);
console.log("[test] User:", COGNODB_USER);

const driver = neo4j.driver(COGNODB_URI, neo4j.auth.basic(COGNODB_USER, COGNODB_PASSWORD));

try {
  await driver.verifyConnectivity();
  console.log("[test] Connectivity OK ✅");

  const session = driver.session();
  const result = await session.run("RETURN 'hello from CognoDB' AS message, 1 + 1 AS answer");
  console.log("[test] Query result:", result.records[0].toObject());
  await session.close();
} catch (err) {
  console.error("[test] Connection FAILED ❌");
  console.error(err);
} finally {
  await driver.close();
}
