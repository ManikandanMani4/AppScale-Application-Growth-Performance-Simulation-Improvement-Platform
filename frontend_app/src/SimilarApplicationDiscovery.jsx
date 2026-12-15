
import React, { useMemo, useState } from "react";
import {
  Search,
  Globe,
  Bookmark,
  BookmarkCheck,
  ExternalLink,
  Filter,
  Layers,
  Code,
  ArrowRight,
  Info,
  X
} from "lucide-react";
import "./SimilarApplicationDiscovery.css";

const demoApplications = [
  {
    id: 1,
    name: "AgriConnect",
    category: "Agriculture",
    description:
      "A digital agriculture platform connecting farmers with agricultural information and services.",
    technologies: ["React", "Python", "MySQL"],
    features: ["Farmer Dashboard", "Crop Information", "Market Updates"],
    url: "https://example.com/agriconnect",
    similarity: 92
  },
  {
    id: 2,
    name: "CropWise",
    category: "Agriculture",
    description:
      "An agricultural application providing crop guidance and farming recommendations.",
    technologies: ["Python", "Machine Learning", "React"],
    features: ["Crop Recommendation", "Weather Information", "Disease Detection"],
    url: "https://example.com/cropwise",
    similarity: 86
  },
  {
    id: 3,
    name: "FarmMarket",
    category: "E-Commerce",
    description:
      "A marketplace platform that connects agricultural producers and buyers.",
    technologies: ["Node.js", "MongoDB", "React"],
    features: ["Product Listings", "Buyer Management", "Order Tracking"],
    url: "https://example.com/farmmarket",
    similarity: 74
  },
  {
    id: 4,
    name: "AgroAnalytics",
    category: "Analytics",
    description:
      "An agricultural analytics platform for monitoring farming data and performance.",
    technologies: ["Python", "TensorFlow", "PostgreSQL"],
    features: ["Data Analytics", "Prediction", "Reports"],
    url: "https://example.com/agroanalytics",
    similarity: 69
  },
  {
    id: 5,
    name: "SmartFarm",
    category: "Agriculture",
    description:
      "A smart farming platform that supports digital farm management.",
    technologies: ["Flutter", "Firebase", "Python"],
    features: ["Farm Management", "Weather Updates", "Notifications"],
    url: "https://example.com/smartfarm",
    similarity: 65
  }
];

function SimilarApplicationDiscovery({ onNavigate }) {
  const applications = JSON.parse(
    localStorage.getItem("appscale_applications") || "[]"
  );

  const [selectedApp, setSelectedApp] = useState("");
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("All");
  const [sortBy, setSortBy] = useState("similarity");
  const [savedApps, setSavedApps] = useState(() => {
    try {
      return JSON.parse(
        localStorage.getItem("appscale_saved_discoveries") || "[]"
      );
    } catch {
      return [];
    }
  });
  const [showSavedOnly, setShowSavedOnly] = useState(false);

  const categories = [
    "All",
    ...new Set(demoApplications.map((app) => app.category))
  ];

  const results = useMemo(() => {
    let filtered = demoApplications.filter((app) => {
      const matchesSearch =
        app.name.toLowerCase().includes(search.toLowerCase()) ||
        app.description.toLowerCase().includes(search.toLowerCase()) ||
        app.technologies.some((tech) =>
          tech.toLowerCase().includes(search.toLowerCase())
        );

      const matchesCategory =
        category === "All" || app.category === category;

      const matchesSaved =
        !showSavedOnly || savedApps.includes(app.id);

      return matchesSearch && matchesCategory && matchesSaved;
    });

    if (sortBy === "similarity") {
      filtered.sort((a, b) => b.similarity - a.similarity);
    } else if (sortBy === "name") {
      filtered.sort((a, b) => a.name.localeCompare(b.name));
    }

    return filtered;
  }, [search, category, sortBy, showSavedOnly, savedApps]);

  const toggleSave = (id) => {
    const updated = savedApps.includes(id)
      ? savedApps.filter((item) => item !== id)
      : [...savedApps, id];

    setSavedApps(updated);
    localStorage.setItem(
      "appscale_saved_discoveries",
      JSON.stringify(updated)
    );
  };

  const selectedApplication = applications.find(
    (app) => String(app.id) === String(selectedApp)
  );

  return (
    <div className="sad-page">
      <div className="sad-header">
        <div>
          <span className="sad-eyebrow">APPLICATION INTELLIGENCE</span>
          <h1>Similar Application Discovery</h1>
          <p>
            Explore applications with similar purposes, features and
            technology stacks.
          </p>
        </div>

        <div className="sad-header-icon">
          <Globe size={28} />
        </div>
      </div>

      <div className="sad-notice">
        <Info size={18} />
        <span>
          Demo mode: These are illustrative sample applications and
          similarity scores, not verified live search results.
        </span>
      </div>

      <section className="sad-selector">
        <label>Select your application</label>

        <div className="sad-selector-row">
          <select
            value={selectedApp}
            onChange={(e) => setSelectedApp(e.target.value)}
          >
            <option value="">Choose an application</option>
            {applications.map((app) => (
              <option key={app.id} value={app.id}>
                {app.name}
              </option>
            ))}
          </select>

          {selectedApplication && (
            <div className="sad-selected-info">
              <Layers size={17} />
              <span>{selectedApplication.type || "Application"}</span>
            </div>
          )}
        </div>

        {applications.length === 0 && (
          <p className="sad-helper">
            No applications found. Add an application in My Applications
            before continuing.
          </p>
        )}

        {applications.length > 0 && !selectedApplication && (
          <p className="sad-helper">
            Select an application to begin exploring similar applications.
          </p>
        )}
      </section>

      <div className="sad-toolbar">
        <div className="sad-search">
          <Search size={19} />
          <input
            type="text"
            placeholder="Search applications or technologies..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
          {search && (
            <button onClick={() => setSearch("")} aria-label="Clear search">
              <X size={17} />
            </button>
          )}
        </div>

        <div className="sad-filters">
          <div className="sad-filter">
            <Filter size={16} />
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value)}
            >
              {categories.map((item) => (
                <option key={item} value={item}>
                  {item === "All" ? "All Categories" : item}
                </option>
              ))}
            </select>
          </div>

          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value)}
          >
            <option value="similarity">Highest Similarity</option>
            <option value="name">Application Name</option>
          </select>
        </div>
      </div>

      <div className="sad-results-heading">
        <div>
          <h2>Discovery Results</h2>
          <p>{results.length} applications found</p>
        </div>

        <button
          className={showSavedOnly ? "sad-saved-active" : "sad-saved-button"}
          onClick={() => setShowSavedOnly(!showSavedOnly)}
        >
          <Bookmark size={16} />
          {showSavedOnly ? "Show All" : "Saved Applications"}
        </button>
      </div>

      {results.length === 0 ? (
        <div className="sad-empty">
          <Search size={32} />
          <h3>No applications found</h3>
          <p>Try changing your search or filter settings.</p>
          <button
            onClick={() => {
              setSearch("");
              setCategory("All");
              setShowSavedOnly(false);
            }}
          >
            Clear Filters
          </button>
        </div>
      ) : (
        <div className="sad-grid">
          {results.map((app) => (
            <article className="sad-card" key={app.id}>
              <div className="sad-card-top">
                <div className="sad-app-icon">
                  <Layers size={22} />
                </div>

                <button
                  className="sad-bookmark"
                  onClick={() => toggleSave(app.id)}
                  aria-label={
                    savedApps.includes(app.id)
                      ? "Remove saved application"
                      : "Save application"
                  }
                >
                  {savedApps.includes(app.id) ? (
                    <BookmarkCheck size={20} />
                  ) : (
                    <Bookmark size={20} />
                  )}
                </button>
              </div>

              <div className="sad-app-category">{app.category}</div>
              <h3>{app.name}</h3>
              <p className="sad-description">{app.description}</p>

              <div className="sad-similarity">
                <div className="sad-similarity-label">
                  <span>Demo similarity score</span>
                  <strong>{app.similarity}%</strong>
                </div>
                <div className="sad-progress">
                  <div style={{ width: `${app.similarity}%` }} />
                </div>
              </div>

              <div className="sad-card-section">
                <h4>
                  <Code size={15} /> Technologies
                </h4>
                <div className="sad-tags">
                  {app.technologies.map((tech) => (
                    <span key={tech}>{tech}</span>
                  ))}
                </div>
              </div>

              <div className="sad-card-section">
                <h4>Available features</h4>
                <ul className="sad-feature-list">
                  {app.features.map((feature) => (
                    <li key={feature}>{feature}</li>
                  ))}
                </ul>
              </div>

              <a
                className="sad-website-link"
                href={app.url}
                target="_blank"
                rel="noreferrer"
              >
                Example link <ExternalLink size={15} />
              </a>
            </article>
          ))}
        </div>
      )}

      <div className="sad-footer-note">
        <Info size={17} />
        <p>
          Similarity scores are demonstration values. In the connected
          version, scores will be calculated from application descriptions,
          features and technology information. Public application details
          will be verified before being presented as factual results.
        </p>
      </div>

      <button
        className="sad-next-button"
        onClick={() => onNavigate?.("Feature Comparison")}
      >
        Continue to Feature Comparison <ArrowRight size={18} />
      </button>
    </div>
  );
}

export default SimilarApplicationDiscovery;
