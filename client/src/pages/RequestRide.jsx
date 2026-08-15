import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { api } from "../api";
import { useIdentity } from "../context/IdentityContext";
import { generateTimeOptions } from "../utils/time";

const TIME_OPTIONS = generateTimeOptions();

export default function RequestRide() {
  const { identity } = useIdentity();
  const navigate = useNavigate();
  const [locations, setLocations] = useState([]);
  const [form, setForm] = useState({ riderName: identity?.name || "", pickup: "", dropoff: "", time: "08:40" });
  const [status, setStatus] = useState("idle");
  const [errorMsg, setErrorMsg] = useState("");
  useEffect(() => {
    api.getLocations().then((locs) => {
      setLocations(locs);
      if (locs.length >= 2) setForm((f) => ({ ...f, pickup: locs[0].id, dropoff: locs[locs.length - 1].id }));
    });
  }, []);

  async function handleSubmit(e) {
    e.preventDefault();
    if (form.pickup === form.dropoff) {
      setErrorMsg("Pickup and drop-off can't be the same stop. Pick two different locations.");
      setStatus("error");
      return;
    }
    setStatus("submitting");
    try {
      const created = await api.postRequest(form);
      navigate("/matches", { state: { requestId: created.id } });
    } catch (err) {
      setErrorMsg(err.message);
      setStatus("error");
    }
  }

  return (
    <div>
      <div className="page-head">
        <div className="eyebrow">Rider</div>
        <h2>Request a ride</h2>
        <p>Tell us where you're headed. We'll find drivers whose route can cover you with the smallest detour.</p>
      </div>
      <div className="card">
        {identity?.role === "driver" && (
          <div style={{
            background: "rgba(242,169,60,0.14)", color: "var(--amber)", borderRadius: 8,
            padding: "10px 14px", fontSize: "0.85rem", marginBottom: 16
          }}>
            You signed in as a driver — you can still request a ride here if you need one too.
          </div>
        )}
        <form onSubmit={handleSubmit}>
          <div className="form-row">
            <div>
              <label>Pickup point</label>
              <select value={form.pickup} onChange={(e) => setForm({ ...form, pickup: e.target.value })}>
                {locations.map((l) => <option key={l.id} value={l.id}>{l.name}</option>)}
              </select>
            </div>
            <div>
              <label>Drop-off point</label>
              <select value={form.dropoff} onChange={(e) => setForm({ ...form, dropoff: e.target.value })}>
                {locations.map((l) => <option key={l.id} value={l.id}>{l.name}</option>)}
              </select>
            </div>
          </div>
          <div className="form-row">
            <div>
              <label>Preferred time</label>
              <select value={form.time} onChange={(e) => setForm({ ...form, time: e.target.value })}>
                {TIME_OPTIONS.map((t) => <option key={t.value} value={t.value}>{t.label}</option>)}
              </select>
            </div>
            <div />
          </div>
          <button className="btn btn-primary" type="submit" disabled={status === "submitting"}>
            {status === "submitting" ? "Searching…" : "Find matching drivers"}
          </button>
        </form>
        {status === "error" && <div className="error-banner">Couldn't create request: {errorMsg}</div>}
      </div>
    </div>
  );
}
