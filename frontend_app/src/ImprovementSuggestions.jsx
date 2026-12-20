import { useEffect, useMemo, useState } from "react";
import {
  ArrowRight,
  CheckCircle2,
  Clock,
  Lightbulb,
  RefreshCw,
  Search,
  Sparkles,
  Target,
} from "lucide-react";
import {
  generateRecommendations,
  getApplications,
  getRecommendations,
  updateRecommendationStatus,
} from "./services/api";
import "./ImprovementSuggestions.css";

function ImprovementSuggestions({ onNavigate }) {
  const [applications, setApplications] = useState([]);
  const [selectedAppId, setSelectedAppId] = useState("");
  const [items, setItems] = useState([]);
  const [filter, setFilter] = useState("All");
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    Promise.allSettled([getApplications(), getRecommendations()]).then(
      ([appsRes, recsRes]) => {
        if (!active) return;
        if (appsRes.status === "fulfilled") {
          const apps = Array.isArray(appsRes.value) ? appsRes.value : [];
          setApplications(apps);
          if (apps.length > 0) setSelectedAppId(String(apps[0].id));
        }
        if (recsRes.status === "fulfilled") {
          setItems(recsRes.value.recommendations || []);
        }
      }
    );
    return () => {
      active = false;
    };
  }, []);

  const handleGenerate = async () => {
    setLoading(true);
    setError("");
    try {
      const app = applications.find((a) => String(a.id) === String(selectedAppId));
      const techs = (app?.technologies || "")
        .split(",")
        .map((t) => t.trim())
        .filter(Boolean);
      const res = await generateRecommendations({
        application_id: app ? app.id : null,
        app_name: app?.app_name || "Your Application",
        technologies: techs,
        persist: true,
      });
      setItems(res.recommendations || []);
    } catch (err) {
      setError(err.message || "Unable to generate recommendations.");
    } finally {
      setLoading(false);
    }
  };

  const toggleStatus = async (item) => {
    const nextStatus = item.status === "completed" ? "pending" : "completed";
    if (item.id) {
      try {
        await updateRecommendationStatus(item.id, nextStatus);
      } catch (err) {
        setError(err.message || "Could not update status.");
        return;
      }
    }
    setItems((prev) =>
      prev.map((rec) =>
        (rec.id && rec.id === item.id) || rec.title === item.title
          ? { ...rec, status: nextStatus }
          : rec
      )
    );
  };

  const filtered = useMemo(() => {
    return items.filter((item) => {
      const matchesPriority = filter === "All" || item.priority === filter;
      const q = search.toLowerCase();
      const matchesSearch =
        item.title.toLowerCase().includes(q) ||
        item.category.toLowerCase().includes(q) ||
        item.description.toLowerCase().includes(q);
      return matchesPriority && matchesSearch;
    });
  }, [items, filter, search]);

  const highCount = items.filter((i) => i.priority === "High").length;
  const mediumCount = items.filter((i) => i.priority === "Medium").length;
  const completedCount = items.filter((i) => i.status === "completed").length;

  return (
    <div className="improvement-page">
      <div className="improvement-header">
        <div>
          <span className="improvement-eyebrow">APPSCALE / IMPROVEMENT ENGINE</span>
          <h1>Improvement Suggestions</h1>
          <p>
            Generate prioritized recommendations across performance, security,
            usability, scalability, and maintainability.
          </p>
        </div>

        <button
          type="button"
          className="improvement-refresh"
          onClick={handleGenerate}
          disabled={loading}
        >
          <Sparkles size={16} />
          {loading ? "Generating..." : "Generate Suggestions"}
        </button>
      </div>

      {error && (
        <div className="improvement-disclaimer" role="alert">
          <Lightbulb size={20} />
          <p>{error}</p>
        </div>
      )}

      <div className="improvement-app-select">
        <label htmlFor="improvement-app">Target application</label>
        <select
          id="improvement-app"
          value={selectedAppId}
          onChange={(e) => setSelectedAppId(e.target.value)}
        >
          <option value="">General Workspace</option>
          {applications.map((app) => (
            <option key={app.id} value={String(app.id)}>
              {app.app_name}
            </option>
          ))}
        </select>
      </div>

      <div className="improvement-stats">
        <div className="improvement-stat-card">
          <span>Total Suggestions</span>
          <strong>{items.length}</strong>
          <Lightbulb size={22} />
        </div>
        <div className="improvement-stat-card">
          <span>High Priority</span>
          <strong>{highCount}</strong>
          <Target size={22} />
        </div>
        <div className="improvement-stat-card">
          <span>Medium Priority</span>
          <strong>{mediumCount}</strong>
          <Clock size={22} />
        </div>
        <div className="improvement-stat-card">
          <span>Completed</span>
          <strong>{completedCount}</strong>
          <CheckCircle2 size={22} />
        </div>
      </div>

      <div className="improvement-toolbar">
        <div>
          <h2>Recommended improvements</h2>
          <p>{filtered.length} shown</p>
        </div>
        <div className="improvement-controls">
          <div className="improvement-search">
            <Search size={17} />
            <input
              type="text"
              placeholder="Search suggestions..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
          <select value={filter} onChange={(e) => setFilter(e.target.value)}>
            <option value="All">All priorities</option>
            <option value="High">High priority</option>
            <option value="Medium">Medium priority</option>
            <option value="Low">Low priority</option>
          </select>
          <button
            type="button"
            className="improvement-refresh"
            onClick={() => {
              setFilter("All");
              setSearch("");
            }}
          >
            <RefreshCw size={15} /> Reset
          </button>
        </div>
      </div>

      <div className="improvement-list">
        {filtered.length === 0 ? (
          <div className="improvement-no-results">
            {items.length === 0
              ? 'Click "Generate Suggestions" above to build tailored recommendations from your application profile.'
              : "No suggestions match your search."}
          </div>
        ) : (
          filtered.map((item, idx) => {
            const done = item.status === "completed";
            return (
              <div
                className={`improvement-card ${done ? "is-completed" : ""}`}
                key={item.id || `${idx}-${item.title}`}
              >
                <div className="improvement-card-top">
                  <div className="improvement-icon">
                    <Lightbulb size={22} />
                  </div>
                  <span className={`priority-badge priority-${item.priority.toLowerCase()}`}>
                    {item.priority} Priority
                  </span>
                </div>
                <h3>{item.title}</h3>
                <span className="improvement-category">{item.category}</span>
                <p className="improvement-description">{item.description}</p>
                {item.benefit && (
                  <div className="improvement-benefit">
                    <strong>Expected benefit</strong>
                    <p>{item.benefit}</p>
                  </div>
                )}
                <div className="improvement-card-bottom">
                  <span>
                    Effort: <strong>{item.effort}</strong>
                  </span>
                  <button
                    type="button"
                    className={done ? "completed-button" : "complete-button"}
                    onClick={() => toggleStatus(item)}
                  >
                    {done ? (
                      <>
                        <CheckCircle2 size={16} /> Completed
                      </>
                    ) : (
                      "Mark completed"
                    )}
                  </button>
                </div>
              </div>
            );
          })
        )}
      </div>

      <div className="improvement-footer">
        <div>
          <h3>Ready to forecast scale?</h3>
          <p>Explore user growth and traffic scenarios next.</p>
        </div>
        <button type="button" onClick={() => onNavigate?.("User Growth Prediction")}>
          Continue <ArrowRight size={17} />
        </button>
      </div>
    </div>
  );
}

export default ImprovementSuggestions;
