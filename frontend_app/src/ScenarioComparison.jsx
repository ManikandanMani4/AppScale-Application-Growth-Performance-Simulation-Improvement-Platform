import { useState } from "react";
import { BarChart3, Play, Plus, Trash2 } from "lucide-react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { runScenarioComparison } from "./services/api";
import "./PlatformModules.css";

const DEFAULT_SCENARIOS = [
  { name: "Startup", users: 1000, requests_per_user_day: 12, peak_multiplier: 2, server_type: "small" },
  { name: "Growth", users: 10000, requests_per_user_day: 18, peak_multiplier: 3, server_type: "medium" },
  { name: "Enterprise", users: 50000, requests_per_user_day: 25, peak_multiplier: 4, server_type: "large" },
];

export default function ScenarioComparison() {
  const [scenarios, setScenarios] = useState(DEFAULT_SCENARIOS);
  const [outcomes, setOutcomes] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const updateRow = (idx, field, value) => {
    setScenarios((prev) =>
      prev.map((row, i) =>
        i === idx
          ? {
              ...row,
              [field]:
                field === "name" || field === "server_type"
                  ? value
                  : Number(value) || 0,
            }
          : row
      )
    );
  };

  const addScenario = () => {
    if (scenarios.length >= 5) return;
    setScenarios((prev) => [
      ...prev,
      { name: `Scenario ${prev.length + 1}`, users: 25000, requests_per_user_day: 20, peak_multiplier: 3, server_type: "medium" },
    ]);
  };

  const removeScenario = (idx) => {
    if (scenarios.length <= 2) return;
    setScenarios((prev) => prev.filter((_, i) => i !== idx));
  };

  const handleRun = async () => {
    setLoading(true);
    setError("");
    try {
      const res = await runScenarioComparison({
        label: "Workspace Scenario Comparison",
        scenarios,
        save: true,
      });
      setOutcomes(res.result?.scenarios || []);
    } catch (err) {
      setError(err.message || "Unable to compare scenarios.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="pm-page">
      <div className="pm-header">
        <div>
          <span className="pm-eyebrow">SIMULATION &amp; STRATEGY</span>
          <h1>Scenario Comparison</h1>
          <p>
            Compare multiple user-growth and infrastructure configurations side by side
            to evaluate capacity, utilization, and estimated monthly costs.
          </p>
        </div>
        <button type="button" className="pm-btn" onClick={handleRun} disabled={loading}>
          <Play size={16} />
          {loading ? "Comparing..." : "Compare Scenarios"}
        </button>
      </div>

      {error && <div className="pm-alert critical">{error}</div>}

      <div className="pm-card">
        <h2>Configure Scenarios (2–5)</h2>
        <div className="pm-table-wrap">
          <table className="pm-table">
            <thead>
              <tr>
                <th>Scenario</th>
                <th>Users</th>
                <th>Req / User / Day</th>
                <th>Peak Multiplier</th>
                <th>Server Tier</th>
                <th />
              </tr>
            </thead>
            <tbody>
              {scenarios.map((s, idx) => (
                <tr key={idx}>
                  <td>
                    <input
                      value={s.name}
                      onChange={(e) => updateRow(idx, "name", e.target.value)}
                    />
                  </td>
                  <td>
                    <input
                      type="number"
                      min="1"
                      value={s.users}
                      onChange={(e) => updateRow(idx, "users", e.target.value)}
                    />
                  </td>
                  <td>
                    <input
                      type="number"
                      min="1"
                      value={s.requests_per_user_day}
                      onChange={(e) => updateRow(idx, "requests_per_user_day", e.target.value)}
                    />
                  </td>
                  <td>
                    <input
                      type="number"
                      min="1"
                      step="0.5"
                      value={s.peak_multiplier}
                      onChange={(e) => updateRow(idx, "peak_multiplier", e.target.value)}
                    />
                  </td>
                  <td>
                    <select
                      value={s.server_type}
                      onChange={(e) => updateRow(idx, "server_type", e.target.value)}
                    >
                      <option value="small">Small</option>
                      <option value="medium">Medium</option>
                      <option value="large">Large</option>
                    </select>
                  </td>
                  <td>
                    <button
                      type="button"
                      className="pm-btn-outline"
                      onClick={() => removeScenario(idx)}
                      disabled={scenarios.length <= 2}
                    >
                      <Trash2 size={14} />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="pm-actions-row">
          <button
            type="button"
            className="pm-btn-outline"
            onClick={addScenario}
            disabled={scenarios.length >= 5}
          >
            <Plus size={15} /> Add Scenario
          </button>
        </div>
      </div>

      {outcomes.length > 0 && (
        <>
          <div className="pm-card">
            <h2><BarChart3 size={18} /> Monthly Cost Comparison (USD)</h2>
            <div className="pm-chart">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={outcomes}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                  <XAxis dataKey="name" />
                  <YAxis />
                  <Tooltip />
                  <Legend />
                  <Bar dataKey="monthly_cost" name="Monthly Cost ($)" fill="#2563eb" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="pm-card">
            <h2>Detailed Scenario Breakdown</h2>
            <div className="pm-table-wrap">
              <table className="pm-table">
                <thead>
                  <tr>
                    <th>Scenario</th>
                    <th>Users</th>
                    <th>Peak RPS</th>
                    <th>Servers</th>
                    <th>CPU Cores</th>
                    <th>RAM (GB)</th>
                    <th>Monthly Cost</th>
                    <th>Yearly Cost</th>
                  </tr>
                </thead>
                <tbody>
                  {outcomes.map((row) => (
                    <tr key={row.name}>
                      <td><strong>{row.name}</strong></td>
                      <td>{row.users.toLocaleString()}</td>
                      <td>{row.peak_rps}</td>
                      <td>{row.required_servers} ({row.server_type})</td>
                      <td>{row.estimated_cpu_cores}</td>
                      <td>{row.estimated_ram_gb}</td>
                      <td>${row.monthly_cost.toLocaleString()}</td>
                      <td>${row.yearly_cost.toLocaleString()}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
