
import { useCallback, useEffect, useMemo, useState } from "react";
import {
  Plus,
  Search,
  AppWindow,
  Globe,
  Smartphone,
  Monitor,
  Pencil,
  Trash2,
  X,
  FolderOpen,
  ExternalLink,
} from "lucide-react";

import {
  getApplications,
  createApplication,
  updateApplication,
  deleteApplication,
} from "./services/api";

import "./MyApplications.css";

const emptyForm = {
  name: "",
  type: "Web Application",
  description: "",
  technologies: "",
  sourceType: "Website URL",
  sourceValue: "",
};

function normalizeApplication(app) {
  return {
    id: app.id,
    name: app.app_name ?? app.name ?? "",
    type: app.app_type ?? app.type ?? "Web Application",
    description: app.description ?? "",
    technologies: app.technologies ?? "",
    sourceType: app.source_type ?? app.sourceType ?? "Website URL",
    sourceValue: app.source_value ?? app.sourceValue ?? "",
    createdAt: app.created_at ?? app.createdAt ?? null,
  };
}

function MyApplications() {
  const [applications, setApplications] = useState([]);
  const [search, setSearch] = useState("");

  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(emptyForm);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  // Load applications from FastAPI
  const loadApplications = useCallback(async () => {
    try {
      const response = await getApplications();

      const records = Array.isArray(response)
        ? response
        : Array.isArray(response?.applications)
          ? response.applications
          : [];

      setApplications(records.map(normalizeApplication));
      setError("");
    } catch (err) {
      setError(err.message || "Unable to load applications.");
    } finally {
      setLoading(false);
    }
  }, []);

  // Initial application loading
useEffect(() => {
  let cancelled = false;

  const fetchInitialApplications = async () => {
    try {
      const response = await getApplications();

      if (cancelled) return;

      const records = Array.isArray(response)
        ? response
        : Array.isArray(response?.applications)
          ? response.applications
          : [];

      setApplications(records.map(normalizeApplication));
      setError("");
    } catch (err) {
      if (!cancelled) {
        setError(err.message || "Unable to load applications.");
      }
    } finally {
      if (!cancelled) {
        setLoading(false);
      }
    }
  };

  fetchInitialApplications();

  return () => {
    cancelled = true;
  };
}, []);

  // Search applications
  const filteredApplications = useMemo(() => {
    const query = search.toLowerCase().trim();

    return applications.filter((app) => {
      return (
        app.name.toLowerCase().includes(query) ||
        app.type.toLowerCase().includes(query) ||
        app.technologies.toLowerCase().includes(query)
      );
    });
  }, [applications, search]);

  // Open add application form
  const openAddForm = () => {
    setEditingId(null);
    setForm(emptyForm);
    setError("");
    setShowForm(true);
  };

  // Open edit application form
  const openEditForm = (app) => {
    setEditingId(app.id);

    setForm({
      name: app.name,
      type: app.type,
      description: app.description,
      technologies: app.technologies,
      sourceType: app.sourceType,
      sourceValue: app.sourceValue,
    });

    setError("");
    setShowForm(true);
  };

  // Handle form changes
  const handleChange = (event) => {
    const { name, value } = event.target;

    setForm((previous) => ({
      ...previous,
      [name]: value,
    }));
  };

  // Create or update application through FastAPI
  const handleSubmit = async (event) => {
    event.preventDefault();

    if (!form.name.trim()) {
      setError("Application name is required.");
      return;
    }

    const applicationData = {
      app_name: form.name.trim(),
      app_type: form.type,
      description: form.description.trim(),
      technologies: form.technologies.trim(),
      source_type: form.sourceType,
      source_value: form.sourceValue.trim(),
    };

    try {
      setSaving(true);
      setError("");

      if (editingId !== null) {
        await updateApplication(editingId, applicationData);
      } else {
        await createApplication(applicationData);
      }

      await loadApplications();

      setShowForm(false);
      setEditingId(null);
      setForm(emptyForm);
    } catch (err) {
      setError(err.message || "Unable to save application.");
    } finally {
      setSaving(false);
    }
  };

  // Delete application through FastAPI
  const handleDelete = async (id) => {
    const confirmed = window.confirm(
      "Are you sure you want to delete this application?"
    );

    if (!confirmed) return;

    try {
      setError("");

      await deleteApplication(id);

      setApplications((previous) =>
        previous.filter((app) => app.id !== id)
      );
    } catch (err) {
      setError(err.message || "Unable to delete application.");
    }
  };

  // Select application icon
  const getIcon = (type) => {
    if (type === "Mobile Application") return Smartphone;
    if (type === "Desktop Application") return Monitor;
    return Globe;
  };

  return (
    <section className="ma-page">
      <div className="ma-heading">
        <div>
          <div className="ma-eyebrow">APPLICATION MANAGEMENT</div>
          <h1>My Applications</h1>
          <p>
            Register and organize the applications you want to analyze with
            AppScale.
          </p>
        </div>

        <button
          className="ma-primary-button"
          onClick={openAddForm}
          type="button"
        >
          <Plus size={19} />
          Add Application
        </button>
      </div>

      <div className="ma-summary">
        <div className="ma-summary-icon">
          <AppWindow size={23} />
        </div>

        <div>
          <span>Total Applications</span>
          <strong>{applications.length}</strong>
        </div>
      </div>

      {error && !showForm && (
        <div className="ma-form-note" role="alert">
          {error}
          <button type="button" onClick={loadApplications}>
            Retry
          </button>
        </div>
      )}

      <div className="ma-toolbar">
        <div className="ma-search">
          <Search size={19} />
          <input
            type="text"
            placeholder="Search applications..."
            value={search}
            onChange={(event) => setSearch(event.target.value)}
          />
        </div>

        <span className="ma-result-count">
          {filteredApplications.length}{" "}
          {filteredApplications.length === 1
            ? "application"
            : "applications"}
        </span>
      </div>

      {loading ? (
        <div className="ma-empty">
          <h3>Loading applications...</h3>
          <p>Fetching your applications from the AppScale server.</p>
        </div>
      ) : filteredApplications.length > 0 ? (
        <div className="ma-grid">
          {filteredApplications.map((app) => {
            const Icon = getIcon(app.type);

            return (
              <article className="ma-card" key={app.id}>
                <div className="ma-card-top">
                  <div className="ma-app-icon">
                    <Icon size={24} />
                  </div>

                  <div className="ma-card-actions">
                    <button
                      type="button"
                      title="Edit application"
                      onClick={() => openEditForm(app)}
                    >
                      <Pencil size={17} />
                    </button>

                    <button
                      type="button"
                      title="Delete application"
                      onClick={() => handleDelete(app.id)}
                    >
                      <Trash2 size={17} />
                    </button>
                  </div>
                </div>

                <h3>{app.name}</h3>

                <span className="ma-type">{app.type}</span>

                <p className="ma-description">
                  {app.description || "No description provided."}
                </p>

                <div className="ma-technologies">
                  <span>TECHNOLOGIES</span>
                  <p>{app.technologies || "Not specified"}</p>
                </div>

                <div className="ma-card-footer">
                  <span>{app.sourceType}</span>

                  {app.sourceValue && (
                    <a
                      href={
                        app.sourceType === "Website URL" &&
                        /^https?:\/\//i.test(app.sourceValue)
                          ? app.sourceValue
                          : undefined
                      }
                      target="_blank"
                      rel="noreferrer"
                      onClick={(event) => {
                        if (
                          app.sourceType !== "Website URL" ||
                          !/^https?:\/\//i.test(app.sourceValue)
                        ) {
                          event.preventDefault();
                        }
                      }}
                      title={app.sourceValue}
                    >
                      <ExternalLink size={15} />
                      View source
                    </a>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      ) : (
        <div className="ma-empty">
          <div className="ma-empty-icon">
            <FolderOpen size={32} />
          </div>

          <h3>
            {search
              ? "No matching applications"
              : "No applications added yet"}
          </h3>

          <p>
            {search
              ? "Try searching with another application name or technology."
              : "Register your first application to begin managing it in AppScale."}
          </p>

          {!search && (
            <button
              className="ma-primary-button"
              onClick={openAddForm}
              type="button"
            >
              <Plus size={18} />
              Register Application
            </button>
          )}
        </div>
      )}

      {showForm && (
        <div
          className="ma-modal-overlay"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget && !saving) {
              setShowForm(false);
            }
          }}
        >
          <div
            className="ma-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="ma-form-title"
          >
            <div className="ma-modal-heading">
              <div>
                <span className="ma-eyebrow">APPLICATION DETAILS</span>

                <h2 id="ma-form-title">
                  {editingId !== null
                    ? "Edit Application"
                    : "Register Application"}
                </h2>
              </div>

              <button
                className="ma-close-button"
                type="button"
                disabled={saving}
                onClick={() => setShowForm(false)}
                aria-label="Close form"
              >
                <X size={21} />
              </button>
            </div>

            <form onSubmit={handleSubmit}>
              {error && (
                <div className="ma-form-note" role="alert">
                  {error}
                </div>
              )}

              <label>
                Application Name *
                <input
                  name="name"
                  value={form.name}
                  onChange={handleChange}
                  placeholder="Example: Agro Tech"
                  required
                  maxLength={80}
                />
              </label>

              <label>
                Application Type
                <select
                  name="type"
                  value={form.type}
                  onChange={handleChange}
                >
                  <option>Web Application</option>
                  <option>Mobile Application</option>
                  <option>Desktop Application</option>
                </select>
              </label>

              <label>
                Description
                <textarea
                  name="description"
                  value={form.description}
                  onChange={handleChange}
                  placeholder="Describe what your application does..."
                  rows={3}
                  maxLength={500}
                />
              </label>

              <label>
                Technologies Used
                <input
                  name="technologies"
                  value={form.technologies}
                  onChange={handleChange}
                  placeholder="React, Python, FastAPI, MySQL"
                />
              </label>

              <label>
                Application Source
                <select
                  name="sourceType"
                  value={form.sourceType}
                  onChange={handleChange}
                >
                  <option>Website URL</option>
                  <option>GitHub Repository</option>
                  <option>ZIP Project</option>
                </select>
              </label>

              <label>
                Source URL or Reference
                <input
                  name="sourceValue"
                  value={form.sourceValue}
                  onChange={handleChange}
                  placeholder={
                    form.sourceType === "Website URL"
                      ? "https://example.com"
                      : form.sourceType === "GitHub Repository"
                        ? "https://github.com/username/repository"
                        : "Enter a ZIP file reference for now"
                  }
                />
              </label>

              <div className="ma-form-note">
                Application details are saved through the AppScale backend
                and associated with your logged-in account. Actual ZIP
                uploads and GitHub integration will be implemented later.
              </div>

              <div className="ma-form-actions">
                <button
                  type="button"
                  className="ma-cancel-button"
                  disabled={saving}
                  onClick={() => setShowForm(false)}
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  className="ma-primary-button"
                  disabled={saving}
                >
                  {saving
                    ? "Saving..."
                    : editingId !== null
                      ? "Save Changes"
                      : "Register Application"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </section>
  );
}

export default MyApplications;
