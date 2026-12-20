import { useEffect, useState } from "react";
import { compareFeatures, getApplications } from "./services/api";
import "./FeatureComparison.css";

const REFERENCE_COMPETITORS = [
  {
    name: "Grafana",
    features: [
      "User Authentication",
      "Role-Based Access Control",
      "Analytics & Charts",
      "Notifications & Alerts",
      "Real-Time Updates",
      "REST API",
    ],
  },
  {
    name: "Sentry",
    features: [
      "User Authentication",
      "Analytics & Charts",
      "Notifications & Alerts",
      "Search & Filtering",
      "Performance Monitoring",
      "REST API",
    ],
  },
  {
    name: "SonarQube",
    features: [
      "Static Code Analysis",
      "Security Scanning",
      "Report Generation",
      "Analytics & Charts",
      "REST API",
    ],
  },
  {
    name: "Supabase",
    features: [
      "User Authentication",
      "Role-Based Access Control",
      "Database Integration",
      "File Uploads",
      "Real-Time Updates",
      "REST API",
    ],
  },
];

const FEATURE_CATALOG = [
  "User Authentication",
  "Role-Based Access Control",
  "REST API",
  "Database Integration",
  "Caching",
  "File Uploads",
  "Analytics & Charts",
  "Notifications & Alerts",
  "Search & Filtering",
  "Report Generation",
  "Real-Time Updates",
  "Static Code Analysis",
  "Security Scanning",
  "Performance Monitoring",
  "Automated Testing",
];

function FeatureComparison({ onNavigate }) {
  const [applications, setApplications] = useState([]);
  const [selectedAppId, setSelectedAppId] = useState("");
  const [selectedCompetitor, setSelectedCompetitor] = useState(REFERENCE_COMPETITORS[0].name);
  const [selectedFeatures, setSelectedFeatures] = useState([
    "User Authentication",
    "REST API",
    "Database Integration",
    "Analytics & Charts",
  ]);
  const [customFeature, setCustomFeature] = useState("");
  const [search, setSearch] = useState("");
  const [comparison, setComparison] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    getApplications()
      .then((res) => {
        if (!active) return;
        const list = Array.isArray(res) ? res : [];
        setApplications(list);
        if (list.length > 0) setSelectedAppId(String(list[0].id));
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  const selectedApp = applications.find((a) => String(a.id) === String(selectedAppId));
  const competitor = REFERENCE_COMPETITORS.find((c) => c.name === selectedCompetitor);

  const toggleFeature = (feature) => {
    setSelectedFeatures((prev) =>
      prev.includes(feature) ? prev.filter((f) => f !== feature) : [...prev, feature]
    );
  };

  const addCustomFeature = () => {
    const cleaned = customFeature.trim();
    if (!cleaned || selectedFeatures.includes(cleaned)) return;
    setSelectedFeatures((prev) => [...prev, cleaned]);
    setCustomFeature("");
  };

  const runComparison = async () => {
    setLoading(true);
    setError("");
    try {
      const res = await compareFeatures({
        application_id: selectedApp ? selectedApp.id : null,
        application_name: selectedApp?.app_name || "My Application",
        own_features: selectedFeatures,
        competitor_name: selectedCompetitor,
        competitor_features: competitor?.features || [],
      });
      setComparison(res.comparison);
    } catch (err) {
      setError(err.message || "Comparison failed.");
    } finally {
      setLoading(false);
    }
  };

  const rows = (comparison?.matrix || []).filter((item) =>
    item.feature.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="feature-comparison">
      <div className="fc-header">
        <div>
          <h1>Feature Comparison</h1>
          <p>
            Compare your application&apos;s capabilities against reference platforms to
            identify common features, strengths, and gaps.
          </p>
        </div>
      </div>

      {error && <div className="fc-disclaimer" role="alert">{error}</div>}

      <section className="fc-panel">
        <h2>Select Applications</h2>
        <div className="fc-select-grid">
          <div className="fc-field">
            <label>Your Application</label>
            <select value={selectedAppId} onChange={(e) => setSelectedAppId(e.target.value)}>
              <option value="">Standalone Comparison</option>
              {applications.map((app) => (
                <option key={app.id} value={String(app.id)}>
                  {app.app_name}
                </option>
              ))}
            </select>
          </div>
          <div className="fc-field">
            <label>Reference Application</label>
            <select value={selectedCompetitor} onChange={(e) => setSelectedCompetitor(e.target.value)}>
              {REFERENCE_COMPETITORS.map((item) => (
                <option key={item.name} value={item.name}>
                  {item.name}
                </option>
              ))}
            </select>
          </div>
        </div>
      </section>

      <section className="fc-panel">
        <h2>Select Your Application&apos;s Features</h2>
        <div className="fc-feature-list">
          {FEATURE_CATALOG.map((feature) => (
            <label className="fc-feature-item" key={feature}>
              <input
                type="checkbox"
                checked={selectedFeatures.includes(feature)}
                onChange={() => toggleFeature(feature)}
              />
              <span>{feature}</span>
            </label>
          ))}
        </div>

        <div className="fc-add-row">
          <input
            className="fc-search"
            type="text"
            placeholder="Add a custom feature..."
            value={customFeature}
            onChange={(e) => setCustomFeature(e.target.value)}
          />
          <button type="button" className="fc-primary-btn" onClick={addCustomFeature}>
            Add Feature
          </button>
          <button type="button" className="fc-primary-btn" onClick={runComparison} disabled={loading}>
            {loading ? "Comparing..." : "Run Comparison"}
          </button>
        </div>
      </section>

      {comparison && (
        <section className="fc-panel">
          <h2>Comparison Results</h2>
          <input
            className="fc-search"
            type="text"
            placeholder="Filter features..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />

          <div className="fc-summary">
            <div className="fc-summary-card">
              <p>Common Features</p>
              <h3>{comparison.summary.common_count}</h3>
            </div>
            <div className="fc-summary-card">
              <p>Only in Yours</p>
              <h3>{comparison.summary.own_only_count}</h3>
            </div>
            <div className="fc-summary-card">
              <p>Only in {comparison.competitor_name}</p>
              <h3>{comparison.summary.competitor_only_count}</h3>
            </div>
            <div className="fc-summary-card">
              <p>Competitor Coverage</p>
              <h3>{comparison.summary.competitor_coverage_percent}%</h3>
            </div>
          </div>

          <div className="fc-table-wrapper">
            <table className="fc-table">
              <thead>
                <tr>
                  <th>Feature</th>
                  <th>{comparison.application_name}</th>
                  <th>{comparison.competitor_name}</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((item) => (
                  <tr key={item.feature}>
                    <td>{item.feature}</td>
                    <td>
                      <span className={`fc-status ${item.own ? "yes" : "no"}`}>
                        {item.own ? "Included" : "Missing"}
                      </span>
                    </td>
                    <td>
                      <span className={`fc-status ${item.competitor ? "yes" : "no"}`}>
                        {item.competitor ? "Included" : "Not listed"}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}

      <div className="fc-footer">
        <button
          type="button"
          className="fc-primary-btn"
          onClick={() => onNavigate?.("Improvement Suggestions")}
        >
          Continue to Improvement Suggestions →
        </button>
      </div>
    </div>
  );
}

export default FeatureComparison;
