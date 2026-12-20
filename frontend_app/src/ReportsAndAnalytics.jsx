import { useEffect, useState } from "react";
import { Download, FileText, Plus } from "lucide-react";
import {
  generateReport,
  getApplications,
  getAuthToken,
  getReportDownloadUrl,
  getReports,
} from "./services/api";
import "./PlatformModules.css";

export default function ReportsAndAnalytics() {
  const [applications, setApplications] = useState([]);
  const [reports, setReports] = useState([]);
  const [appId, setAppId] = useState("");
  const [title, setTitle] = useState("AppScale Comprehensive Report");
  const [reportType, setReportType] = useState("comprehensive");
  const [generating, setGenerating] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    Promise.allSettled([getApplications(), getReports()]).then(([aRes, rRes]) => {
      if (!active) return;
      if (aRes.status === "fulfilled") {
        setApplications(Array.isArray(aRes.value) ? aRes.value : []);
      }
      if (rRes.status === "fulfilled") {
        setReports(rRes.value.reports || []);
      } else {
        setError("Reports require an active MySQL database connection.");
      }
    });
    return () => {
      active = false;
    };
  }, []);

  const handleGenerate = async (event) => {
    event.preventDefault();
    setGenerating(true);
    setError("");
    try {
      const res = await generateReport({
        application_id: appId ? Number(appId) : null,
        title: title.trim() || "AppScale Report",
        report_type: reportType,
      });
      if (res.report) {
        setReports((prev) => [res.report, ...prev]);
      }
    } catch (err) {
      setError(err.message || "Unable to generate report.");
    } finally {
      setGenerating(false);
    }
  };

  const handleDownload = async (reportId, format) => {
    try {
      const token = getAuthToken();
      const resp = await fetch(getReportDownloadUrl(reportId, format), {
        headers: token ? { Authorization: `Bearer ${token}` } : {},
      });
      if (!resp.ok) throw new Error("Download failed.");
      const blob = await resp.blob();
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = `appscale-report-${reportId}.${format === "json" ? "json" : "md"}`;
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(url);
    } catch (err) {
      setError(err.message || "Could not download report.");
    }
  };

  return (
    <div className="pm-page">
      <div className="pm-header">
        <div>
          <span className="pm-eyebrow">INSIGHTS &amp; DOCUMENTATION</span>
          <h1>Reports &amp; Analytics</h1>
          <p>
            Compile application analyses, comparisons, recommendations, and simulations
            into downloadable Markdown or JSON reports.
          </p>
        </div>
      </div>

      {error && <div className="pm-alert warning">{error}</div>}

      <form className="pm-card" onSubmit={handleGenerate}>
        <h2><FileText size={18} /> Generate New Report</h2>
        <div className="pm-form-grid">
          <div className="pm-field">
            <label>Report Title</label>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              required
            />
          </div>
          <div className="pm-field">
            <label>Application Scope</label>
            <select value={appId} onChange={(e) => setAppId(e.target.value)}>
              <option value="">All Applications</option>
              {applications.map((app) => (
                <option key={app.id} value={String(app.id)}>
                  {app.app_name}
                </option>
              ))}
            </select>
          </div>
          <div className="pm-field">
            <label>Report Type</label>
            <select value={reportType} onChange={(e) => setReportType(e.target.value)}>
              <option value="comprehensive">Comprehensive</option>
              <option value="analysis">Analysis</option>
              <option value="simulation">Simulation</option>
            </select>
          </div>
        </div>
        <div className="pm-actions-row">
          <button type="submit" className="pm-btn" disabled={generating}>
            <Plus size={16} />
            {generating ? "Generating..." : "Generate Report"}
          </button>
        </div>
      </form>

      <div className="pm-card">
        <h2>Saved Reports ({reports.length})</h2>
        {reports.length === 0 ? (
          <div className="pm-empty">No reports generated yet.</div>
        ) : (
          <div className="pm-table-wrap">
            <table className="pm-table">
              <thead>
                <tr>
                  <th>Title</th>
                  <th>Type</th>
                  <th>Created</th>
                  <th>Export</th>
                </tr>
              </thead>
              <tbody>
                {reports.map((r) => (
                  <tr key={r.id}>
                    <td><strong>{r.title}</strong></td>
                    <td><span className="pm-badge">{r.report_type}</span></td>
                    <td>{r.created_at}</td>
                    <td>
                      <div style={{ display: "flex", gap: 8 }}>
                        <button
                          type="button"
                          className="pm-btn-outline"
                          onClick={() => handleDownload(r.id, "markdown")}
                        >
                          <Download size={14} /> Markdown
                        </button>
                        <button
                          type="button"
                          className="pm-btn-outline"
                          onClick={() => handleDownload(r.id, "json")}
                        >
                          <Download size={14} /> JSON
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
