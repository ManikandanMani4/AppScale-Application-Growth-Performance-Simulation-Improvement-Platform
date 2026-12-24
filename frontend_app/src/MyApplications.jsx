
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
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
  FileArchive,
  LoaderCircle,
  CheckCircle2,
  FileCode2,
  Layers,
  Network,
  RefreshCw,
} from "lucide-react";

import {
  getApplications,
  createApplication,
  updateApplication,
  deleteApplication,
  inspectApplicationZip,
} from "./services/api";

import "./MyApplications.css";

const MAX_ZIP_SIZE = 50 * 1024 * 1024;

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
  const [inspecting, setInspecting] = useState(false);

  const [error, setError] = useState("");
  const [successMessage, setSuccessMessage] = useState("");

  const [zipFile, setZipFile] = useState(null);
  const [inspection, setInspection] = useState(null);

  const fileInputRef = useRef(null);

  // --------------------------------------------------
  // LOAD APPLICATIONS
  // --------------------------------------------------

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

  // --------------------------------------------------
  // SEARCH
  // --------------------------------------------------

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

  // --------------------------------------------------
  // RESET FORM
  // --------------------------------------------------

  const resetForm = () => {
    setForm({ ...emptyForm });
    setZipFile(null);
    setInspection(null);
    setError("");
    setSuccessMessage("");

    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  };

  // --------------------------------------------------
  // OPEN ADD FORM
  // --------------------------------------------------

  const openAddForm = () => {
    setEditingId(null);
    resetForm();
    setShowForm(true);
  };

  // --------------------------------------------------
  // OPEN EDIT FORM
  // --------------------------------------------------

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

    setZipFile(null);
    setInspection(null);
    setError("");
    setSuccessMessage("");
    setShowForm(true);
  };

  // --------------------------------------------------
  // FORM INPUT CHANGES
  // --------------------------------------------------

  const handleChange = (event) => {
    const { name, value } = event.target;

    setForm((previous) => ({
      ...previous,
      [name]: value,
    }));
  };

  // --------------------------------------------------
  // ZIP FILE SELECTION
  // --------------------------------------------------

  const handleZipSelection = async (event) => {
    const file = event.target.files?.[0];

    setError("");
    setSuccessMessage("");
    setInspection(null);

    if (!file) {
      setZipFile(null);
      return;
    }

    if (!file.name.toLowerCase().endsWith(".zip")) {
      setError("Please select a valid ZIP project file.");
      setZipFile(null);
      event.target.value = "";
      return;
    }

    if (file.size > MAX_ZIP_SIZE) {
      setError("ZIP file must be smaller than 50 MB.");
      setZipFile(null);
      event.target.value = "";
      return;
    }

    if (file.size === 0) {
      setError("The selected ZIP file is empty.");
      setZipFile(null);
      event.target.value = "";
      return;
    }

    setZipFile(file);

    // Automatically choose ZIP as the application source.
    setForm((previous) => ({
      ...previous,
      sourceType: "ZIP Project",
      sourceValue: file.name,
    }));

    // Automatically inspect the ZIP.
    setInspecting(true);

    try {
      const response = await inspectApplicationZip(file);

      if (!response?.application) {
        throw new Error("The server returned invalid ZIP inspection data.");
      }

      const extracted = response.application;

      setForm((previous) => ({
        ...previous,
        name: extracted.app_name || previous.name,
        type: extracted.app_type || previous.type,
        description: extracted.description || previous.description,
        technologies:
          extracted.technologies || previous.technologies,
        sourceType: "ZIP Project",
        sourceValue: file.name,
      }));

      setInspection(response.analysis || {});

      setSuccessMessage(
        "Project inspected successfully. Review the extracted details before saving."
      );
    } catch (err) {
      setError(
        err.message || "Unable to inspect the uploaded ZIP project."
      );
    } finally {
      setInspecting(false);
    }
  };

  // --------------------------------------------------
  // CREATE / UPDATE APPLICATION
  // --------------------------------------------------

  const handleSubmit = async (event) => {
    event.preventDefault();

    if (!form.name.trim()) {
      setError("Application name is required.");
      return;
    }

    if (form.name.trim().length < 2) {
      setError("Application name must contain at least 2 characters.");
      return;
    }

    if (form.sourceType === "ZIP Project" && !form.sourceValue.trim()) {
      setError("Please upload a ZIP project file.");
      return;
    }

    if (inspecting) {
      setError("Please wait until ZIP inspection is completed.");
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
      setSuccessMessage("");

      if (editingId !== null) {
        await updateApplication(editingId, applicationData);
      } else {
        await createApplication(applicationData);
      }

      await loadApplications();

      setShowForm(false);
      setEditingId(null);
      resetForm();
    } catch (err) {
      setError(err.message || "Unable to save application.");
    } finally {
      setSaving(false);
    }
  };

  // --------------------------------------------------
  // DELETE APPLICATION
  // --------------------------------------------------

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

  // --------------------------------------------------
  // APPLICATION ICON
  // --------------------------------------------------

  const getIcon = (type) => {
    if (type === "Mobile Application") return Smartphone;
    if (type === "Desktop Application") return Monitor;
    return Globe;
  };

  // --------------------------------------------------
  // FORMAT FILE SIZE
  // --------------------------------------------------

  const formatFileSize = (bytes) => {
    if (!bytes) return "0 KB";

    return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
  };

  // --------------------------------------------------
  // RENDER
  // --------------------------------------------------

  return (
    <section className="ma-page">

      {/* PAGE HEADER */}

      <div className="ma-heading">
        <div>
          <div className="ma-eyebrow">
            APPLICATION MANAGEMENT
          </div>

          <h1>My Applications</h1>

          <p>
            Register and organize the applications you want to analyze
            with AppScale.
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

      {/* SUMMARY */}

      <div className="ma-summary">
        <div className="ma-summary-icon">
          <AppWindow size={23} />
        </div>

        <div>
          <span>Total Applications</span>
          <strong>{applications.length}</strong>
        </div>
      </div>

      {/* PAGE ERROR */}

      {error && !showForm && (
        <div className="ma-form-note" role="alert">
          {error}

          <button type="button" onClick={loadApplications}>
            Retry
          </button>
        </div>
      )}

      {/* SEARCH */}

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

      {/* APPLICATION LIST */}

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

      {/* ADD / EDIT MODAL */}

      {showForm && (
        <div
          className="ma-modal-overlay"
          onMouseDown={(event) => {
            if (
              event.target === event.currentTarget &&
              !saving &&
              !inspecting
            ) {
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

            {/* MODAL HEADER */}

            <div className="ma-modal-heading">
              <div>
                <span className="ma-eyebrow">
                  APPLICATION DETAILS
                </span>

                <h2 id="ma-form-title">
                  {editingId !== null
                    ? "Edit Application"
                    : "Register Application"}
                </h2>
              </div>

              <button
                className="ma-close-button"
                type="button"
                disabled={saving || inspecting}
                onClick={() => setShowForm(false)}
                aria-label="Close form"
              >
                <X size={21} />
              </button>
            </div>

            <form onSubmit={handleSubmit}>

              {/* ERROR */}

              {error && (
                <div className="ma-form-note" role="alert">
                  {error}
                </div>
              )}

              {/* SUCCESS */}

              {successMessage && (
                <div
                  className="ma-form-note"
                  role="status"
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: "8px",
                  }}
                >
                  <CheckCircle2 size={17} />
                  {successMessage}
                </div>
              )}

              {/* ZIP UPLOAD */}

              <div
                style={{
                  border: "1px dashed var(--border-color, #cbd5e1)",
                  borderRadius: "12px",
                  padding: "18px",
                  marginBottom: "18px",
                }}
              >
                <div
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: "10px",
                    marginBottom: "12px",
                  }}
                >
                  <FileArchive size={23} />

                  <div>
                    <strong>Upload Project ZIP</strong>

                    <p
                      style={{
                        margin: "3px 0 0",
                        fontSize: "12px",
                        opacity: 0.7,
                      }}
                    >
                      Upload your project to automatically extract
                      application details.
                    </p>
                  </div>
                </div>

                <input
                  ref={fileInputRef}
                  type="file"
                  accept=".zip,application/zip"
                  onChange={handleZipSelection}
                  disabled={saving || inspecting}
                  style={{
                    width: "100%",
                    marginBottom: "10px",
                  }}
                />

                <div
                  style={{
                    fontSize: "12px",
                    opacity: 0.7,
                  }}
                >
                  Maximum ZIP size: 50 MB. Your source code is inspected
                  without executing uploaded files.
                </div>

                {zipFile && (
                  <div
                    style={{
                      display: "flex",
                      alignItems: "center",
                      gap: "8px",
                      marginTop: "12px",
                      padding: "10px",
                      borderRadius: "8px",
                      background: "rgba(59,130,246,0.08)",
                    }}
                  >
                    <FileArchive size={19} />

                    <div style={{ flex: 1, minWidth: 0 }}>
                      <strong
                        style={{
                          display: "block",
                          overflowWrap: "anywhere",
                          fontSize: "13px",
                        }}
                      >
                        {zipFile.name}
                      </strong>

                      <span style={{ fontSize: "11px", opacity: 0.7 }}>
                        {formatFileSize(zipFile.size)}
                      </span>
                    </div>

                    {inspecting ? (
                      <LoaderCircle
                        size={20}
                        className="ma-upload-spinner"
                      />
                    ) : inspection ? (
                      <CheckCircle2
                        size={20}
                        color="#16a34a"
                      />
                    ) : null}
                  </div>
                )}

                {inspecting && (
                  <p style={{ marginTop: "12px", fontSize: "13px" }}>
                    <LoaderCircle
                      size={15}
                      style={{
                        display: "inline-block",
                        verticalAlign: "middle",
                        marginRight: "6px",
                      }}
                    />
                    Extracting and analyzing your project...
                  </p>
                )}

                {inspection && (
                  <div
                    style={{
                      marginTop: "16px",
                      paddingTop: "14px",
                      borderTop: "1px solid var(--border-color, #e2e8f0)",
                    }}
                  >
                    <strong
                      style={{
                        display: "block",
                        marginBottom: "12px",
                        fontSize: "13px",
                      }}
                    >
                      Extracted Project Information
                    </strong>

                    <div
                      style={{
                        display: "grid",
                        gridTemplateColumns: "repeat(2, minmax(0, 1fr))",
                        gap: "10px",
                      }}
                    >
                      <div>
                        <FileCode2 size={17} />
                        <strong style={{ display: "block" }}>
                          {inspection.total_source_files ?? 0}
                        </strong>
                        <span style={{ fontSize: "11px" }}>
                          Source Files
                        </span>
                      </div>

                      <div>
                        <Layers size={17} />
                        <strong style={{ display: "block" }}>
                          {Array.isArray(inspection.features)
                            ? inspection.features.length
                            : 0}
                        </strong>
                        <span style={{ fontSize: "11px" }}>
                          Detected Features
                        </span>
                      </div>

                      <div>
                        <Network size={17} />
                        <strong style={{ display: "block" }}>
                          {Array.isArray(inspection.api_references)
                            ? inspection.api_references.length
                            : 0}
                        </strong>
                        <span style={{ fontSize: "11px" }}>
                          API References
                        </span>
                      </div>

                      <div>
                        <AppWindow size={17} />
                        <strong style={{ display: "block" }}>
                          {Array.isArray(inspection.modules)
                            ? inspection.modules.length
                            : 0}
                        </strong>
                        <span style={{ fontSize: "11px" }}>
                          Modules
                        </span>
                      </div>
                    </div>

                    {inspection.languages &&
                      Object.keys(inspection.languages).length > 0 && (
                        <div style={{ marginTop: "14px" }}>
                          <strong style={{ fontSize: "12px" }}>
                            Detected Languages
                          </strong>

                          <p
                            style={{
                              margin: "5px 0 0",
                              fontSize: "12px",
                              overflowWrap: "anywhere",
                            }}
                          >
                            {Object.entries(inspection.languages)
                              .map(([language, count]) =>
                                `${language} (${count})`
                              )
                              .join(", ")}
                          </p>
                        </div>
                      )}

                    <button
                      type="button"
                      className="ma-cancel-button"
                      disabled={saving || inspecting}
                      onClick={() => fileInputRef.current?.click()}
                      style={{ marginTop: "12px" }}
                    >
                      <RefreshCw
                        size={15}
                        style={{
                          display: "inline-block",
                          verticalAlign: "middle",
                          marginRight: "5px",
                        }}
                      />
                      Replace ZIP File
                    </button>
                  </div>
                )}
              </div>

              {/* APPLICATION NAME */}

              <label>
                Application Name *

                <input
                  name="name"
                  value={form.name}
                  onChange={handleChange}
                  placeholder="Example: Agro Tech"
                  required
                  minLength={2}
                  maxLength={200}
                />
              </label>

              {/* APPLICATION TYPE */}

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
                  <option>API / Backend Service</option>
                  <option>CLI / Developer Tool</option>
                  <option>Data / AI Application</option>
                </select>
              </label>

              {/* DESCRIPTION */}

              <label>
                Description

                <textarea
                  name="description"
                  value={form.description}
                  onChange={handleChange}
                  placeholder="Describe what your application does..."
                  rows={3}
                  maxLength={2000}
                />
              </label>

              {/* TECHNOLOGIES */}

              <label>
                Technologies Used

                <input
                  name="technologies"
                  value={form.technologies}
                  onChange={handleChange}
                  placeholder="React, Python, FastAPI, MySQL"
                  maxLength={500}
                />
              </label>

              {/* SOURCE TYPE */}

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

              {/* SOURCE VALUE */}

              {form.sourceType !== "ZIP Project" && (
                <label>
                  Source URL or Reference

                  <input
                    name="sourceValue"
                    value={form.sourceValue}
                    onChange={handleChange}
                    placeholder={
                      form.sourceType === "Website URL"
                        ? "https://example.com"
                        : "https://github.com/username/repository"
                    }
                    maxLength={500}
                  />
                </label>
              )}

              {form.sourceType === "ZIP Project" && (
                <div className="ma-form-note">
                  ZIP project: {form.sourceValue || "No ZIP selected"}

                  {!inspection && (
                    <p style={{ margin: "6px 0 0" }}>
                      Upload a ZIP file above to inspect and populate
                      project details.
                    </p>
                  )}
                </div>
              )}

              {/* INFORMATION */}

              <div className="ma-form-note">
                Application details are saved through the AppScale
                backend and associated with your logged-in account.
                Review the extracted details before saving.
              </div>

              {/* ACTIONS */}

              <div className="ma-form-actions">
                <button
                  type="button"
                  className="ma-cancel-button"
                  disabled={saving || inspecting}
                  onClick={() => {
                    setShowForm(false);
                    resetForm();
                  }}
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  className="ma-primary-button"
                  disabled={saving || inspecting}
                >
                  {saving ? (
                    <>
                      <LoaderCircle
                        size={17}
                        className="ma-upload-spinner"
                      />
                      Saving...
                    </>
                  ) : inspecting ? (
                    "Inspecting ZIP..."
                  ) : (
                    <>
                      {editingId !== null
                        ? "Save Changes"
                        : "Register Application"}
                    </>
                  )}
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
