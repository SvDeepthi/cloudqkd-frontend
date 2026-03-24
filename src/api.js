const BASE_URL = process.env.REACT_APP_API_URL || "http://localhost:8000";

export const api = {
  // Users
  createUser:     (username) => post("/api/users/", { username }),
  listUsers:      ()         => get("/api/users/"),

  // Sessions
  createSession:  (body)     => post("/api/sessions/", body),
  listSessions:   ()         => get("/api/sessions/"),

  // QKD
  runQKD:         (session_id) => post("/api/qkd/run", { session_id }),
  getResult:      (session_id) => get(`/api/qkd/result/${session_id}`),

  // Attacks
  simulateAttack: (session_id, eve_rate) =>
                    post("/api/attacks/simulate", { session_id, eve_rate }),
  getQBERChart:   (session_id) => get(`/api/attacks/qber-chart/${session_id}`),
  getAttackLogs:  ()           => get("/api/attacks/logs"),
  getStats:       ()           => get("/api/attacks/stats"),
};

async function get(path) {
  const res = await fetch(`${BASE_URL}${path}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

async function post(path, body) {
  const res = await fetch(`${BASE_URL}${path}`, {
    method:  "POST",
    headers: { "Content-Type": "application/json" },
    body:    JSON.stringify(body),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
