import { useEffect, useState } from "react";
import { api } from "../api";
import { useIdentity } from "../context/IdentityContext";
import { generateTimeOptions } from "../utils/time";

const TIME_OPTIONS = generateTimeOptions();

export default function PostRide() {
  const { identity } = useIdentity();
  const [locations, setLocations] = useState([]);
  const [form, setForm] = useState({ driverName: identity?.name || "", from: "", to: "", time: "08:30", seats: 2 });
  const [status, setStatus] = useState("idle"); // idle | submitting | success | error
  const [errorMsg, setErrorMsg] = useState("");

  useEffect(() => {
    api.getLocations().then((locs) => {
      setLocations(locs);
      if (locs.length >= 2) setForm((f) => ({ ...f, from: locs[0].id, to: locs[1].id }));
    });
  }, []);

  async function handleSubmit(e) {
    e.preventDefault();
    setStatus("submitting");
    try {
      await api.postRide(form);
      setStatus("success");
      setForm((f) => ({ ...f, time: "08:30" }));
    } catch (err) {
      setErrorMsg(err.message);
      setStatus("error");
    }
  }

  return (
    <div>
      <div className="page-head">
        <div className="eyebrow">Driver</div>
        <h2>Post a ride</h2>
        <p>Share your route and free seats. Riders whose trips overlap with yours will be matched automatically.</p>
      </div>
      <div className="card">
        {identity?.role === "rider" && (
          <div style={{
            background: "rgba(242,169,60,0.14)", color: "var(--amber)", borderRadius: 8,
            padding: "10px 14px", fontSize: "0.85rem", marginBottom: 16
          }}>
            You signed in as a rider — you can still post a ride here if you're driving too.
          </div>
        )}
        <form onSubmit={handleSubmit}>
          <div className="form-row">
            <div>
              <label>Your name</label>
              <input required placeholder="e.g. Priya Nair" value={form.driverName}
                onChange={(e) => setForm({ ...form, driverName: e.target.value })} />
            </div>
            <div>
              <label>Departure time</label>
              <select required value={form.time}
                onChange={(e) => setForm({ ...form, time: e.target.value })}>
                {TIME_OPTIONS.map((t) => <option key={t.value} value={t.value}>{t.label}</option>)}
              </select>
            </div>
          </div>
          <div className="form-row">
            <div>
              <label>Starting from</label>
              <select value={form.from} onChange={(e) => setForm({ ...form, from: e.target.value })}>
                {locations.map((l) => <option key={l.id} value={l.id}>{l.name}</option>)}
              </select>
            </div>
            <div>
              <label>Heading to</label>
              <select value={form.to} onChange={(e) => setForm({ ...form, to: e.target.value })}>
                {locations.map((l) => <option key={l.id} value={l.id}>{l.name}</option>)}
              </select>
            </div>
          </div>
          <div className="form-row">
            <div>
              <label>Available seats</label>
              <input type="number" min="1" max="6" value={form.seats}
                onChange={(e) => setForm({ ...form, seats: e.target.value })} />
            </div>
            <div />
          </div>
          <button className="btn btn-primary" type="submit" disabled={status === "submitting"}>
            {status === "submitting" ? "Posting…" : "Post ride"}
          </button>
        </form>
        {status === "success" && (
          <div className="success-banner">Ride posted. Riders on your route can now be matched to you.</div>
        )}
        {status === "error" && <div className="error-banner">Couldn't post ride: {errorMsg}</div>}
      </div>
    </div>
  );
}
