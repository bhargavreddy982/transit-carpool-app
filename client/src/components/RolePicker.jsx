import { useState } from "react";
import { useIdentity } from "../context/IdentityContext";

export default function RolePicker() {
  const { setIdentity } = useIdentity();
  const [name, setName] = useState("");
  const [role, setRole] = useState(null);
  const [error, setError] = useState("");

  function handleContinue() {
    if (!name.trim()) {
      setError("Tell us your name first.");
      return;
    }
    if (!role) {
      setError("Pick whether you're driving or riding.");
      return;
    }
    setIdentity(name.trim(), role);
  }

  return (
    <div style={{
      minHeight: "100vh", width: "100%", display: "flex",
      alignItems: "center", justifyContent: "center", background: "var(--bg)", padding: 24
    }}>
      <div className="card" style={{ maxWidth: 420, width: "100%" }}>
        <div className="eyebrow">Welcome</div>
        <h2 style={{ marginBottom: 6 }}>Who's riding today?</h2>
        <p style={{ color: "var(--muted)", fontSize: "0.9rem", marginBottom: 20 }}>
          No account needed — just tell us your name and whether you're offering a ride or looking for one.
          You can switch anytime.
        </p>

        <label>Your name</label>
        <input
          placeholder="e.g. Priya Nair"
          value={name}
          onChange={(e) => { setName(e.target.value); setError(""); }}
          style={{ marginBottom: 16 }}
          autoFocus
        />

        <label>I'm here to</label>
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10, marginBottom: 20 }}>
          <button
            type="button"
            onClick={() => { setRole("driver"); setError(""); }}
            className="btn"
            style={{
              flexDirection: "column", alignItems: "flex-start", padding: 16, textAlign: "left",
              border: role === "driver" ? "2px solid var(--teal)" : "1px solid var(--line-strong)",
              background: role === "driver" ? "rgba(43,179,172,0.12)" : "var(--bg-raised)",
            }}
          >
            <span style={{ fontSize: "0.95rem", fontWeight: 600 }}>Drive</span>
            <span style={{ fontSize: "0.8rem", color: "var(--muted)", fontWeight: 400, marginTop: 2 }}>
              Offer seats on a route
            </span>
          </button>
          <button
            type="button"
            onClick={() => { setRole("rider"); setError(""); }}
            className="btn"
            style={{
              flexDirection: "column", alignItems: "flex-start", padding: 16, textAlign: "left",
              border: role === "rider" ? "2px solid var(--coral)" : "1px solid var(--line-strong)",
              background: role === "rider" ? "rgba(255,107,91,0.1)" : "var(--bg-raised)",
            }}
          >
            <span style={{ fontSize: "0.95rem", fontWeight: 600 }}>Ride</span>
            <span style={{ fontSize: "0.8rem", color: "var(--muted)", fontWeight: 400, marginTop: 2 }}>
              Find a driver headed your way
            </span>
          </button>
        </div>

        {error && <div className="error-banner">{error}</div>}

        <button className="btn btn-primary" style={{ width: "100%", justifyContent: "center" }} onClick={handleContinue}>
          Continue
        </button>
      </div>
    </div>
  );
}
