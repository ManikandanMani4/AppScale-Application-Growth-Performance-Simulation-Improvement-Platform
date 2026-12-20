import { useState } from "react";
import { Play, TrendingUp } from "lucide-react";
import {
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { runAutoscalingSimulation } from "./services/api";
import "./PlatformModules.css";

export default function AutoScalingSimulation() {
  const [form, setForm] = useState({
    min_instances: 2,
    max_instances: 10,
    base_rps: 180,
    rps_per_instance: 100,
    target_cpu_percent: 65,
    scale_out_threshold: 75,
    scale_in_threshold: 30,
    hourly_cost_per_instance: 0.08,
  });
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleRun = async (event) => {
    event.preventDefault();
    setLoading(true);
    setError("");
    try {
      const payload = Object.fromEntries(
        Object.entries(form).map(([k, v]) => [k, Number(v)])
      );
      const res = await runAutoscalingSimulation({ ...payload, save: true });
      setResult(res.result);
    } catch (err) {
      setError(err.message || "Simulation failed.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="pm-page">
      <div className="pm-header">
        <div>
          <span className="pm-eyebrow">ELASTICITY SIMULATION</span>
          <h1>Auto-Scaling Simulation</h1>
          <p>
            Simulate horizontal scaling decisions across a 24-hour diurnal traffic
            cycle using CPU thresholds and instance limits.
          </p>
        </div>
      </div>

      {error && <div className="pm-alert critical">{error}</div>}

      <form className="pm-card" onSubmit={handleRun}>
        <h2><TrendingUp size={18} /> Scaling Policy</h2>
        <div className="pm-form-grid">
          {[
            ["min_instances", "Min Instances", 1],
            ["max_instances", "Max Instances", 1],
            ["base_rps", "Base RPS", 1],
            ["rps_per_instance", "RPS / Instance", 1],
            ["target_cpu_percent", "Target CPU %", 1],
            ["scale_out_threshold", "Scale-Out CPU %", 1],
            ["scale_in_threshold", "Scale-In CPU %", 1],
            ["hourly_cost_per_instance", "Hourly Cost ($)", 0.01],
          ].map(([key, label, step]) => (
            <div className="pm-field" key={key}>
              <label>{label}</label>
              <input
                type="number"
                step={step}
                value={form[key]}
                onChange={(e) => setForm({ ...form, [key]: e.target.value })}
              />
            </div>
          ))}
        </div>
        <div className="pm-actions-row">
          <button type="submit" className="pm-btn" disabled={loading}>
            <Play size={16} />
            {loading ? "Simulating..." : "Run 24h Simulation"}
          </button>
        </div>
      </form>

      {result && (
        <>
          <div className="pm-grid-4">
            <div className="pm-stat"><span>Peak Instances</span><strong>{result.summary.peak_instances_used}</strong></div>
            <div className="pm-stat"><span>Scale-Out / In Events</span><strong>{result.summary.scale_out_events} / {result.summary.scale_in_events}</strong></div>
            <div className="pm-stat"><span>Est. Monthly Cost</span><strong>${result.summary.estimated_monthly_cost}</strong></div>
            <div className="pm-stat"><span>Savings vs Static Max</span><strong>{result.summary.savings_vs_static_max_percent}%</strong></div>
          </div>

          <div className="pm-card">
            <h2>24-Hour Instance &amp; Traffic Timeline</h2>
            <div className="pm-chart">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={result.timeline}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                  <XAxis dataKey="hour" />
                  <YAxis yAxisId="left" />
                  <YAxis yAxisId="right" orientation="right" />
                  <Tooltip />
                  <Legend />
                  <Line yAxisId="left" type="monotone" dataKey="rps" name="RPS" stroke="#2563eb" dot={false} strokeWidth={2} />
                  <Line yAxisId="right" type="stepAfter" dataKey="instances" name="Instances" stroke="#16a34a" strokeWidth={2} />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
