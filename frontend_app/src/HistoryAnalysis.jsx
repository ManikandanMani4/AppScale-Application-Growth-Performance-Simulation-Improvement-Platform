import { useEffect, useState } from "react";
import { History, RefreshCw } from "lucide-react";
import {
  getAnalysisHistory,
  getComparisonHistory,
  getSimulationHistory,
} from "./services/api";
import "./PlatformModules.css";

export default function HistoryAnalysis() {
  const [analyses, setAnalyses] = useState([]);
  const [simulations, setSimulations] = useState([]);
  const [comparisons, setComparisons] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [tab, setTab] = useState("simulations");

  const loadAll = async () => {
    setLoading(true);
    setError("");
    const [aRes, sRes, cRes] = await Promise.allSettled([
      getAnalysisHistory(),
      getSimulationHistory(),
      getComparisonHistory(),
    ]);
    if (aRes.status === "fulfilled") setAnalyses(aRes.value.history || []);
    if (sRes.status === "fulfilled") setSimulations(sRes.value.history || []);
    if (cRes.status === "fulfilled") setComparisons(cRes.value.history || []);
    if (aRes.status === "rejected" && sRes.status === "rejected") {
      setError("History requires an active MySQL database connection.");
    }
    setLoading(false);
  };

  useEffect(() => {
    let active = true;
    Promise.allSettled([
      getAnalysisHistory(),
      getSimulationHistory(),
      getComparisonHistory(),
    ]).then(([aRes, sRes, cRes]) => {
      if (!active) return;
      if (aRes.status === "fulfilled") setAnalyses(aRes.value.history || []);
      if (sRes.status === "fulfilled") setSimulations(sRes.value.history || []);
      if (cRes.status === "fulfilled") setComparisons(cRes.value.history || []);
      if (aRes.status === "rejected" && sRes.status === "rejected") {
        setError("History requires an active MySQL database connection.");
      }
      setLoading(false);
    });
    return () => {
      active = false;
    };
  }, []);

  return (
    <div className="pm-page">
      <div className="pm-header">
        <div>
          <span className="pm-eyebrow">TRENDS &amp; AUDIT TRAIL</span>
          <h1>History Analysis</h1>
          <p>Review previously saved analyses, simulations, and feature comparisons.</p>
        </div>
        <button type="button" className="pm-btn-outline" onClick={loadAll}>
          <RefreshCw size={15} /> Refresh
        </button>
      </div>

      {error && <div className="pm-alert warning">{error}</div>}

      <div className="pm-grid-4">
        <div className="pm-stat"><span>Simulations</span><strong>{simulations.length}</strong></div>
        <div className="pm-stat"><span>Analyses</span><strong>{analyses.length}</strong></div>
        <div className="pm-stat"><span>Comparisons</span><strong>{comparisons.length}</strong></div>
      </div>

      <div className="pm-actions-row" style={{ marginTop: 0 }}>
        {[
          { id: "simulations", label: `Simulations (${simulations.length})` },
          { id: "analyses", label: `Analyses (${analyses.length})` },
          { id: "comparisons", label: `Comparisons (${comparisons.length})` },
        ].map((item) => (
          <button
            key={item.id}
            type="button"
            className={tab === item.id ? "pm-btn" : "pm-btn-outline"}
            onClick={() => setTab(item.id)}
          >
            <History size={15} />
            {item.label}
          </button>
        ))}
      </div>

      <div className="pm-card">
        {loading ? (
          <div className="pm-empty">Loading history...</div>
        ) : tab === "simulations" ? (
          simulations.length === 0 ? (
            <div className="pm-empty">No simulation runs saved yet.</div>
          ) : (
            <div className="pm-table-wrap">
              <table className="pm-table">
                <thead><tr><th>Type</th><th>Label</th><th>Date</th></tr></thead>
                <tbody>
                  {simulations.map((s) => (
                    <tr key={s.id}>
                      <td><span className="pm-badge">{s.simulation_type}</span></td>
                      <td>{s.label || "Run"}</td>
                      <td>{s.created_at}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )
        ) : tab === "analyses" ? (
          analyses.length === 0 ? (
            <div className="pm-empty">No analyses saved yet.</div>
          ) : (
            <div className="pm-table-wrap">
              <table className="pm-table">
                <thead><tr><th>Source</th><th>Name</th><th>Technologies</th><th>Date</th></tr></thead>
                <tbody>
                  {analyses.map((a) => (
                    <tr key={a.id}>
                      <td><span className="pm-badge">{a.source_type}</span></td>
                      <td>{a.source_name}</td>
                      <td>{(a.result_json?.technologies || []).slice(0, 5).join(", ") || "—"}</td>
                      <td>{a.created_at}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )
        ) : comparisons.length === 0 ? (
          <div className="pm-empty">No feature comparisons saved yet.</div>
        ) : (
          <div className="pm-table-wrap">
            <table className="pm-table">
              <thead><tr><th>Competitor</th><th>Common</th><th>Own Only</th><th>Competitor Only</th><th>Date</th></tr></thead>
              <tbody>
                {comparisons.map((c) => {
                  const s = c.comparison_json?.summary || {};
                  return (
                    <tr key={c.id}>
                      <td><strong>{c.competitor_name}</strong></td>
                      <td>{s.common_count ?? 0}</td>
                      <td>{s.own_only_count ?? 0}</td>
                      <td>{s.competitor_only_count ?? 0}</td>
                      <td>{c.created_at}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
