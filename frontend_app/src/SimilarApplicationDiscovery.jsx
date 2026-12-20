import { useEffect, useState } from "react";
import {
  ArrowRight,
  Bookmark,
  BookmarkCheck,
  Code,
  ExternalLink,
  Globe,
  Info,
  Search,
  Sparkles,
} from "lucide-react";
import {
  discoverSimilarApps,
  getApplications,
  getSavedDiscoveries,
  removeSavedDiscovery,
  saveDiscovery,
} from "./services/api";
import "./SimilarApplicationDiscovery.css";

function SimilarApplicationDiscovery({ onNavigate }) {
  const [applications, setApplications] = useState([]);
  const [selectedAppId, setSelectedAppId] = useState("");
  const [queryText, setQueryText] = useState("");
  const [technologies, setTechnologies] = useState("");
  const [category, setCategory] = useState("All");
  const [includeGitHub, setIncludeGitHub] = useState(true);

  const [results, setResults] = useState([]);
  const [sourcesUsed, setSourcesUsed] = useState([]);
  const [savedIds, setSavedIds] = useState(new Set());
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [showSavedOnly, setShowSavedOnly] = useState(false);

  useEffect(() => {
    let active = true;
    Promise.allSettled([getApplications(), getSavedDiscoveries()]).then(
      ([appsRes, savedRes]) => {
        if (!active) return;
        if (appsRes.status === "fulfilled") {
          const list = Array.isArray(appsRes.value) ? appsRes.value : [];
          setApplications(list);
          if (list.length > 0) {
            setSelectedAppId(String(list[0].id));
            setQueryText(list[0].description || list[0].app_name || "");
            setTechnologies(list[0].technologies || "");
          }
        }
        if (savedRes.status === "fulfilled") {
          setSavedIds(new Set((savedRes.value.saved || []).map((s) => s.external_id)));
        }
      }
    );
    return () => {
      active = false;
    };
  }, []);

  const handleSelectApp = (id) => {
    setSelectedAppId(id);
    const app = applications.find((a) => String(a.id) === String(id));
    if (app) {
      setQueryText(app.description || app.app_name || "");
      setTechnologies(app.technologies || "");
    }
  };

  const runDiscovery = async (event) => {
    if (event) event.preventDefault();
    setLoading(true);
    setError("");
    try {
      const app = applications.find((a) => String(a.id) === String(selectedAppId));
      const res = await discoverSimilarApps({
        application_id: app ? app.id : null,
        app_name: app ? app.app_name : "",
        description: queryText,
        technologies: technologies
          .split(",")
          .map((t) => t.trim())
          .filter(Boolean),
        category: category === "All" ? "" : category,
        include_github: includeGitHub,
        top_k: 10,
      });
      setResults(res.results || []);
      setSourcesUsed(res.sources_used || []);
    } catch (err) {
      setError(err.message || "Unable to discover similar applications.");
    } finally {
      setLoading(false);
    }
  };

  const toggleSave = async (item) => {
    const extId = item.external_id || item.name;
    const isSaved = savedIds.has(extId);
    try {
      if (isSaved) {
        await removeSavedDiscovery(extId);
        setSavedIds((prev) => {
          const next = new Set(prev);
          next.delete(extId);
          return next;
        });
      } else {
        await saveDiscovery({
          application_id: selectedAppId ? Number(selectedAppId) : null,
          external_id: extId,
          app_name: item.name,
          category: item.category || "",
          similarity_score: item.similarity,
          metadata: item,
        });
        setSavedIds((prev) => new Set(prev).add(extId));
      }
    } catch (err) {
      setError(err.message || "Could not update saved bookmark.");
    }
  };

  const visibleResults = showSavedOnly
    ? results.filter((r) => savedIds.has(r.external_id || r.name))
    : results;

  return (
    <div className="sad-page">
      <div className="sad-header">
        <div>
          <span className="sad-eyebrow">APPLICATION INTELLIGENCE</span>
          <h1>Similar Application Discovery</h1>
          <p>
            Discover functionally similar public applications using description
            embeddings, technology overlap, and curated/GitHub sources.
          </p>
        </div>
        <div className="sad-header-icon">
          <Globe size={28} />
        </div>
      </div>

      {error && (
        <div className="sad-notice" role="alert">
          <Info size={18} />
          <span>{error}</span>
        </div>
      )}

      <form className="sad-selector" onSubmit={runDiscovery}>
        <label htmlFor="sad-app">Select your application</label>
        <div className="sad-selector-row">
          <select
            id="sad-app"
            value={selectedAppId}
            onChange={(e) => handleSelectApp(e.target.value)}
          >
            <option value="">Custom search query</option>
            {applications.map((app) => (
              <option key={app.id} value={String(app.id)}>
                {app.app_name}
              </option>
            ))}
          </select>

          <select value={category} onChange={(e) => setCategory(e.target.value)}>
            <option value="All">All Categories</option>
            <option value="Monitoring">Monitoring & Analytics</option>
            <option value="Backend">Backend Platform</option>
            <option value="Analytics">Analytics & BI</option>
            <option value="Agriculture">Agriculture</option>
            <option value="Code Analysis">Code Analysis</option>
            <option value="E-Commerce">E-Commerce & SaaS</option>
          </select>
        </div>

        <div className="sad-selector-row" style={{ marginTop: 12 }}>
          <input
            style={{ flex: 2, padding: "10px 14px", borderRadius: 10, border: "1px solid #cbd5e1" }}
            type="text"
            placeholder="Describe what your application does..."
            value={queryText}
            onChange={(e) => setQueryText(e.target.value)}
          />
          <input
            style={{ flex: 1, padding: "10px 14px", borderRadius: 10, border: "1px solid #cbd5e1" }}
            type="text"
            placeholder="Tech stack (React, FastAPI, MySQL)"
            value={technologies}
            onChange={(e) => setTechnologies(e.target.value)}
          />
        </div>

        <div className="sad-selector-row" style={{ marginTop: 12, justifyContent: "space-between", alignItems: "center" }}>
          <label style={{ display: "flex", alignItems: "center", gap: 8, margin: 0, fontWeight: 500 }}>
            <input
              type="checkbox"
              checked={includeGitHub}
              onChange={(e) => setIncludeGitHub(e.target.checked)}
            />
            Include public GitHub repository search
          </label>
          <button type="submit" className="sad-next-button" style={{ margin: 0 }} disabled={loading}>
            <Sparkles size={16} />
            {loading ? "Discovering..." : "Find Similar Applications"}
          </button>
        </div>
      </form>

      <div className="sad-results-heading">
        <div>
          <h2>Discovery Results</h2>
          <p>
            {visibleResults.length} applications ranked
            {sourcesUsed.length > 0 ? ` · Sources: ${sourcesUsed.join(", ")}` : ""}
          </p>
        </div>
        <button
          type="button"
          className={showSavedOnly ? "sad-saved-active" : "sad-saved-button"}
          onClick={() => setShowSavedOnly(!showSavedOnly)}
        >
          <Bookmark size={16} />
          {showSavedOnly ? "Show All" : `Saved (${savedIds.size})`}
        </button>
      </div>

      {visibleResults.length === 0 ? (
        <div className="sad-empty">
          <Search size={32} />
          <h3>{loading ? "Searching similar applications..." : "Run a discovery search"}</h3>
          <p>Click "Find Similar Applications" above to rank matches with explanations.</p>
        </div>
      ) : (
        <div className="sad-grid">
          {visibleResults.map((app) => {
            const extId = app.external_id || app.name;
            const saved = savedIds.has(extId);
            return (
              <article className="sad-card" key={extId}>
                <div className="sad-card-top">
                  <span className="sad-app-category">{app.category}</span>
                  <button
                    type="button"
                    className="sad-bookmark"
                    onClick={() => toggleSave(app)}
                    aria-label={saved ? "Remove saved application" : "Save application"}
                  >
                    {saved ? <BookmarkCheck size={20} /> : <Bookmark size={20} />}
                  </button>
                </div>

                <h3>{app.name}</h3>
                <p className="sad-description">{app.description}</p>

                <div className="sad-similarity">
                  <div className="sad-similarity-label">
                    <span>Similarity score</span>
                    <strong>{app.similarity}%</strong>
                  </div>
                  <div className="sad-progress">
                    <div style={{ width: `${app.similarity}%` }} />
                  </div>
                  <small style={{ color: "#475569", display: "block", marginTop: 6 }}>
                    {app.explanation}
                  </small>
                </div>

                {(app.technologies || []).length > 0 && (
                  <div className="sad-card-section">
                    <h4><Code size={15} /> Technologies</h4>
                    <div className="sad-tags">
                      {app.technologies.slice(0, 6).map((tech) => (
                        <span key={tech}>{tech}</span>
                      ))}
                    </div>
                  </div>
                )}

                {app.url && (
                  <a
                    className="sad-website-link"
                    href={app.url}
                    target="_blank"
                    rel="noreferrer"
                  >
                    {app.source || "View source"} <ExternalLink size={15} />
                  </a>
                )}
              </article>
            );
          })}
        </div>
      )}

      <button
        type="button"
        className="sad-next-button"
        onClick={() => onNavigate?.("Feature Comparison")}
      >
        Continue to Feature Comparison <ArrowRight size={18} />
      </button>
    </div>
  );
}

export default SimilarApplicationDiscovery;
