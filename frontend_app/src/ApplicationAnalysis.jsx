import { useEffect, useState } from "react";
import {
  Activity,
  AlertCircle,
  ArrowRight,
  CheckCircle2,
  Code2,
  Database,
  FileCode2,
  GitBranch,
  Globe,
  Layers3,
  RefreshCw,
  ShieldCheck,
  Sparkles,
  Upload,
} from "lucide-react";
import {
  analyzeApplicationMetadata,
  analyzeGitHubRepo,
  analyzeWebsiteUrl,
  getApplications,
  uploadProjectForAnalysis,
} from "./services/api";
import "./ApplicationAnalysis.css";

function ApplicationAnalysis({ onNavigate }) {
  const [applications, setApplications] = useState([]);
  const [loadingApps, setLoadingApps] = useState(true);
  const [selectedId, setSelectedId] = useState("");
  const [sourceMode, setSourceMode] = useState("zip");
  const [zipFile, setZipFile] = useState(null);
  const [githubUrl, setGithubUrl] = useState("");
  const [websiteUrl, setWebsiteUrl] = useState("");

  const [status, setStatus] = useState("idle");
  const [error, setError] = useState("");
  const [result, setResult] = useState(null);
  const [savedNotice, setSavedNotice] = useState(false);

  useEffect(() => {
    let active = true;
    getApplications()
      .then((res) => {
        if (!active) return;
        const rows = Array.isArray(res) ? res : res.applications || [];
        setApplications(rows);
        if (rows.length > 0) {
          setSelectedId(String(rows[0].id));
          if (rows[0].source_type === "GitHub Repository" && rows[0].source_value) {
            setGithubUrl(rows[0].source_value);
          } else if (rows[0].source_type === "Website URL" && rows[0].source_value) {
            setWebsiteUrl(rows[0].source_value);
          }
        }
      })
      .catch((err) => {
        if (active) setError(err.message || "Unable to load registered applications.");
      })
      .finally(() => {
        if (active) setLoadingApps(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const selectedApp = applications.find((a) => String(a.id) === String(selectedId));

  const handleAppChange = (nextId) => {
    setSelectedId(nextId);
    const app = applications.find((a) => String(a.id) === String(nextId));
    if (app) {
      if (app.source_type === "GitHub Repository") {
        setGithubUrl(app.source_value || "");
      } else if (app.source_type === "Website URL") {
        setWebsiteUrl(app.source_value || "");
      }
    }
    setResult(null);
    setError("");
  };

  const runAnalysis = async (event) => {
    event.preventDefault();
    setError("");
    setResult(null);
    setSavedNotice(false);

    const appId = selectedApp ? selectedApp.id : null;

    try {
      setStatus("running");
      let response;
      if (sourceMode === "zip") {
        if (!zipFile) {
          throw new Error("Please select a .zip source archive to analyze.");
        }
        response = await uploadProjectForAnalysis(zipFile, appId);
      } else if (sourceMode === "github") {
        if (!githubUrl.trim()) {
          throw new Error("Please enter a public GitHub repository URL.");
        }
        response = await analyzeGitHubRepo(githubUrl.trim(), appId);
      } else if (sourceMode === "website") {
        if (!websiteUrl.trim()) {
          throw new Error("Please enter an authorized website URL.");
        }
        response = await analyzeWebsiteUrl(websiteUrl.trim(), appId);
      } else {
        if (!selectedApp) {
          throw new Error("Select a registered application to analyze its metadata.");
        }
        response = await analyzeApplicationMetadata({
          application_id: selectedApp.id,
          app_name: selectedApp.app_name,
          app_type: selectedApp.app_type,
          description: selectedApp.description || "",
          technologies: selectedApp.technologies || "",
        });
      }

      setResult(response.analysis);
      setSavedNotice(Boolean(response.saved));
      setStatus("completed");
    } catch (err) {
      setError(err.message || "Analysis failed.");
      setStatus("idle");
    }
  };

  const reset = () => {
    setStatus("idle");
    setResult(null);
    setError("");
    setSavedNotice(false);
  };

  return (
    <section className="aa-page">
      <div className="aa-heading">
        <div>
          <div className="aa-eyebrow">APPLICATION INTELLIGENCE</div>
          <h1>Application Analysis</h1>
          <p>
            Safely inspect ZIP source archives, authorized GitHub repositories,
            website URLs, or registered application metadata. Uploaded code is never executed.
          </p>
        </div>
        {status === "completed" && (
          <button type="button" className="aa-secondary-button" onClick={reset}>
            <RefreshCw size={17} />
            New Analysis
          </button>
        )}
      </div>

      {error && (
        <div className="aa-result-warning" role="alert" style={{ marginBottom: 18 }}>
          <AlertCircle size={18} />
          {error}
        </div>
      )}

      <div className="aa-layout">
        <form className="aa-main-column" onSubmit={runAnalysis}>
          <div className="aa-panel">
            <div className="aa-panel-heading">
              <div className="aa-step-number">01</div>
              <div>
                <h2>Link Application (Optional)</h2>
                <p>Associate analysis results with a registered application.</p>
              </div>
            </div>

            {loadingApps ? (
              <p>Loading applications...</p>
            ) : applications.length === 0 ? (
              <div className="aa-source-details">
                <div>
                  <span>No applications registered yet. You can still analyze a ZIP, GitHub URL, or website.</span>
                  <button
                    type="button"
                    className="aa-secondary-button"
                    style={{ marginTop: 10 }}
                    onClick={() => onNavigate?.("My Applications")}
                  >
                    Go to My Applications <ArrowRight size={15} />
                  </button>
                </div>
              </div>
            ) : (
              <select
                id="aa-application"
                className="aa-select"
                value={selectedId}
                onChange={(e) => handleAppChange(e.target.value)}
                disabled={status === "running"}
              >
                <option value="">Standalone Analysis</option>
                {applications.map((app) => (
                  <option key={app.id} value={String(app.id)}>
                    {app.app_name} — {app.app_type}
                  </option>
                ))}
              </select>
            )}
          </div>

          <div className="aa-panel">
            <div className="aa-panel-heading">
              <div className="aa-step-number">02</div>
              <div>
                <h2>Inspection Source</h2>
                <p>Choose how AppScale should inspect your application.</p>
              </div>
            </div>

            <div className="aa-option-list">
              {[
                { id: "zip", label: "Upload ZIP Project", icon: Upload },
                { id: "github", label: "Public GitHub Repository", icon: GitBranch },
                { id: "website", label: "Authorized Website URL", icon: Globe },
                { id: "metadata", label: "Registered App Metadata", icon: FileCode2 },
              ].map((opt) => {
                const Icon = opt.icon;
                const active = sourceMode === opt.id;
                return (
                  <label className={`aa-option ${active ? "selected" : ""}`} key={opt.id}>
                    <input
                      type="radio"
                      name="sourceMode"
                      checked={active}
                      onChange={() => setSourceMode(opt.id)}
                      disabled={status === "running"}
                    />
                    <span className="aa-option-icon">
                      <Icon size={19} />
                    </span>
                    <span className="aa-option-label">{opt.label}</span>
                    <span className="aa-check-indicator">
                      {active && <CheckCircle2 size={18} />}
                    </span>
                  </label>
                );
              })}
            </div>

            {sourceMode === "zip" && (
              <div style={{ marginTop: 16 }}>
                <label className="aa-label" htmlFor="aa-zip-input">
                  Select ZIP Archive (max 50 MB)
                </label>
                <input
                  id="aa-zip-input"
                  className="aa-select"
                  type="file"
                  accept=".zip,application/zip"
                  onChange={(e) => setZipFile(e.target.files?.[0] || null)}
                  disabled={status === "running"}
                />
                {zipFile && (
                  <small style={{ display: "block", marginTop: 6, color: "#475569" }}>
                    Selected: {zipFile.name} ({(zipFile.size / 1024).toFixed(1)} KB)
                  </small>
                )}
              </div>
            )}

            {sourceMode === "github" && (
              <div style={{ marginTop: 16 }}>
                <label className="aa-label" htmlFor="aa-github-input">
                  GitHub Repository URL
                </label>
                <input
                  id="aa-github-input"
                  className="aa-select"
                  type="url"
                  placeholder="https://github.com/owner/repository"
                  value={githubUrl}
                  onChange={(e) => setGithubUrl(e.target.value)}
                  disabled={status === "running"}
                />
              </div>
            )}

            {sourceMode === "website" && (
              <div style={{ marginTop: 16 }}>
                <label className="aa-label" htmlFor="aa-website-input">
                  Website URL (public, authorized only)
                </label>
                <input
                  id="aa-website-input"
                  className="aa-select"
                  type="url"
                  placeholder="https://example.com"
                  value={websiteUrl}
                  onChange={(e) => setWebsiteUrl(e.target.value)}
                  disabled={status === "running"}
                />
              </div>
            )}

            <button
              type="submit"
              className="aa-primary-button aa-start-button"
              disabled={status === "running"}
            >
              <Sparkles size={17} />
              {status === "running" ? "Analyzing..." : "Run Static Analysis"}
            </button>
          </div>
        </form>

        <aside className="aa-side-column">
          <div className="aa-info-card">
            <div className="aa-info-icon">
              <ShieldCheck size={22} />
            </div>
            <h3>Safe Static Inspection</h3>
            <p>
              AppScale uses Python AST parsing, manifest inspection, and header
              checks. Uploaded source code is never executed, and ZIP archives are
              protected against path traversal and ZIP bombs.
            </p>
            <div className="aa-info-stat">
              <span>Registered apps</span>
              <strong>{applications.length}</strong>
            </div>
            <div className="aa-info-stat">
              <span>Code execution</span>
              <strong>Disabled</strong>
            </div>
          </div>
        </aside>
      </div>

      {status === "completed" && result && (
        <div className="aa-results">
          <div className="aa-results-heading">
            <div>
              <span className="aa-eyebrow">{result.analysis_type || "ANALYSIS COMPLETE"}</span>
              <h2>{result.project_name || result.name || "Analysis Results"}</h2>
              <p>
                {savedNotice
                  ? "Result saved to your analysis history."
                  : "Live inspection completed."}
              </p>
            </div>
            <span className="aa-complete-status">
              <CheckCircle2 size={16} /> Completed
            </span>
          </div>

          <div className="aa-result-stats">
            <div className="aa-result-stat">
              <Code2 size={21} />
              <span>Technologies</span>
              <strong>{(result.technologies || []).length}</strong>
            </div>
            <div className="aa-result-stat">
              <Layers3 size={21} />
              <span>Source Files</span>
              <strong>{result.total_source_files ?? 0}</strong>
            </div>
            <div className="aa-result-stat">
              <Globe size={21} />
              <span>API References</span>
              <strong>{(result.api_references || []).length}</strong>
            </div>
            <div className="aa-result-stat">
              <Activity size={21} />
              <span>Detected Features</span>
              <strong>{(result.features || []).length}</strong>
            </div>
          </div>

          {(result.technologies || []).length > 0 && (
            <div className="aa-panel">
              <h3><Code2 size={19} /> Detected Technologies</h3>
              <div className="aa-chip-list">
                {result.technologies.map((tech) => (
                  <span key={tech}>{tech}</span>
                ))}
              </div>
            </div>
          )}

          {(result.languages || []).length > 0 && (
            <div className="aa-panel">
              <h3><FileCode2 size={19} /> Languages Breakdown</h3>
              <div className="aa-chip-list">
                {result.languages.map((lang) => (
                  <span key={lang.language}>
                    {lang.language}
                    {lang.files !== undefined ? ` (${lang.files} files)` : ""}
                    {lang.share_percent !== undefined ? ` (${lang.share_percent}%)` : ""}
                  </span>
                ))}
              </div>
            </div>
          )}

          {(result.database_references || []).length > 0 && (
            <div className="aa-panel">
              <h3><Database size={19} /> Database References</h3>
              <div className="aa-chip-list">
                {result.database_references.map((db) => (
                  <span key={db}>{db}</span>
                ))}
              </div>
            </div>
          )}

          {(result.features || []).length > 0 && (
            <div className="aa-panel">
              <h3><Sparkles size={19} /> Extracted Capabilities</h3>
              <div className="aa-technology-grid">
                {result.features.map((feat) => (
                  <div className="aa-technology-item" key={feat.name}>
                    <strong>{feat.name}</strong>
                    <span>{feat.category}</span>
                    <small>Confidence: {feat.confidence}%</small>
                  </div>
                ))}
              </div>
            </div>
          )}

          {(result.api_references || []).length > 0 && (
            <div className="aa-panel">
              <h3><Globe size={19} /> API References</h3>
              <div className="aa-api-list">
                {result.api_references.slice(0, 25).map((ref, idx) => (
                  <div className="aa-api-row" key={`${idx}-${ref}`}>
                    <code>{ref}</code>
                  </div>
                ))}
              </div>
            </div>
          )}

          {(result.security_indicators || []).length > 0 && (
            <div className="aa-panel">
              <h3><ShieldCheck size={19} /> Security Indicators</h3>
              <div className="aa-api-list">
                {result.security_indicators.map((item, idx) => (
                  <div className="aa-api-row" key={`${idx}-${item.indicator}`}>
                    <strong className={`aa-method ${item.severity === "warning" ? "delete" : "get"}`}>
                      {item.severity}
                    </strong>
                    <span>{item.indicator}</span>
                    <small style={{ color: "#64748b" }}>{item.file}</small>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </section>
  );
}

export default ApplicationAnalysis;
