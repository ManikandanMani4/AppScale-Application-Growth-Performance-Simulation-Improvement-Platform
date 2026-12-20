import { useEffect, useState } from "react";
import { Activity, AlertTriangle, Plus } from "lucide-react";
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import {
  getApplications,
  getMonitoringMetrics,
  recordMonitoringMetric,
} from "./services/api";
import "./PlatformModules.css";

export default function LiveMonitoring() {
  const [applications, setApplications] = useState([]);
  const [appId, setAppId] = useState("");
  const [metrics, setMetrics] = useState([]);
  const [summary, setSummary] = useState(null);
  const [alerts, setAlerts] = useState([]);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  const [form, setForm] = useState({
    cpu_percent: 48,
    memory_percent: 61,
    response_time_ms: 210,
    requests_per_sec: 85,
    error_rate_percent: 0.5,
  });

  useEffect(() => {
    let active = true;
    getApplications()
      .then((res) => {
        if (!active) return;
        const rows = Array.isArray(res) ? res : [];
        setApplications(rows);
        if (rows.length > 0) setAppId(String(rows[0].id));
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (!appId) return;
    let active = true;
    getMonitoringMetrics(appId)
      .then((res) => {
        if (!active) return;
        setMetrics(res.metrics || []);
        setSummary(res.summary || null);
        setAlerts(res.alerts || []);
        setError("");
      })
      .catch((err) => {
        if (active) setError(err.message || "Unable to load monitoring metrics.");
      });
    return () => {
      active = false;
    };
  }, [appId]);

  const submitMetric = async (event) => {
    event.preventDefault();
    if (!appId) {
      setError("Register and select an application first.");
      return;
    }
    setSaving(true);
    setError("");
    try {
      await recordMonitoringMetric({
        application_id: Number(appId),
        ...Object.fromEntries(
          Object.entries(form).map(([k, v]) => [k, Number(v) || 0])
        ),
        source: "manual",
      });
      const updated = await getMonitoringMetrics(appId);
      setMetrics(updated.metrics || []);
      setSummary(updated.summary || null);
      setAlerts(updated.alerts || []);
    } catch (err) {
      setError(err.message || "Unable to record metric.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="pm-page">
      <div className="pm-header">
        <div>
          <span className="pm-eyebrow">OBSERVABILITY &amp; ALERTS</span>
          <h1>Live Monitoring</h1>
          <p>
            Ingest and monitor authorized telemetry snapshots (CPU, memory, latency,
            traffic, and error rates) with automated threshold alerts.
          </p>
        </div>
      </div>

      {error && <div className="pm-alert warning">{error}</div>}

      <div className="pm-card">
        <h2><Activity size={18} /> Select Application &amp; Record Metric Snapshot</h2>
        <form onSubmit={submitMetric}>
          <div className="pm-form-grid">
            <div className="pm-field">
              <label>Application</label>
              <select value={appId} onChange={(e) => setAppId(e.target.value)}>
                <option value="">Choose an application</option>
                {applications.map((app) => (
                  <option key={app.id} value={String(app.id)}>
                    {app.app_name}
                  </option>
                ))}
              </select>
            </div>
            <div className="pm-field">
              <label>CPU (%)</label>
              <input
                type="number"
                min="0"
                max="100"
                step="0.1"
                value={form.cpu_percent}
                onChange={(e) => setForm({ ...form, cpu_percent: e.target.value })}
              />
            </div>
            <div className="pm-field">
              <label>Memory (%)</label>
              <input
                type="number"
                min="0"
                max="100"
                step="0.1"
                value={form.memory_percent}
                onChange={(e) => setForm({ ...form, memory_percent: e.target.value })}
              />
            </div>
            <div className="pm-field">
              <label>Response Time (ms)</label>
              <input
                type="number"
                min="0"
                value={form.response_time_ms}
                onChange={(e) => setForm({ ...form, response_time_ms: e.target.value })}
              />
            </div>
            <div className="pm-field">
              <label>Requests / Sec</label>
              <input
                type="number"
                min="0"
                step="0.1"
                value={form.requests_per_sec}
                onChange={(e) => setForm({ ...form, requests_per_sec: e.target.value })}
              />
            </div>
            <div className="pm-field">
              <label>Error Rate (%)</label>
              <input
                type="number"
                min="0"
                max="100"
                step="0.1"
                value={form.error_rate_percent}
                onChange={(e) => setForm({ ...form, error_rate_percent: e.target.value })}
              />
            </div>
          </div>
          <div className="pm-actions-row">
            <button type="submit" className="pm-btn" disabled={saving || !appId}>
              <Plus size={16} />
              {saving ? "Recording..." : "Record Snapshot"}
            </button>
          </div>
        </form>
      </div>

      {alerts.length > 0 && (
        <div className="pm-card">
          <h2><AlertTriangle size={18} /> Active Alerts</h2>
          <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
            {alerts.map((a, idx) => (
              <div key={idx} className={`pm-alert ${a.level}`}>
                <strong>{a.metric}:</strong> {a.message}
              </div>
            ))}
          </div>
        </div>
      )}

      {summary && (
        <div className="pm-grid-4">
          <div className="pm-stat"><span>Avg CPU</span><strong>{summary.avg_cpu_percent}%</strong></div>
          <div className="pm-stat"><span>Avg Memory</span><strong>{summary.avg_memory_percent}%</strong></div>
          <div className="pm-stat"><span>Avg Latency</span><strong>{summary.avg_response_time_ms} ms</strong></div>
          <div className="pm-stat"><span>Avg Error Rate</span><strong>{summary.avg_error_rate_percent}%</strong></div>
        </div>
      )}

      <div className="pm-card">
        <h2>Telemetry History</h2>
        {metrics.length === 0 ? (
          <div className="pm-empty">
            No telemetry snapshots recorded for this application yet.
          </div>
        ) : (
          <div className="pm-chart">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={metrics}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="recorded_at" tick={false} />
                <YAxis />
                <Tooltip />
                <Area type="monotone" dataKey="cpu_percent" name="CPU %" stroke="#2563eb" fill="#dbeafe" />
                <Area type="monotone" dataKey="memory_percent" name="Memory %" stroke="#7c3aed" fill="#ede9fe" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        )}
      </div>
    </div>
  );
}
