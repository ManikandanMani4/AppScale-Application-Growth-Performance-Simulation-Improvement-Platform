import { useState } from "react";
import { Play, ShieldAlert } from "lucide-react";
import { runFailureSimulation } from "./services/api";
import "./PlatformModules.css";

const SCENARIOS = [
  { id: "single_node_crash", label: "Single Server Crash" },
  { id: "database_outage", label: "Primary Database Outage" },
  { id: "traffic_spike_3x", label: "Unexpected 3x Traffic Surge" },
  { id: "cache_failure", label: "Cache Layer Failure" },
  { id: "zone_outage", label: "Availability Zone Outage" },
];

export default function FailureSimulation() {
  const [form, setForm] = useState({
    scenario: "single_node_crash",
    total_nodes: 3,
    normal_rps: 250,
    rps_per_node: 150,
    has_redundancy: true,
    has_failover: true,
    has_backups: true,
  });
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleRun = async (event) => {
    event.preventDefault();
    setLoading(true);
    setError("");
    try {
      const res = await runFailureSimulation({
        ...form,
        total_nodes: Number(form.total_nodes),
        normal_rps: Number(form.normal_rps),
        rps_per_node: Number(form.rps_per_node),
        save: true,
      });
      setResult(res.result);
    } catch (err) {
      setError(err.message || "Failure simulation failed.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="pm-page">
      <div className="pm-header">
        <div>
          <span className="pm-eyebrow">RESILIENCE ENGINEERING</span>
          <h1>Failure Simulation</h1>
          <p>
            Evaluate availability, recovery time, and resilience under controlled
            analytical outage scenarios. No external systems are ever probed or disrupted.
          </p>
        </div>
      </div>

      {error && <div className="pm-alert critical">{error}</div>}

      <form className="pm-card" onSubmit={handleRun}>
        <h2><ShieldAlert size={18} /> Configure Scenario</h2>
        <div className="pm-form-grid">
          <div className="pm-field">
            <label>Failure Scenario</label>
            <select
              value={form.scenario}
              onChange={(e) => setForm({ ...form, scenario: e.target.value })}
            >
              {SCENARIOS.map((s) => (
                <option key={s.id} value={s.id}>{s.label}</option>
              ))}
            </select>
          </div>
          <div className="pm-field">
            <label>Total Nodes</label>
            <input
              type="number"
              min="1"
              value={form.total_nodes}
              onChange={(e) => setForm({ ...form, total_nodes: e.target.value })}
            />
          </div>
          <div className="pm-field">
            <label>Normal Traffic (RPS)</label>
            <input
              type="number"
              min="1"
              value={form.normal_rps}
              onChange={(e) => setForm({ ...form, normal_rps: e.target.value })}
            />
          </div>
          <div className="pm-field">
            <label>Capacity / Node (RPS)</label>
            <input
              type="number"
              min="1"
              value={form.rps_per_node}
              onChange={(e) => setForm({ ...form, rps_per_node: e.target.value })}
            />
          </div>
        </div>

        <div className="pm-checkbox-row" style={{ marginTop: 12 }}>
          <label>
            <input
              type="checkbox"
              checked={form.has_redundancy}
              onChange={(e) => setForm({ ...form, has_redundancy: e.target.checked })}
            />
            Multi-node / Multi-AZ Redundancy
          </label>
          <label>
            <input
              type="checkbox"
              checked={form.has_failover}
              onChange={(e) => setForm({ ...form, has_failover: e.target.checked })}
            />
            Automated Failover
          </label>
          <label>
            <input
              type="checkbox"
              checked={form.has_backups}
              onChange={(e) => setForm({ ...form, has_backups: e.target.checked })}
            />
            Automated Backups
          </label>
        </div>

        <div className="pm-actions-row">
          <button type="submit" className="pm-btn" disabled={loading}>
            <Play size={16} />
            {loading ? "Evaluating..." : "Run Resilience Simulation"}
          </button>
        </div>
      </form>

      {result && (
        <>
          <div className="pm-grid-4">
            <div className="pm-stat"><span>Resilience Score</span><strong>{result.resilience_score}/100</strong></div>
            <div className="pm-stat"><span>Est. Availability</span><strong>{result.estimated_availability_percent}%</strong></div>
            <div className="pm-stat"><span>Est. Recovery</span><strong>{result.estimated_recovery_seconds}s</strong></div>
            <div className="pm-stat"><span>Status</span><strong>{result.status}</strong></div>
          </div>

          <div className="pm-card">
            <h2>{result.scenario_label}</h2>
            <p style={{ color: "#475569", marginTop: 0 }}>{result.description}</p>
            <p>
              Surviving nodes: <strong>{result.surviving_nodes}/{result.total_nodes}</strong> ·
              Surviving capacity: <strong>{result.surviving_capacity_rps} RPS</strong> vs
              effective load <strong>{result.effective_rps} RPS</strong>.
            </p>
            <ul className="pm-list">
              {result.recommendations.map((rec, i) => (
                <li key={i}>{rec}</li>
              ))}
            </ul>
            <div className="pm-alert" style={{ marginTop: 14 }}>
              {result.disclaimer}
            </div>
          </div>
        </>
      )}
    </div>
  );
}
