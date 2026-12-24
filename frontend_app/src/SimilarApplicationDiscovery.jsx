
import { useEffect, useMemo, useState } from "react";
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
  Layers,
  Newspaper,
  ShieldAlert,
  RefreshCw,
  GitBranch,
} from "lucide-react";

import {
  discoverSimilarApps,
  getApplications,
  getSavedDiscoveries,
  removeSavedDiscovery,
  saveDiscovery,
} from "./services/api";

import "./SimilarApplicationDiscovery.css";

const SECTIONS = [
  {
    key: "results",
    title: "Similar Applications",
    description: "Software products and platforms related to your application.",
    icon: Layers,
  },
  {
    key: "open_source_projects",
    title: "Open-Source Projects",
    description: "Public GitHub repositories relevant to your application.",
    icon: GitBranch,
  },
  {
    key: "industry_insights",
    title: "Industry Insights",
    description: "Industry articles, research and software comparisons.",
    icon: Newspaper,
  },
  {
    key: "unverified_results",
    title: "Unverified Results",
    description: "Potentially relevant results requiring further verification.",
    icon: ShieldAlert,
  },
];

const EMPTY_COUNTS = {
  software_products: 0,
  open_source_projects: 0,
  industry_insights: 0,
  unverified_results: 0,
};

function normalizeList(value) {
  if (Array.isArray(value)) return value;
  if (typeof value === "string") {
    return value.split(",").map((item) => item.trim()).filter(Boolean);
  }
  return [];
}

function formatScore(value) {
  const score = Number(value);
  return Number.isFinite(score) ? `${score.toFixed(1)}%` : "N/A";
}

function getSectionCountKey(sectionKey) {
  return {
    results: "software_products",
    open_source_projects: "open_source_projects",
    industry_insights: "industry_insights",
    unverified_results: "unverified_results",
  }[sectionKey];
}

function ResultCard({
  item,
  saved,
  saving,
  onToggleSave,
}) {
  const technologies = normalizeList(item.technologies);
  const features = normalizeList(item.features);
  const sharedFeatures = normalizeList(item.shared_features);
  const sharedTechnologies = normalizeList(item.shared_technologies);
  const score = Number(item.similarity);
  const hasScore = Number.isFinite(score);
  const extId = item.external_id || item.name;

  return (
    <article className="sad-card" key={extId}>
      <div className="sad-card-top">
        <span className="sad-app-category">
          {item.category || item.result_type?.replaceAll("_", " ") || "Discovered result"}
        </span>

        <button
          type="button"
          className={`sad-bookmark ${saved ? "is-saved" : ""}`}
          onClick={() => onToggleSave(item)}
          disabled={saving}
          aria-label={saved ? "Remove saved result" : "Save result"}
          title={saved ? "Remove saved result" : "Save result"}
        >
          {saved ? <BookmarkCheck size={19} /> : <Bookmark size={19} />}
        </button>
      </div>

      <h3>{item.name || "Unnamed result"}</h3>

      <p className="sad-description">
        {item.description || "No description was provided by the source."}
      </p>

      {hasScore && (
        <div className="sad-similarity">
          <div className="sad-similarity-label">
            <span>Estimated similarity</span>
            <strong>{formatScore(score)}</strong>
          </div>

          <div
            className="sad-progress"
            role="progressbar"
            aria-valuenow={Math.max(0, Math.min(100, score))}
            aria-valuemin={0}
            aria-valuemax={100}
          >
            <div
              style={{
                width: `${Math.max(0, Math.min(100, score))}%`,
              }}
            />
          </div>

          {item.explanation && (
            <small className="sad-explanation">{item.explanation}</small>
          )}
        </div>
      )}

      {sharedTechnologies.length > 0 && (
        <div className="sad-card-section">
          <h4>Shared technologies</h4>
          <div className="sad-tags">
            {sharedTechnologies.map((tech) => (
              <span key={tech}>{tech}</span>
            ))}
          </div>
        </div>
      )}

      {technologies.length > 0 && (
        <div className="sad-card-section">
          <h4><Code size={15} /> Technologies found</h4>
          <div className="sad-tags">
            {technologies.map((tech) => (
              <span key={tech}>{tech}</span>
            ))}
          </div>
        </div>
      )}

      {sharedFeatures.length > 0 && (
        <div className="sad-card-section">
          <h4>Shared capabilities</h4>
          <div className="sad-tags">
            {sharedFeatures.map((feature) => (
              <span key={feature}>{feature}</span>
            ))}
          </div>
        </div>
      )}

      {features.length > 0 && (
        <div className="sad-card-section">
          <h4>Features identified</h4>
          <div className="sad-tags">
            {features.map((feature) => (
              <span key={feature}>{feature}</span>
            ))}
          </div>
        </div>
      )}

      <div className="sad-evidence">
        <Info size={14} />
        <span>{item.evidence_status || "Evidence status not provided."}</span>
      </div>

      {item.metadata_provenance && (
        <div className="sad-provenance">
          <span>Feature data: {item.metadata_provenance.features || "Unknown"}</span>
          <span>Technology data: {item.metadata_provenance.technologies || "Unknown"}</span>
        </div>
      )}

      {item.url && (
        <a
          className="sad-website-link"
          href={item.url}
          target="_blank"
          rel="noopener noreferrer"
        >
          Visit source <ExternalLink size={15} />
        </a>
      )}
    </article>
  );
}

function SimilarApplicationDiscovery({ onNavigate }) {
  const [applications, setApplications] = useState([]);
  const [selectedAppId, setSelectedAppId] = useState("");
  const [queryText, setQueryText] = useState("");
  const [technologies, setTechnologies] = useState("");
  const [category, setCategory] = useState("");
  const [includeGitHub, setIncludeGitHub] = useState(true);

  const [discoveryData, setDiscoveryData] = useState(null);
  const [savedIds, setSavedIds] = useState(new Set());

  const [loading, setLoading] = useState(false);
  const [savingId, setSavingId] = useState("");
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [showSavedOnly, setShowSavedOnly] = useState(false);

  useEffect(() => {
    let active = true;

    async function loadInitialData() {
      const [appsResult, savedResult] = await Promise.allSettled([
        getApplications(),
        getSavedDiscoveries(),
      ]);

      if (!active) return;

      if (appsResult.status === "fulfilled") {
        const response = appsResult.value;
        const list = Array.isArray(response)
          ? response
          : response?.applications || [];

        setApplications(list);

        if (list.length > 0) {
          const first = list[0];
          setSelectedAppId(String(first.id));
          setQueryText(first.description || first.app_name || "");
          setTechnologies(normalizeList(first.technologies).join(", "));
          setCategory(first.category || "");
        }
      }

      if (savedResult.status === "fulfilled") {
        const saved = savedResult.value?.saved || [];
        setSavedIds(
          new Set(saved.map((item) => item.external_id).filter(Boolean))
        );
      }
    }

    loadInitialData();

    return () => {
      active = false;
    };
  }, []);

  const handleSelectApp = (id) => {
    setSelectedAppId(id);

    const app = applications.find(
      (item) => String(item.id) === String(id)
    );

    if (app) {
      setQueryText(app.description || app.app_name || "");
      setTechnologies(normalizeList(app.technologies).join(", "));
      setCategory(app.category || "");
    } else {
      setQueryText("");
      setTechnologies("");
      setCategory("");
    }
  };

  const runDiscovery = async (event) => {
    event.preventDefault();

    if (!queryText.trim() && !selectedAppId) {
      setError("Select an application or enter an application description.");
      return;
    }

    setLoading(true);
    setError("");
    setSuccess("");
    setDiscoveryData(null);

    try {
      const app = applications.find(
        (item) => String(item.id) === String(selectedAppId)
      );

      const response = await discoverSimilarApps({
        application_id: app ? app.id : null,
        app_name: app?.app_name || "",
        description: queryText.trim(),
        technologies: normalizeList(technologies),
        features: normalizeList(app?.features),
        category: category.trim(),
        include_github: includeGitHub,
        top_k: 10,
      });

      setDiscoveryData(response);
      setShowSavedOnly(false);
    } catch (err) {
      setError(err.message || "Unable to discover similar applications.");
    } finally {
      setLoading(false);
    }
  };

  const toggleSave = async (item) => {
    const extId = item.external_id || item.name;

    if (!extId) return;

    setSavingId(extId);
    setError("");
    setSuccess("");

    try {
      if (savedIds.has(extId)) {
        await removeSavedDiscovery(extId);

        setSavedIds((previous) => {
          const next = new Set(previous);
          next.delete(extId);
          return next;
        });

        setSuccess("Result removed from saved discoveries.");
      } else {
        await saveDiscovery({
          application_id: selectedAppId || null,
          external_id: extId,
          app_name: item.name || "Unnamed application",
          category: item.category || category || "",
          similarity_score: item.similarity ?? null,
          metadata: item,
        });

        setSavedIds((previous) => new Set(previous).add(extId));
        setSuccess("Result saved successfully.");
      }
    } catch (err) {
      setError(err.message || "Could not update saved discovery.");
    } finally {
      setSavingId("");
    }
  };

  const resultSections = useMemo(() => {
    if (!discoveryData) return {};

    return {
      results: Array.isArray(discoveryData.results)
        ? discoveryData.results
        : [],
      open_source_projects: Array.isArray(discoveryData.open_source_projects)
        ? discoveryData.open_source_projects
        : [],
      industry_insights: Array.isArray(discoveryData.industry_insights)
        ? discoveryData.industry_insights
        : [],
      unverified_results: Array.isArray(discoveryData.unverified_results)
        ? discoveryData.unverified_results
        : [],
    };
  }, [discoveryData]);

  const classification = discoveryData?.classification_summary || EMPTY_COUNTS;

  const visibleCount = Object.values(resultSections).reduce(
    (total, items) => total + items.length,
    0
  );

  return (
    <div className="sad-page">
      <header className="sad-header">
        <div>
          <span className="sad-eyebrow">APPLICATION INTELLIGENCE</span>
          <h1>Similar Application Discovery</h1>
          <p>
            Discover related software products, open-source projects and
            industry insights using live external search.
          </p>
        </div>

        <div className="sad-header-icon">
          <Globe size={28} />
        </div>
      </header>

      {error && (
        <div className="sad-notice" role="alert">
          <Info size={18} />
          <span>{error}</span>
        </div>
      )}

      {success && (
        <div className="sad-success" role="status">
          {success}
        </div>
      )}

      <form className="sad-selector" onSubmit={runDiscovery}>
        <label htmlFor="sad-app">Select your application</label>

        <div className="sad-selector-row">
          <select
            id="sad-app"
            value={selectedAppId}
            onChange={(event) => handleSelectApp(event.target.value)}
          >
            <option value="">Custom search query</option>
            {applications.map((app) => (
              <option key={app.id} value={String(app.id)}>
                {app.app_name || app.name || `Application ${app.id}`}
              </option>
            ))}
          </select>

          <input
            type="text"
            value={category}
            onChange={(event) => setCategory(event.target.value)}
            placeholder="Application category"
            aria-label="Application category"
          />
        </div>

        <div className="sad-selector-row sad-input-row">
          <textarea
            placeholder="Describe what your application does..."
            value={queryText}
            onChange={(event) => setQueryText(event.target.value)}
            rows={3}
          />

          <input
            type="text"
            placeholder="Technologies (Python, React, FastAPI)"
            value={technologies}
            onChange={(event) => setTechnologies(event.target.value)}
          />
        </div>

        <div className="sad-form-footer">
          <label className="sad-checkbox">
            <input
              type="checkbox"
              checked={includeGitHub}
              onChange={(event) => setIncludeGitHub(event.target.checked)}
            />
            Include public GitHub repository search
          </label>

          <button
            type="submit"
            className="sad-next-button"
            disabled={loading}
          >
            {loading ? (
              <>
                <RefreshCw size={16} className="sad-spin" />
                Discovering...
              </>
            ) : (
              <>
                <Sparkles size={16} />
                Find Similar Applications
              </>
            )}
          </button>
        </div>
      </form>

      {discoveryData && (
        <>
          <section className="sad-summary">
            <div className="sad-summary-heading">
              <div>
                <span className="sad-eyebrow">DISCOVERY OVERVIEW</span>
                <h2>Classification Summary</h2>
              </div>

              <span className="sad-live-label">
                Live external search
              </span>
            </div>

            <div className="sad-summary-grid">
              {SECTIONS.map((section) => {
                const Icon = section.icon;
                const count = Number(
                  classification[getSectionCountKey(section.key)] || 0
                );

                return (
                  <div className="sad-summary-card" key={section.key}>
                    <Icon size={20} />
                    <strong>{count}</strong>
                    <span>{section.title}</span>
                  </div>
                );
              })}
            </div>

            <div className="sad-metadata">
              <span>
                Candidates evaluated:{" "}
                <strong>{discoveryData.total_candidates_evaluated ?? 0}</strong>
              </span>

              <span>
                Sources:{" "}
                <strong>
                  {(discoveryData.sources_used || []).join(", ") || "Not provided"}
                </strong>
              </span>

              <span>
                Search provider:{" "}
                <strong>{discoveryData.search_provider || "Not provided"}</strong>
              </span>

              {discoveryData.search_usage?.credits != null && (
                <span>
                  Credits used:{" "}
                  <strong>{discoveryData.search_usage.credits}</strong>
                </span>
              )}
            </div>
          </section>

          <div className="sad-results-heading">
            <div>
              <h2>Discovery Results</h2>
              <p>{visibleCount} displayed results across all categories</p>
            </div>

            <button
              type="button"
              className={showSavedOnly ? "sad-saved-active" : "sad-saved-button"}
              onClick={() => setShowSavedOnly((previous) => !previous)}
            >
              <Bookmark size={16} />
              {showSavedOnly ? "Show All" : `Saved (${savedIds.size})`}
            </button>
          </div>

          {SECTIONS.map((section) => {
            const Icon = section.icon;
            const items = resultSections[section.key] || [];

            const filteredItems = showSavedOnly
              ? items.filter((item) =>
                  savedIds.has(item.external_id || item.name)
                )
              : items;

            if (filteredItems.length === 0) return null;

            return (
              <section className="sad-section" key={section.key}>
                <div className="sad-section-heading">
                  <div className="sad-section-title">
                    <Icon size={21} />
                    <div>
                      <h2>{section.title}</h2>
                      <p>{section.description}</p>
                    </div>
                  </div>

                  <span className="sad-section-count">
                    {filteredItems.length}
                  </span>
                </div>

                <div className="sad-grid">
                  {filteredItems.map((item, index) => {
                    const extId = item.external_id || `${section.key}-${index}`;

                    return (
                      <ResultCard
                        key={extId}
                        item={item}
                        saved={savedIds.has(item.external_id || item.name)}
                        saving={savingId === (item.external_id || item.name)}
                        onToggleSave={toggleSave}
                      />
                    );
                  })}
                </div>
              </section>
            );
          })}

          {showSavedOnly && visibleCount > 0 && (
            <p className="sad-saved-note">
              Showing saved results from the latest discovery response.
              Saved results from earlier searches are not loaded into these sections.
            </p>
          )}

          {showSavedOnly && visibleCount === 0 && (
            <div className="sad-empty">
              <Bookmark size={32} />
              <h3>No saved results in this search</h3>
              <p>Run a search and save relevant results to view them here.</p>
            </div>
          )}
        </>
      )}

      {!discoveryData && (
        <div className="sad-empty">
          <Search size={32} />
          <h3>{loading ? "Searching applications..." : "Ready for discovery"}</h3>
          <p>
            Select an application or enter a description, then start a discovery
            search to view matching software and industry information.
          </p>
        </div>
      )}

      <button
        type="button"
        className="sad-next-button sad-continue-button"
        onClick={() => onNavigate?.("Feature Comparison")}
      >
        Continue to Feature Comparison <ArrowRight size={18} />
      </button>
    </div>
  );
}

export default SimilarApplicationDiscovery;
