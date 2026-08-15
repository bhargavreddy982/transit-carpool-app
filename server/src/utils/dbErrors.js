// Shared across all route files so "the database is unreachable" is detected and
// reported the same way everywhere, not just in the matches route.
export function isDbUnreachable(err) {
  return err.message?.includes("not configured") || err.code === "ServiceUnavailable";
}

// Sends a 503 with a clear message for DB-unreachable errors, otherwise falls back
// to a 500 with the given generic message. Always logs the underlying error.
export function handleDbError(res, err, fallbackMessage) {
  console.error(err);
  if (isDbUnreachable(err)) {
    return res.status(503).json({ error: "Database is unreachable. Please try again shortly." });
  }
  return res.status(500).json({ error: fallbackMessage });
}
