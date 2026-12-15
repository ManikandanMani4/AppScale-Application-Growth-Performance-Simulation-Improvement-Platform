
import React, { useEffect, useState } from "react";
import {
  Activity,
  AlertCircle,
  ArrowRight,
  CheckCircle2,
  Code2,
  Database,
  FileCode2,
  Globe,
  Layers3,
  Play,
  RefreshCw,
  Server,
  ShieldCheck,
  Sparkles,
  Workflow,
} from "lucide-react";
import "./ApplicationAnalysis.css";

const STORAGE_KEY = "appscale_applications";

const analysisOptions = [
  { id: "structure", label: "Application Structure", icon: Layers3 },
  { id: "technologies", label: "Technology Stack", icon: Code2 },
  { id: "modules", label: "Modules & Components", icon: Workflow },
  { id: "apis", label: "API Endpoints", icon: Globe },
  { id: "database", label: "Database References", icon: Database },
  { id: "security", label: "Basic Security Indicators", icon: ShieldCheck },
];

const demoResults = {
  technologies: [
    { name: "React", category: "Frontend", confidence: "Detected in demo" },
    { name: "JavaScript", category: "Language", confidence: "Detected in demo" },
    { name: "Python", category: "Backend", confidence: "Detected in demo" },
    { name: "MySQL", category: "Database", confidence: "Detected in demo" },
  ],
  modules: [
    "Authentication",
    "Dashboard",
    "User Management",
    "Application Services",
    "Reports",
  ],
  apis: [
    { method: "GET", path: "/api/users", purpose: "Retrieve users" },
    { method: "POST", path: "/api/auth/login", purpose: "User login" },
    { method: "GET", path: "/api/dashboard", purpose: "Dashboard data" },
  ],
  features: [
    "User authentication",
    "Dashboard interface",
    "Data management",
    "Report generation",
    "Database connectivity",
  ],
};

function ApplicationAnalysis({ onNavigate }) {
  const [applications, setApplications] = useState([]);
  const [selectedId, setSelectedId] = useState("");
  const [selectedOptions, setSelectedOptions] = useState(
    analysisOptions.map((option) => option.id)
  );
  const [status, setStatus] = useState("idle");
  const [progress, setProgress] = useState(0);
  const [result, setResult] = useState(null);

  useEffect(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(STORAGE_KEY)) || [];
      setApplications(saved);
      if (saved.length > 0) setSelectedId(saved[0].id);
    } catch {
      setApplications([]);
    }
  }, []);

  useEffect(() => {
    if (status !== "running") return;

    const timer = window.setInterval(() => {
      setProgress((current) => {
        const next = Math.min(current + 10, 100);

        if (next === 100) {
          window.clearInterval(timer);
          setStatus("completed");
          setResult({
            applicationId: selectedId,
            completedAt: new Date().toISOString(),
            options: [...selectedOptions],
            data: demoResults,
          });
        }

        return next;
      });
    }, 350);

    return () => window.clearInterval(timer);
  }, [status, selectedId, selectedOptions]);

  const selectedApplication = applications.find(
    (app) => app.id === selectedId
  );

  const toggleOption = (id) => {
    setSelectedOptions((previous) =>
      previous.includes(id)
        ? previous.filter((item) => item !== id)
        : [...previous, id]
    );
  };

  const startAnalysis = () => {
    if (!selectedApplication || selectedOptions.length === 0) return;

    setResult(null);
    setProgress(0);
    setStatus("running");
  };

  const resetAnalysis = () => {
    setStatus("idle");
    setProgress(0);
    setResult(null);
  };

  const visibleTechnologies = result
    ? demoResults.technologies.filter((item) =>
        result.options.includes("technologies")
      )
    : [];

  const visibleModules = result && result.options.includes("modules");
  const visibleApis = result && result.options.includes("apis");
  const visibleFeatures = result && result.options.includes("structure");

  return (
    <section className="aa-page">
      <div className="aa-heading">
        <div>
          <div className="aa-eyebrow">
            APPLICATION INTELLIGENCE
          </div>
          <h1>Application Analysis</h1>
          <p>
            Inspect application structure, technologies and functional
            components.
          </p>
        </div>

        {status === "completed" && (
          <button className="aa-secondary-button" onClick={resetAnalysis}>
            <RefreshCw size={17} />
            New Analysis
          </button>
        )}
      </div>

      {applications.length === 0 ? (
        <div className="aa-empty">
          <div className="aa-empty-icon">
            <FileCode2 size={32} />
          </div>
          <h2>No applications available</h2>
          <p>
            Register an application in My Applications before starting an
            analysis.
          </p>
          <button
            className="aa-primary-button"
            onClick={() => onNavigate?.("My Applications")}
          >
            Go to My Applications <ArrowRight size={17} />
          </button>
        </div>
      ) : (
        <>
          <div className="aa-layout">
            <div className="aa-main-column">
              <div className="aa-panel">
                <div className="aa-panel-heading">
                  <div className="aa-step-number">01</div>
                  <div>
                    <h2>Select Application</h2>
                    <p>Choose an application from your workspace.</p>
                  </div>
                </div>

                <label className="aa-label" htmlFor="aa-application">
                  Registered Application
                </label>

                <select
                  id="aa-application"
                  className="aa-select"
                  value={selectedId}
                  disabled={status === "running"}
                  onChange={(event) => {
                    setSelectedId(event.target.value);
                    resetAnalysis();
                  }}
                >
                  {applications.map((app) => (
                    <option key={app.id} value={app.id}>
                      {app.name} — {app.type}
                    </option>
                  ))}
                </select>

                {selectedApplication && (
                  <div className="aa-selected-app">
                    <div className="aa-app-icon">
                      <FileCode2 size={23} />
                    </div>
                    <div className="aa-app-details">
                      <strong>{selectedApplication.name}</strong>
                      <span>{selectedApplication.type}</span>
                      <p>
                        {selectedApplication.description ||
                          "No application description provided."}
                      </p>
                    </div>
                  </div>
                )}

                {selectedApplication && (
                  <div className="aa-source-details">
                    <div>
                      <span>Source type</span>
                      <strong>{selectedApplication.sourceType}</strong>
                    </div>
                    <div>
                      <span>Source reference</span>
                      <strong>
                        {selectedApplication.sourceValue || "Not provided"}
                      </strong>
                    </div>
                  </div>
                )}
              </div>

              <div className="aa-panel">
                <div className="aa-panel-heading">
                  <div className="aa-step-number">02</div>
                  <div>
                    <h2>Analysis Configuration</h2>
                    <p>Select the areas you want to inspect.</p>
                  </div>
                </div>

                <div className="aa-option-list">
                  {analysisOptions.map((option) => {
                    const Icon = option.icon;
                    const checked = selectedOptions.includes(option.id);

                    return (
                      <label
                        className={`aa-option ${checked ? "selected" : ""}`}
                        key={option.id}
                      >
                        <input
                          type="checkbox"
                          checked={checked}
                          disabled={status === "running"}
                          onChange={() => toggleOption(option.id)}
                        />
                        <span className="aa-option-icon">
                          <Icon size={19} />
                        </span>
                        <span className="aa-option-label">
                          {option.label}
                        </span>
                        <span className="aa-check-indicator">
                          {checked && <CheckCircle2 size={18} />}
                        </span>
                      </label>
                    );
                  })}
                </div>

                <button
                  className="aa-primary-button aa-start-button"
                  onClick={startAnalysis}
                  disabled={
                    status === "running" ||
                    selectedOptions.length === 0 ||
                    !selectedApplication
                  }
                >
                  <Play size={17} />
                  Start Analysis
                </button>

                {selectedOptions.length === 0 && (
                  <p className="aa-validation">
                    Select at least one analysis category.
                  </p>
                )}
              </div>
            </div>

            <aside className="aa-side-column">
              <div className="aa-info-card">
                <div className="aa-info-icon">
                  <Sparkles size={22} />
                </div>
                <h3>Analysis Overview</h3>
                <p>
                  AppScale will organize application insights into
                  understandable sections.
                </p>

                <div className="aa-info-stat">
                  <span>Available applications</span>
                  <strong>{applications.length}</strong>
                </div>
                <div className="aa-info-stat">
                  <span>Selected categories</span>
                  <strong>{selectedOptions.length}</strong>
                </div>
              </div>

              <div className="aa-notice">
                <AlertCircle size={19} />
                <div>
                  <strong>Frontend demo mode</strong>
                  <p>
                    The current analysis uses sample results. Real source-code
                    inspection will be added when the backend is connected.
                  </p>
                </div>
              </div>
            </aside>
          </div>

          {status === "running" && (
            <div className="aa-panel aa-progress-panel">
              <div className="aa-progress-heading">
                <div>
                  <span className="aa-eyebrow">ANALYSIS IN PROGRESS</span>
                  <h2>Inspecting your application...</h2>
                </div>
                <strong>{progress}%</strong>
              </div>

              <div className="aa-progress-track">
                <div
                  className="aa-progress-value"
                  style={{ width: `${progress}%` }}
                />
              </div>

              <p>
                Preparing demonstration analysis results. Please wait...
              </p>
            </div>
          )}

          {status === "completed" && result && (
            <div className="aa-results">
              <div className="aa-results-heading">
                <div>
                  <span className="aa-eyebrow">ANALYSIS SUMMARY</span>
                  <h2>Analysis Results</h2>
                  <p>
                    Results for {selectedApplication?.name}
                  </p>
                </div>
                <span className="aa-complete-status">
                  <CheckCircle2 size={16} /> Demo completed
                </span>
              </div>

              <div className="aa-result-warning">
                <AlertCircle size={18} />
                These are illustrative sample results, not findings extracted
                from your actual application.
              </div>

              <div className="aa-result-stats">
                <div className="aa-result-stat">
                  <Code2 size={21} />
                  <span>Technologies</span>
                  <strong>{visibleTechnologies.length}</strong>
                </div>
                <div className="aa-result-stat">
                  <Layers3 size={21} />
                  <span>Modules</span>
                  <strong>{visibleModules ? demoResults.modules.length : 0}</strong>
                </div>
                <div className="aa-result-stat">
                  <Globe size={21} />
                  <span>API examples</span>
                  <strong>{visibleApis ? demoResults.apis.length : 0}</strong>
                </div>
                <div className="aa-result-stat">
                  <Activity size={21} />
                  <span>Feature examples</span>
                  <strong>{visibleFeatures ? demoResults.features.length : 0}</strong>
                </div>
              </div>

              {visibleTechnologies.length > 0 && (
                <div className="aa-panel">
                  <h3><Code2 size={19} /> Technology Stack</h3>
                  <div className="aa-technology-grid">
                    {visibleTechnologies.map((item) => (
                      <div className="aa-technology-item" key={item.name}>
                        <strong>{item.name}</strong>
                        <span>{item.category}</span>
                        <small>{item.confidence}</small>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {visibleModules && (
                <div className="aa-panel">
                  <h3><Layers3 size={19} /> Module Examples</h3>
                  <div className="aa-chip-list">
                    {demoResults.modules.map((item) => (
                      <span key={item}>{item}</span>
                    ))}
                  </div>
                </div>
              )}

              {visibleApis && (
                <div className="aa-panel">
                  <h3><Globe size={19} /> API Endpoint Examples</h3>
                  <div className="aa-api-list">
                    {demoResults.apis.map((api) => (
                      <div className="aa-api-row" key={api.path}>
                        <strong className={`aa-method ${api.method.toLowerCase()}`}>
                          {api.method}
                        </strong>
                        <code>{api.path}</code>
                        <span>{api.purpose}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {visibleFeatures && (
                <div className="aa-panel">
                  <h3><Server size={19} /> Feature Examples</h3>
                  <div className="aa-chip-list">
                    {demoResults.features.map((item) => (
                      <span key={item}>{item}</span>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </>
      )}
    </section>
  );
}

export default ApplicationAnalysis;
