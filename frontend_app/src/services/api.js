
const API_BASE_URL = (
  import.meta.env.VITE_API_BASE_URL || "http://127.0.0.1:8000"
).replace(/\/$/, "");

export const AUTH_CHANGE_EVENT = "appscale:auth-change";

function emitAuthChange() {
  window.dispatchEvent(new Event(AUTH_CHANGE_EVENT));
}

export function getAuthToken() {
  return localStorage.getItem("appscale_token");
}

export function getLoggedInUser() {
  const raw = localStorage.getItem("appscale_user");
  if (!raw) return null;

  try {
    return JSON.parse(raw);
  } catch {
    localStorage.removeItem("appscale_user");
    return null;
  }
}

export function isAuthenticated() {
  return Boolean(getAuthToken());
}

export function logoutUser() {
  localStorage.removeItem("appscale_token");
  localStorage.removeItem("appscale_user");
  sessionStorage.removeItem("appscale_demo_logged_in");
  sessionStorage.removeItem("appscale_demo_email");
  emitAuthChange();
}

export async function apiRequest(endpoint, options = {}) {
  const token = getAuthToken();
  const isFormData = options.body instanceof FormData;

  const headers = {
    ...(isFormData ? {} : { "Content-Type": "application/json" }),
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...options.headers,
  };

  let response;

  try {
    response = await fetch(`${API_BASE_URL}${endpoint}`, {
      ...options,
      headers,
    });
  } catch {
    throw new Error(
      "Unable to reach the AppScale API server. Ensure the backend is running."
    );
  }

  const data = await response.json().catch(() => ({}));

  if (!response.ok) {
    if (response.status === 401 && !endpoint.startsWith("/api/auth/login")) {
      logoutUser();
    }

    throw new Error(
      data.detail || data.message || `Request failed (${response.status})`
    );
  }

  return data;
}

// Health
export function checkBackendHealth() {
  return apiRequest("/health");
}

// Auth
export async function registerUser(userData) {
  const data = await apiRequest("/api/auth/register", {
    method: "POST",
    body: JSON.stringify(userData),
  });

  if (data.access_token) {
    localStorage.setItem("appscale_token", data.access_token);

    if (data.user) {
      localStorage.setItem("appscale_user", JSON.stringify(data.user));
    }

    emitAuthChange();
  }

  return data;
}

export async function loginUser(credentials) {
  const data = await apiRequest("/api/auth/login", {
    method: "POST",
    body: JSON.stringify(credentials),
  });

  localStorage.setItem("appscale_token", data.access_token);
  localStorage.setItem("appscale_user", JSON.stringify(data.user));
  emitAuthChange();

  return data;
}

export function fetchCurrentUser() {
  return apiRequest("/api/auth/me");
}

// Applications
export function getApplications() {
  return apiRequest("/api/applications/");
}

export function createApplication(application) {
  return apiRequest("/api/applications/", {
    method: "POST",
    body: JSON.stringify(application),
  });
}

export function updateApplication(id, application) {
  return apiRequest(`/api/applications/${id}`, {
    method: "PUT",
    body: JSON.stringify(application),
  });
}

export function deleteApplication(id) {
  return apiRequest(`/api/applications/${id}`, {
    method: "DELETE",
  });
}

// Inspect ZIP before creating or updating an application
export function inspectApplicationZip(file) {
  const formData = new FormData();
  formData.append("file", file);

  return apiRequest("/api/applications/inspect-zip", {
    method: "POST",
    body: formData,
  });
}

// Analysis
export function uploadProjectForAnalysis(file, applicationId = null) {
  const formData = new FormData();
  formData.append("file", file);

  if (applicationId !== null && applicationId !== "") {
    formData.append("application_id", String(applicationId));
  }

  return apiRequest("/api/analysis/upload", {
    method: "POST",
    body: formData,
  });
}

export function analyzeGitHubRepo(repoUrl, applicationId = null) {
  return apiRequest("/api/analysis/github", {
    method: "POST",
    body: JSON.stringify({
      repo_url: repoUrl,
      application_id: applicationId || null,
    }),
  });
}

export function analyzeWebsiteUrl(url, applicationId = null) {
  return apiRequest("/api/analysis/website", {
    method: "POST",
    body: JSON.stringify({
      url,
      application_id: applicationId || null,
    }),
  });
}

export function analyzeApplicationMetadata(payload) {
  return apiRequest("/api/analysis/metadata", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export function getAnalysisHistory() {
  return apiRequest("/api/analysis/history");
}

// Discovery
export function discoverSimilarApps(payload) {
  return apiRequest("/api/discovery/search", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export function getSavedDiscoveries() {
  return apiRequest("/api/discovery/saved");
}

export function saveDiscovery(payload) {
  return apiRequest("/api/discovery/saved", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export function removeSavedDiscovery(externalId) {
  return apiRequest(`/api/discovery/saved/${encodeURIComponent(externalId)}`, {
    method: "DELETE",
  });
}

// Comparison
export function compareFeatures(payload) {
  return apiRequest("/api/comparison/compare", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export function getComparisonHistory() {
  return apiRequest("/api/comparison/history");
}

// Recommendations
export function generateRecommendations(payload) {
  return apiRequest("/api/recommendations/generate", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export function getRecommendations(applicationId = null) {
  const query = applicationId
    ? `?application_id=${encodeURIComponent(applicationId)}`
    : "";

  return apiRequest(`/api/recommendations/${query}`);
}

export function updateRecommendationStatus(id, status) {
  return apiRequest(`/api/recommendations/${id}/status`, {
    method: "PATCH",
    body: JSON.stringify({ status }),
  });
}

// Simulations
export function runGrowthSimulation(payload) {
  return apiRequest("/api/simulation/growth", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export function runTrafficSimulation(payload) {
  return apiRequest("/api/simulation/traffic", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export function runCapacitySimulation(payload) {
  return apiRequest("/api/simulation/capacity", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export function runPerformanceSimulation(payload) {
  return apiRequest("/api/simulation/performance", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export function runCostSimulation(payload) {
  return apiRequest("/api/simulation/cost", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export function runScenarioComparison(payload) {
  return apiRequest("/api/simulation/scenarios", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export function runAutoscalingSimulation(payload) {
  return apiRequest("/api/simulation/autoscaling", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export function runFailureSimulation(payload) {
  return apiRequest("/api/simulation/failure", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export function getSimulationHistory(simulationType = "") {
  const query = simulationType
    ? `?simulation_type=${encodeURIComponent(simulationType)}`
    : "";

  return apiRequest(`/api/simulation/history${query}`);
}

// Monitoring
export function recordMonitoringMetric(payload) {
  return apiRequest("/api/monitoring/metrics", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export function getMonitoringMetrics(applicationId) {
  return apiRequest(
    `/api/monitoring/metrics/${encodeURIComponent(applicationId)}`
  );
}

// Reports
export function generateReport(payload) {
  return apiRequest("/api/reports/generate", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export function getReports() {
  return apiRequest("/api/reports/");
}

export function getReportDownloadUrl(reportId, format = "json") {
  return `${API_BASE_URL}/api/reports/${encodeURIComponent(reportId)}/download?format=${encodeURIComponent(format)}`;
}
