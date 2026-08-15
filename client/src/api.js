const BASE_URL = import.meta.env.VITE_API_URL || "http://localhost:4000/api";

async function request(path, options = {}) {
  const res = await fetch(`${BASE_URL}${path}`, {
    headers: { "Content-Type": "application/json" },
    ...options,
  });
  if (!res.ok) {
    const body = await res.json().catch(() => ({}));
    throw new Error(body.error || `Request failed: ${res.status}`);
  }
  return res.json();
}

export const api = {
  getLocations: () => request("/locations"),
  getNetwork: () => request("/locations/network"),
  getRides: () => request("/rides"),
  postRide: (data) => request("/rides", { method: "POST", body: JSON.stringify(data) }),
  getRequests: () => request("/requests"),
  postRequest: (data) => request("/requests", { method: "POST", body: JSON.stringify(data) }),
  getMatches: (requestId) => request(`/matches/${requestId}`),
  matchRequest: (requestId, rideId) =>
    request(`/requests/${requestId}/status`, { method: "PATCH", body: JSON.stringify({ status: "matched", rideId }) }),
  acceptRequest: (requestId) =>
    request(`/requests/${requestId}/status`, { method: "PATCH", body: JSON.stringify({ status: "accepted" }) }),
  completeRequest: (requestId) =>
    request(`/requests/${requestId}/status`, { method: "PATCH", body: JSON.stringify({ status: "completed" }) }),
  getIncomingRequests: (driverName) => request(`/requests/incoming/${encodeURIComponent(driverName)}`),
  getMyRequests: (riderName) => request(`/requests/mine/${encodeURIComponent(riderName)}`),
};
