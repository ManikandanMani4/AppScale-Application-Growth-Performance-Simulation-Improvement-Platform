
import React, { useEffect, useState } from "react";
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
import "./MyApplications.css";

const STORAGE_KEY = "appscale_applications";

const emptyForm = {
  name: "",
  type: "Web Application",
  description: "",
  technologies: "",
  sourceType: "Website URL",
  sourceValue: "",
};

function MyApplications() {
  const [applications, setApplications] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem(STORAGE_KEY)) || [];
    } catch {
      return [];
    }
  });

  const [search, setSearch] = useState("");
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(emptyForm);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(applications));
  }, [applications]);

  const filteredApplications = applications.filter((app) => {
    const query = search.toLowerCase();

    return (
      app.name.toLowerCase().includes(query) ||
      app.type.toLowerCase().includes(query) ||
      app.technologies.toLowerCase().includes(query)
    );
  });

  const openAddForm = () => {
    setEditingId(null);
    setForm(emptyForm);
    setShowForm(true);
  };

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
    setShowForm(true);
  };

  const handleChange = (event) => {
    const { name, value } = event.target;
    setForm((previous) => ({ ...previous, [name]: value }));
  };

  const handleSubmit = (event) => {
    event.preventDefault();

    const applicationData = {
      ...form,
      name: form.name.trim(),
      id: editingId || crypto.randomUUID(),
      createdAt: editingId
        ? applications.find((app) => app.id === editingId)?.createdAt
        : new Date().toISOString(),
    };

    if (editingId) {
      setApplications((previous) =>
        previous.map((app) =>
          app.id === editingId ? applicationData : app
        )
      );
    } else {
      setApplications((previous) => [applicationData, ...previous]);
    }

    setShowForm(false);
    setEditingId(null);
    setForm(emptyForm);
  };

  const handleDelete = (id) => {
    const confirmed = window.confirm(
      "Are you sure you want to delete this application?"
    );

    if (confirmed) {
      setApplications((previous) =>
        previous.filter((app) => app.id !== id)
      );
    }
  };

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

        <button className="ma-primary-button" onClick={openAddForm}>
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
          {filteredApplications.length === 1 ? "application" : "applications"}
        </span>
      </div>

      {filteredApplications.length > 0 ? (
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
                  <p>
                    {app.technologies || "Not specified"}
                  </p>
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
            {search ? "No matching applications" : "No applications added yet"}
          </h3>

          <p>
            {search
              ? "Try searching with another application name or technology."
              : "Register your first application to begin managing it in AppScale."}
          </p>

          {!search && (
            <button className="ma-primary-button" onClick={openAddForm}>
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
            if (event.target === event.currentTarget) {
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
                  {editingId ? "Edit Application" : "Register Application"}
                </h2>
              </div>

              <button
                className="ma-close-button"
                type="button"
                onClick={() => setShowForm(false)}
                aria-label="Close form"
              >
                <X size={21} />
              </button>
            </div>

            <form onSubmit={handleSubmit}>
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
                This first version stores application details in this browser.
                Actual ZIP uploads and GitHub connection will be implemented
                later.
              </div>

              <div className="ma-form-actions">
                <button
                  type="button"
                  className="ma-cancel-button"
                  onClick={() => setShowForm(false)}
                >
                  Cancel
                </button>

                <button type="submit" className="ma-primary-button">
                  {editingId ? "Save Changes" : "Register Application"}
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
    