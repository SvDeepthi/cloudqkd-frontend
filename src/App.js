import React, { useState, useEffect } from "react";
import { api } from "./api";
import {
  Chart as ChartJS, CategoryScale, LinearScale,
  BarElement, LineElement, PointElement, Title, Tooltip, Legend
} from "chart.js";
import { Bar, Line } from "react-chartjs-2";

ChartJS.register(CategoryScale, LinearScale, BarElement,
  LineElement, PointElement, Title, Tooltip, Legend);

// ─── colour palette ───────────────────────────────────────────────
const C = {
  bg:       "#0a0e1a",
  card:     "#111827",
  border:   "#1f2d45",
  accent:   "#00d4ff",
  green:    "#00ff88",
  red:      "#ff4d6d",
  yellow:   "#ffd166",
  purple:   "#b67cff",
  textMid:  "#8899aa",
};

const styles = {
  app: {
    minHeight: "100vh", background: C.bg, color: "#e2e8f0",
    fontFamily: "'Segoe UI', monospace", padding: "24px",
  },
  header: {
    textAlign: "center", marginBottom: 32,
  },
  title: {
    fontSize: 32, fontWeight: 800, color: C.accent,
    letterSpacing: 2, margin: 0,
  },
  subtitle: { color: C.textMid, margin: "6px 0 0" },
  grid: { display: "grid", gridTemplateColumns: "1fr 1fr", gap: 20, maxWidth: 1100, margin: "0 auto" },
  card: {
    background: C.card, border: `1px solid ${C.border}`,
    borderRadius: 12, padding: 24,
  },
  cardTitle: { fontSize: 14, fontWeight: 700, color: C.accent, letterSpacing: 1, marginBottom: 16, textTransform: "uppercase" },
  input: {
    width: "100%", background: "#0d1526", border: `1px solid ${C.border}`,
    borderRadius: 8, padding: "10px 14px", color: "#e2e8f0",
    fontSize: 14, boxSizing: "border-box", marginBottom: 10,
  },
  btn: (color = C.accent) => ({
    background: "transparent", border: `1px solid ${color}`,
    borderRadius: 8, padding: "10px 20px", color,
    cursor: "pointer", fontSize: 13, fontWeight: 700,
    letterSpacing: 1, width: "100%", marginTop: 4,
    transition: "background 0.2s",
  }),
  badge: (ok) => ({
    display: "inline-block", padding: "3px 12px", borderRadius: 20,
    fontSize: 12, fontWeight: 700,
    background: ok ? "#003d22" : "#3d0010",
    color:      ok ? C.green   : C.red,
    border: `1px solid ${ok ? C.green : C.red}`,
  }),
  stat: { textAlign: "center", padding: "8px 0" },
  statVal: { fontSize: 28, fontWeight: 800 },
  statLabel: { fontSize: 11, color: C.textMid, textTransform: "uppercase", letterSpacing: 1 },
  row: { display: "flex", gap: 10, marginBottom: 10 },
  label: { fontSize: 12, color: C.textMid, marginBottom: 4 },
  full: { gridColumn: "span 2" },
  qubitGrid: {
    display: "flex", flexWrap: "wrap", gap: 3, marginTop: 12,
  },
  qubitDot: (state) => ({
    width: 14, height: 14, borderRadius: 3, fontSize: 8,
    display: "flex", alignItems: "center", justifyContent: "center",
    background: state === "match"   ? C.green  :
                state === "error"   ? C.red    :
                state === "eve"     ? C.yellow :
                state === "discard" ? "#1f2d45" : "#222",
    color: "#000", fontWeight: 700,
  }),
};

// ─── helpers ─────────────────────────────────────────────────────
const Stat = ({ val, label, color = "#e2e8f0" }) => (
  <div style={styles.stat}>
    <div style={{ ...styles.statVal, color }}>{val}</div>
    <div style={styles.statLabel}>{label}</div>
  </div>
);

// ─── App ─────────────────────────────────────────────────────────
export default function App() {
  const [users,      setUsers]      = useState([]);
  const [sessions,   setSessions]   = useState([]);
  const [result,     setResult]     = useState(null);
  const [chartData,  setChartData]  = useState(null);
  const [attackSim,  setAttackSim]  = useState(null);
  const [loading,    setLoading]    = useState("");
  const [error,      setError]      = useState("");

  // form state
  const [username,   setUsername]   = useState("");
  const [aliceId,    setAliceId]    = useState("");
  const [bobId,      setBobId]      = useState("");
  const [nQubits,    setNQubits]    = useState(200);
  const [eveEnabled, setEveEnabled] = useState(false);
  const [eveRate,    setEveRate]    = useState(1.0);
  const [sessionId,  setSessionId]  = useState("");
  const [simEveRate, setSimEveRate] = useState(1.0);

  const wrap = async (label, fn) => {
    setLoading(label); setError("");
    try { await fn(); } catch (e) { setError(e.message); }
    setLoading("");
  };

  const refreshUsers    = () => wrap("users",    async () => setUsers(await api.listUsers()));
  const refreshSessions = () => wrap("sessions", async () => setSessions(await api.listSessions()));

  useEffect(() => { refreshUsers(); refreshSessions(); }, []);

  const handleCreateUser = () => wrap("createUser", async () => {
    await api.createUser(username);
    setUsername("");
    await refreshUsers();
  });

  const handleCreateSession = () => wrap("createSession", async () => {
    const s = await api.createSession({
      alice_id: aliceId, bob_id: bobId,
      n_qubits: Number(nQubits),
      eve_enabled: eveEnabled, eve_rate: Number(eveRate),
    });
    setSessionId(s.session_id);
    await refreshSessions();
  });

  const handleRunQKD = () => wrap("runQKD", async () => {
    const r = await api.runQKD(sessionId);
    setResult(r);
    const c = await api.getQBERChart(sessionId);
    setChartData(c);
    await refreshSessions();
  });

  const handleSimAttack = () => wrap("simAttack", async () => {
    const r = await api.simulateAttack(sessionId, Number(simEveRate));
    setAttackSim(r);
  });

  const secure = result && !result.attack_detected;

  // Chart.js data
  const barData = chartData ? {
    labels: chartData.labels.slice(0, 60),
    datasets: [
      { label: "Alice bits", data: chartData.alice_bits.slice(0,60), backgroundColor: C.accent + "88", borderRadius: 2 },
      { label: "Bob bits",   data: chartData.bob_bits.slice(0,60),   backgroundColor: C.purple + "88", borderRadius: 2 },
      { label: "Errors",     data: chartData.errors.slice(0,60),     backgroundColor: C.red,            borderRadius: 2 },
    ]
  } : null;

  const lineData = attackSim ? {
    labels: attackSim.qubit_timeline.slice(0,80).map(q => q.index),
    datasets: [
      { label: "Alice bit",  data: attackSim.qubit_timeline.slice(0,80).map(q => q.alice_bit),
        borderColor: C.accent, pointRadius: 0, tension: 0.3 },
      { label: "Bob bit",    data: attackSim.qubit_timeline.slice(0,80).map(q => q.bob_bit),
        borderColor: C.purple, pointRadius: 0, tension: 0.3 },
      { label: "Eve active", data: attackSim.qubit_timeline.slice(0,80).map(q => q.eve_intercepted ? 1.1 : null),
        borderColor: C.yellow, pointRadius: 3, showLine: false },
    ]
  } : null;

  const chartOpts = (title) => ({
    responsive: true, plugins: { legend: { labels: { color: "#aaa", font: { size: 11 } } },
      title: { display: false } },
    scales: { x: { ticks: { color: "#555" }, grid: { color: "#1a2535" } },
              y: { ticks: { color: "#555" }, grid: { color: "#1a2535" } } },
  });

  return (
    <div style={styles.app}>
      <div style={styles.header}>
        <h1 style={styles.title}>⚛ CloudQKD</h1>
        <p style={styles.subtitle}>Quantum Key Distribution · Attack Visualization · Team Spark</p>
      </div>

      {error && (
        <div style={{ background: "#3d0010", border: `1px solid ${C.red}`, borderRadius: 8,
          padding: "10px 16px", marginBottom: 16, color: C.red, maxWidth: 1100, margin: "0 auto 16px" }}>
          ⚠ {error}
        </div>
      )}

      <div style={styles.grid}>

        {/* ── Register User ── */}
        <div style={styles.card}>
          <div style={styles.cardTitle}>👤 Register User</div>
          <div style={styles.label}>Username</div>
          <input style={styles.input} value={username}
            onChange={e => setUsername(e.target.value)}
            placeholder="alice / bob / eve" />
          <button style={styles.btn()} onClick={handleCreateUser}
            disabled={!username || loading === "createUser"}>
            {loading === "createUser" ? "Creating…" : "+ Create User"}
          </button>
          <div style={{ marginTop: 16 }}>
            {users.map(u => (
              <div key={u.user_id} style={{ display:"flex", justifyContent:"space-between",
                padding:"6px 0", borderBottom:`1px solid ${C.border}`, fontSize:13 }}>
                <span style={{ color: C.accent }}>{u.username}</span>
                <span style={{ color: C.textMid, fontSize: 11 }}>{u.user_id.slice(0,8)}…</span>
              </div>
            ))}
          </div>
        </div>

        {/* ── Create Session ── */}
        <div style={styles.card}>
          <div style={styles.cardTitle}>🔗 Create Session</div>
          <div style={styles.label}>Alice User ID</div>
          <select style={styles.input} value={aliceId} onChange={e => setAliceId(e.target.value)}>
            <option value="">— select Alice —</option>
            {users.map(u => <option key={u.user_id} value={u.user_id}>{u.username}</option>)}
          </select>
          <div style={styles.label}>Bob User ID</div>
          <select style={styles.input} value={bobId} onChange={e => setBobId(e.target.value)}>
            <option value="">— select Bob —</option>
            {users.map(u => <option key={u.user_id} value={u.user_id}>{u.username}</option>)}
          </select>
          <div style={styles.row}>
            <div style={{ flex: 1 }}>
              <div style={styles.label}>Qubits</div>
              <input style={styles.input} type="number" value={nQubits}
                onChange={e => setNQubits(e.target.value)} min={10} max={1000} />
            </div>
            <div style={{ flex: 1 }}>
              <div style={styles.label}>Eve Rate</div>
              <input style={styles.input} type="number" value={eveRate} step={0.1}
                onChange={e => setEveRate(e.target.value)} min={0} max={1} />
            </div>
          </div>
          <label style={{ fontSize: 13, display:"flex", gap: 8, alignItems:"center", marginBottom: 10 }}>
            <input type="checkbox" checked={eveEnabled}
              onChange={e => setEveEnabled(e.target.checked)} />
            Enable Eve (eavesdropper)
          </label>
          <button style={styles.btn(C.purple)} onClick={handleCreateSession}
            disabled={!aliceId || !bobId || loading === "createSession"}>
            {loading === "createSession" ? "Creating…" : "⚡ Create Session"}
          </button>
          {sessionId && (
            <div style={{ marginTop: 10, fontSize: 12, color: C.green }}>
              ✅ Session: {sessionId.slice(0,16)}…
            </div>
          )}
        </div>

        {/* ── Run QKD ── */}
        <div style={styles.card}>
          <div style={styles.cardTitle}>🔑 Run BB84 Key Exchange</div>
          <div style={styles.label}>Session ID</div>
          <select style={styles.input} value={sessionId} onChange={e => setSessionId(e.target.value)}>
            <option value="">— select session —</option>
            {sessions.map(s => (
              <option key={s.session_id} value={s.session_id}>
                {s.session_id.slice(0,10)}… [{s.status}] {s.eve_enabled ? "👁 Eve ON" : ""}
              </option>
            ))}
          </select>
          <button style={styles.btn(C.green)} onClick={handleRunQKD}
            disabled={!sessionId || loading === "runQKD"}>
            {loading === "runQKD" ? "Running BB84…" : "▶ Run Protocol"}
          </button>

          {result && (
            <div style={{ marginTop: 16 }}>
              <div style={{ display:"flex", justifyContent:"space-between", alignItems:"center", marginBottom:12 }}>
                <span style={styles.badge(secure)}>{result.security_status}</span>
                <span style={{ fontSize: 12, color: C.textMid }}>QBER: <b style={{ color: secure ? C.green : C.red }}>{result.qber_percent}%</b></span>
              </div>
              <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr 1fr", gap:8 }}>
                <Stat val={result.n_qubits}         label="Qubits"    />
                <Stat val={result.n_sifted}          label="Sifted"    color={C.accent} />
                <Stat val={result.n_final_key_bits}  label="Key bits"  color={C.green}  />
              </div>
              <div style={{ marginTop: 12, background:"#0d1526", borderRadius:8, padding:"10px 14px" }}>
                <div style={{ fontSize: 11, color: C.textMid, marginBottom: 4 }}>SHARED KEY (hex)</div>
                <div style={{ fontFamily:"monospace", fontSize:13, color: C.accent,
                  wordBreak:"break-all", letterSpacing:1 }}>
                  {result.final_key_hex || "—"}
                </div>
              </div>
            </div>
          )}
        </div>

        {/* ── Attack Simulation ── */}
        <div style={styles.card}>
          <div style={styles.cardTitle}>👁 Attack Simulation</div>
          <div style={styles.label}>Eve Intercept Rate (0 – 1)</div>
          <input style={styles.input} type="number" value={simEveRate} step={0.1}
            onChange={e => setSimEveRate(e.target.value)} min={0} max={1} />
          <button style={styles.btn(C.yellow)} onClick={handleSimAttack}
            disabled={!sessionId || loading === "simAttack"}>
            {loading === "simAttack" ? "Simulating…" : "⚡ Simulate Eve Attack"}
          </button>
          {attackSim && (
            <div style={{ marginTop: 14 }}>
              <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr 1fr", gap:8, marginBottom:12 }}>
                <Stat val={attackSim.n_intercepted}       label="Intercepted" color={C.yellow} />
                <Stat val={attackSim.n_errors_introduced} label="Errors"      color={C.red}    />
                <Stat val={`${attackSim.qber_percent}%`}  label="QBER"
                  color={attackSim.attack_detected ? C.red : C.green} />
              </div>
              <div style={{ ...styles.badge(! attackSim.attack_detected), display:"block", textAlign:"center", marginBottom:8 }}>
                {attackSim.attack_detected ? "⚠ ATTACK DETECTED" : "✅ NOT DETECTED"}
              </div>
              <div style={{ fontSize: 12, color: C.textMid, lineHeight:1.6 }}>
                {attackSim.explanation}
              </div>
            </div>
          )}
        </div>

        {/* ── Qubit visualisation ── */}
        {result && (
          <div style={{ ...styles.card, ...styles.full }}>
            <div style={styles.cardTitle}>⚛ Qubit Timeline (first 50)</div>
            <div style={{ fontSize: 11, color: C.textMid, marginBottom: 8, display:"flex", gap:16 }}>
              <span><span style={{...styles.qubitDot("match"), display:"inline-block", marginRight:4}} />Sifted match</span>
              <span><span style={{...styles.qubitDot("error"), display:"inline-block", marginRight:4}} />Error</span>
              <span><span style={{...styles.qubitDot("eve"),   display:"inline-block", marginRight:4}} />Eve intercepted</span>
              <span><span style={{...styles.qubitDot("discard"), display:"inline-block", marginRight:4}} />Discarded</span>
            </div>
            <div style={styles.qubitGrid}>
              {result.qubit_details.map(q => {
                const state = q.eve_intercepted ? "eve"
                            : !q.basis_match    ? "discard"
                            : q.error           ? "error"
                            : "match";
                return (
                  <div key={q.index} style={styles.qubitDot(state)}
                    title={`#${q.index} Alice:${q.alice_basis}/${q.alice_bit} Bob:${q.bob_basis}/${q.bob_bit}${q.eve_intercepted?" Eve:"+q.eve_basis+"/"+q.eve_bit:""}`}>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* ── QBER Bar Chart ── */}
        {barData && (
          <div style={{ ...styles.card, ...styles.full }}>
            <div style={styles.cardTitle}>📊 Alice vs Bob Bit Comparison (first 60 sifted qubits)</div>
            <Bar data={barData} options={chartOpts()} />
          </div>
        )}

        {/* ── Attack Line Chart ── */}
        {lineData && (
          <div style={{ ...styles.card, ...styles.full }}>
            <div style={styles.cardTitle}>📈 Attack Visualization — Alice vs Bob Bits with Eve Activity</div>
            <Line data={lineData} options={chartOpts()} />
          </div>
        )}

      </div>

      <div style={{ textAlign:"center", marginTop:32, color: C.textMid, fontSize:12 }}>
        CloudQKD · Team Spark · QSDC Hackathon &nbsp;|&nbsp; Backend: Railway &nbsp;|&nbsp; Frontend: Vercel
      </div>
    </div>
  );
}
