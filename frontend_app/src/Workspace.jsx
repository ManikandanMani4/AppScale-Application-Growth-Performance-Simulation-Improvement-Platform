import { useEffect, useRef, useState } from "react";
import "./Settings.css";
import {
  Activity,
  AppWindow,
  ArrowRight,
  ArrowUpRight,
  BarChart3,
  Bell,
  Calculator,
  ChartNoAxesCombined,
  ChevronRight,
  ChevronDown,
  FileText,
  FolderOpen,
  Gauge,
  GitCompare,
  Globe,
  History,
  LayoutDashboard,
  Lightbulb,
  LogOut,
  Menu,
  Plus,
  Radio,
  Scaling,
  Server,
  Settings,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  TrendingUp,
  UserRound,
  X,
} from "lucide-react";

import ApplicationAnalysis from "./ApplicationAnalysis";
import AutoScalingSimulation from "./AutoScalingSimulation";
import CostEstimation from "./CostEstimation";
import FailureSimulation from "./FailureSimulation";
import FeatureComparison from "./FeatureComparison";
import HistoryAnalysis from "./HistoryAnalysis";
import ImprovementSuggestions from "./ImprovementSuggestions";
import LiveMonitoring from "./LiveMonitoring";
import MyApplications from "./MyApplications";
import PerformanceAnalysis from "./PerformanceAnalysis";
import ReportsAndAnalytics from "./ReportsAndAnalytics";
import ScenarioComparison from "./ScenarioComparison";
import ServerCapacityPlanning from "./ServerCapacityPlanning";
import SimilarApplicationDiscovery from "./SimilarApplicationDiscovery";
import TrafficPrediction from "./TrafficPrediction";
import UserGrowthPrediction from "./UserGrowthPrediction";
import { getApplications, getLoggedInUser } from "./services/api";
import "./Workspace.css";

const menuItems = [
  { name: "Dashboard", icon: LayoutDashboard },
  { name: "My Applications", icon: AppWindow },
  { name: "Application Analysis", icon: ChartNoAxesCombined },
  { name: "Similar Application Discovery", icon: Globe },
  { name: "Feature Comparison", icon: GitCompare },
  { name: "Improvement Suggestions", icon: Lightbulb },
  { name: "User Growth Prediction", icon: TrendingUp },
  { name: "Traffic Prediction", icon: Activity },
  { name: "Server Capacity Planning", icon: Server },
  { name: "Performance Analysis", icon: Gauge },
  { name: "Cost Estimation", icon: Calculator },
  { name: "Scenario Comparison", icon: BarChart3 },
  { name: "History Analysis", icon: History },
  { name: "Live Monitoring", icon: Radio },
  { name: "Auto-Scaling Simulation", icon: Scaling },
  { name: "Failure Simulation", icon: ShieldAlert },
  { name: "Reports", icon: FileText },
];

function Workspace({ onExit, backendStatus = "checking" }) {
  const [active, setActive] = useState("Dashboard");
  const [menuOpen, setMenuOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const profileRef = useRef(null);

  const currentUser = getLoggedInUser();
  const displayName = currentUser?.full_name || currentUser?.email || "Developer";
  const initial = displayName.trim().charAt(0).toUpperCase() || "A";

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (profileRef.current && !profileRef.current.contains(event.target)) {
        setProfileOpen(false);
      }
    };

    const handleEscape = (event) => {
      if (event.key === "Escape") setProfileOpen(false);
    };

    document.addEventListener("mousedown", handleClickOutside);
    document.addEventListener("keydown", handleEscape);

    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("keydown", handleEscape);
    };
  }, []);

  const changePage = (page) => {
    setActive(page);
    setMenuOpen(false);
    setProfileOpen(false);
  };

  const handleLogout = () => {
    setProfileOpen(false);
    onExit?.();
  };

  const statusLabel =
    backendStatus === "connected"
      ? "API & DB Connected"
      : backendStatus === "degraded"
        ? "API Online (DB Offline)"
        : backendStatus === "disconnected"
          ? "Backend Offline"
          : "Checking API...";

  return (
    <div className="ws-app">
      <style>{`
        .ws-header { position: relative; z-index: 20; overflow: visible; }
        .ws-header-right { overflow: visible; }
        .ws-profile-wrapper { position: relative; z-index: 1000; }
        .ws-profile-trigger { cursor: pointer; border: none; display: flex; align-items: center; justify-content: center; gap: 6px; }
        .ws-profile-trigger:hover, .ws-profile-trigger.ws-avatar-active { background: #e1eaff; }
        .ws-profile-chevron { transition: transform .2s ease; }
        .ws-profile-chevron-open { transform: rotate(180deg); }
        .ws-profile-dropdown { position: absolute; top: calc(100% + 12px); right: 0; width: 250px; max-width: calc(100vw - 24px); padding: 10px; background: #fff; border: 1px solid #e8edf4; border-radius: 14px; box-shadow: 0 12px 35px rgba(20,35,60,.15); z-index: 9999; animation: wsProfileIn .2s ease; }
        .ws-profile-user { display: flex; align-items: center; gap: 12px; padding: 10px; }
        .ws-dropdown-avatar { width: 40px; height: 40px; flex: 0 0 40px; border-radius: 50%; display: flex; align-items: center; justify-content: center; background: #eaf0ff; color: #3268c8; font-weight: 700; }
        .ws-profile-user-info { display: flex; flex-direction: column; gap: 4px; min-width: 0; }
        .ws-profile-user-info strong { color: #202938; font-size: 13px; overflow-wrap: anywhere; }
        .ws-profile-user-info span { color: #8490a3; font-size: 11px; }
        .ws-profile-divider { height: 1px; background: #edf0f5; margin: 7px 0; }
        .ws-profile-dropdown > button { width: 100%; display: flex; align-items: center; gap: 11px; padding: 11px 10px; border: 0; border-radius: 8px; background: transparent; color: #475569; font-size: 13px; text-align: left; cursor: pointer; }
        .ws-profile-dropdown > button:hover { background: #f3f6fb; color: #2563eb; }
        .ws-profile-dropdown > .ws-profile-logout { color: #dc4545; }
        .ws-profile-dropdown > .ws-profile-logout:hover { background: #fff1f1; color: #dc2626; }
        @keyframes wsProfileIn { from { opacity: 0; transform: translateY(-7px); } to { opacity: 1; transform: translateY(0); } }
      `}</style>
      {menuOpen && (
        <button
          type="button"
          className="ws-mobile-overlay"
          aria-label="Close navigation"
          onClick={() => setMenuOpen(false)}
        />
      )}

      <aside className={`ws-sidebar ${menuOpen ? "ws-sidebar-open" : ""}`}>
        <div className="ws-brand">
          <div className="ws-brand-mark">A</div>
          <div className="ws-brand-copy">
            <strong>AppScale</strong>
            <span>APPLICATION INTELLIGENCE</span>
          </div>
          <button
            type="button"
            className="ws-close-menu"
            onClick={() => setMenuOpen(false)}
            aria-label="Close menu"
          >
            <X size={21} />
          </button>
        </div>

        <div className="ws-sidebar-divider" />
        <div className="ws-menu-label">MAIN MENU</div>

        <nav className="ws-navigation">
          {menuItems.map((item) => {
            const Icon = item.icon;
            return (
              <button
                type="button"
                key={item.name}
                className={`ws-nav-item ${active === item.name ? "active" : ""}`}
                onClick={() => changePage(item.name)}
              >
                <Icon size={19} />
                <span>{item.name}</span>
                {active === item.name && <span className="ws-active-dot" />}
              </button>
            );
          })}
        </nav>

        <div className="ws-sidebar-bottom">
          <div className="ws-menu-label">ACCOUNT</div>
          <button
            type="button"
            className={`ws-nav-item ${active === "Settings" ? "active" : ""}`}
            onClick={() => changePage("Settings")}
          >
            <Settings size={19} />
            <span>Settings</span>
          </button>
          <button
            type="button"
            className="ws-nav-item"
            onClick={onExit}
          >
            <LogOut size={19} />
            <span>Sign Out</span>
          </button>

          <div className="ws-sidebar-divider ws-bottom-divider" />

          <div className="ws-version-card">
            <div className="ws-version-icon">
              <Server size={20} />
            </div>
            <div>
              <strong>AppScale Platform</strong>
              <span>Version 1.0</span>
            </div>
          </div>

          <div className="ws-copyright">© 2026 AppScale</div>
        </div>
      </aside>

      <main className="ws-main">
        <header className="ws-header">
          <div className="ws-header-left">
            <button
              type="button"
              className="ws-menu-toggle"
              onClick={() => setMenuOpen(true)}
              aria-label="Open navigation"
            >
              <Menu size={22} />
            </button>
            <span className="ws-breadcrumb-muted">Workspace</span>
            <ChevronRight size={16} className="ws-breadcrumb-arrow" />
            <strong>{active}</strong>
          </div>

          <div className="ws-header-right">
            <div className="ws-environment" title="Backend connection status">
              <span
                style={{
                  background:
                    backendStatus === "connected"
                      ? "#16a34a"
                      : backendStatus === "degraded"
                        ? "#f59e0b"
                        : "#ef4444",
                }}
              />
              {statusLabel}
            </div>
            <button
              type="button"
              className="ws-header-icon"
              aria-label="Notifications"
              onClick={() => changePage("Live Monitoring")}
            >
              <Bell size={19} />
            </button>
            <div className="ws-profile-wrapper" ref={profileRef}>
              <button
                type="button"
                className={`ws-avatar ws-profile-trigger ${profileOpen ? "ws-avatar-active" : ""}`}
                title={displayName}
                onClick={() => setProfileOpen((previous) => !previous)}
                aria-label="Open profile menu"
                aria-expanded={profileOpen}
                aria-haspopup="menu"
              >
                <span>{initial}</span>
                <ChevronDown
                  size={14}
                  className={`ws-profile-chevron ${profileOpen ? "ws-profile-chevron-open" : ""}`}
                />
              </button>

              {profileOpen && (
                <div className="ws-profile-dropdown" role="menu">
                  <div className="ws-profile-user">
                    <div className="ws-dropdown-avatar">{initial}</div>
                    <div className="ws-profile-user-info">
                      <strong>{displayName}</strong>
                      <span>Administrator</span>
                    </div>
                  </div>

                  <div className="ws-profile-divider" />

                  <button type="button" role="menuitem" onClick={() => changePage("Settings")}>
                    <UserRound size={17} />
                    <span>My Profile</span>
                  </button>
                  <button type="button" role="menuitem" onClick={() => changePage("Settings")}>
                    <Settings size={17} />
                    <span>Account Settings</span>
                  </button>
                  <button type="button" role="menuitem" onClick={() => changePage("Settings")}>
                    <ShieldCheck size={17} />
                    <span>Security</span>
                  </button>

                  <div className="ws-profile-divider" />

                  <button
                    type="button"
                    role="menuitem"
                    className="ws-profile-logout"
                    onClick={handleLogout}
                  >
                    <LogOut size={17} />
                    <span>Sign Out</span>
                  </button>
                </div>
              )}
            </div>
          </div>
        </header>

        <div className="ws-content">
          {active === "Dashboard" ? (
            <Dashboard
              changePage={changePage}
              displayName={displayName}
            />
          ) : active === "My Applications" ? (
            <MyApplications />
          ) : active === "Application Analysis" ? (
            <ApplicationAnalysis onNavigate={changePage} />
          ) : active === "Similar Application Discovery" ? (
            <SimilarApplicationDiscovery onNavigate={changePage} />
          ) : active === "Feature Comparison" ? (
            <FeatureComparison onNavigate={changePage} />
          ) : active === "Improvement Suggestions" ? (
            <ImprovementSuggestions onNavigate={changePage} />
          ) : active === "User Growth Prediction" ? (
            <UserGrowthPrediction onNavigate={changePage} />
          ) : active === "Traffic Prediction" ? (
            <TrafficPrediction onNavigate={changePage} />
          ) : active === "Server Capacity Planning" ? (
            <ServerCapacityPlanning onNavigate={changePage} />
          ) : active === "Performance Analysis" ? (
            <PerformanceAnalysis onNavigate={changePage} />
          ) : active === "Cost Estimation" ? (
            <CostEstimation onNavigate={changePage} />
          ) : active === "Scenario Comparison" ? (
            <ScenarioComparison onNavigate={changePage} />
          ) : active === "History Analysis" ? (
            <HistoryAnalysis onNavigate={changePage} />
          ) : active === "Live Monitoring" ? (
            <LiveMonitoring onNavigate={changePage} />
          ) : active === "Auto-Scaling Simulation" ? (
            <AutoScalingSimulation onNavigate={changePage} />
          ) : active === "Failure Simulation" ? (
            <FailureSimulation onNavigate={changePage} />
          ) : active === "Reports" ? (
            <ReportsAndAnalytics onNavigate={changePage} />
          ) : (
            <SettingsView
              currentUser={currentUser}
              backendStatus={statusLabel}
              onExit={onExit}
            />
          )}
        </div>
      </main>
    </div>
  );
}

function Dashboard({ changePage, displayName }) {
  const [appCount, setAppCount] = useState(null);

  useEffect(() => {
    let active = true;
    getApplications()
      .then((res) => {
        if (!active) return;
        const rows = Array.isArray(res)
  ? res
  : Array.isArray(res?.applications)
    ? res.applications
    : [];

setAppCount(rows.length);
      })
      .catch(() => {
        if (active) setAppCount(null);
      });
    return () => {
      active = false;
    };
  }, []);

  const quickLinks = [
    {
      title: "My Applications",
      description: "Register and manage your applications.",
      icon: AppWindow,
      color: "blue",
      action: () => changePage("My Applications"),
    },
    {
      title: "Application Analysis",
      description: "Inspect ZIP archives, GitHub repos, or websites.",
      icon: ChartNoAxesCombined,
      color: "purple",
      action: () => changePage("Application Analysis"),
    },
    {
      title: "Reports",
      description: "Generate and download analysis & simulation reports.",
      icon: FileText,
      color: "orange",
      action: () => changePage("Reports"),
    },
  ];

  return (
    <>
      <section className="ws-welcome-heading">
        <div>
          <div className="ws-eyebrow">
            <Sparkles size={17} />
            APPLICATION INTELLIGENCE PLATFORM
          </div>
          <h1>
            Welcome back, {displayName}
            <span>.</span>
          </h1>
          <p>
            Predict Growth. Simulate Performance. Improve Applications.
          </p>
        </div>

        <button
          type="button"
          className="ws-primary-button"
          onClick={() => changePage("My Applications")}
        >
          <Plus size={20} />
          Add Application
        </button>
      </section>

      <section className="ws-hero-card">
        <div className="ws-hero-copy">
          <div className="ws-hero-pill">
            <Sparkles size={16} />
            16 INTEGRATED MODULES
          </div>

          <h2>
            Understand your application.
            <span>Unlock its potential.</span>
          </h2>

          <p>
            Discover application insights, compare features, simulate future
            growth, evaluate resilience, and plan infrastructure with AppScale.
          </p>

          <div className="ws-hero-actions">
            <button
              type="button"
              className="ws-hero-primary"
              onClick={() => changePage("My Applications")}
            >
              Get Started <ArrowRight size={19} />
            </button>
            <button
              type="button"
              className="ws-hero-secondary"
              onClick={() => changePage("Application Analysis")}
            >
              Analyze Application
            </button>
          </div>

          <div className="ws-hero-footnote">
            <ShieldCheck size={17} />
            Static inspection only — uploaded source code is never executed.
          </div>
        </div>

        <div className="ws-hero-visual">
          <div className="ws-orbit ws-orbit-one" />
          <div className="ws-orbit ws-orbit-two" />
          <div className="ws-orbit ws-orbit-three" />
          <div className="ws-hero-logo">A</div>

          <div className="ws-floating-card ws-growth-card">
            <div className="ws-floating-icon">
              <TrendingUp size={21} />
            </div>
            <div>
              <strong>Growth &amp; Traffic</strong>
              <span>Scenario forecasts</span>
            </div>
          </div>

          <div className="ws-floating-card ws-performance-card">
            <div className="ws-floating-icon">
              <Activity size={21} />
            </div>
            <div>
              <strong>Monitoring</strong>
              <span>Metrics &amp; alerts</span>
            </div>
          </div>
        </div>
      </section>

      <section className="ws-get-started">
        <div className="ws-section-heading">
          <div>
            <div className="ws-eyebrow">YOUR WORKSPACE</div>
            <h2>Quick actions</h2>
            <p>Jump directly into a core workflow.</p>
          </div>
        </div>

        <div className="ws-quick-grid">
          {quickLinks.map((item) => {
            const Icon = item.icon;
            return (
              <button
                type="button"
                className="ws-quick-card"
                key={item.title}
                onClick={item.action}
              >
                <div className={`ws-quick-icon ${item.color}`}>
                  <Icon size={23} />
                </div>
                <div className="ws-quick-copy">
                  <h3>{item.title}</h3>
                  <p>{item.description}</p>
                </div>
                <ArrowUpRight className="ws-quick-arrow" size={20} />
              </button>
            );
          })}
        </div>
      </section>

      <section className="ws-empty-overview">
        <div className="ws-empty-card">
          <div className="ws-empty-icon">
            <FolderOpen size={28} />
          </div>
          <h3>
            {appCount === null
              ? "Application workspace ready"
              : appCount === 0
                ? "No applications registered yet"
                : `${appCount} registered ${appCount === 1 ? "application" : "applications"}`}
          </h3>
          <p>
            {appCount === null
              ? "Connect to your AppScale workspace to manage and track your applications."
              : "Manage applications, run static analyses, and generate reports."}
          </p>
          <button
            type="button"
            className="ws-outline-button"
            onClick={() => changePage("My Applications")}
          >
            {appCount ? "View My Applications" : "Register an application"}{" "}
            <ArrowRight size={17} />
          </button>
        </div>
      </section>

      <footer className="ws-footer">
        <span>AppScale — Predict Growth. Simulate Performance. Improve Applications.</span>
        <span>Version 1.0</span>
      </footer>
    </>
  );
}


function SettingsView({ currentUser, backendStatus, onExit }) {
  const [activeTab, setActiveTab] = useState("Profile");
  const [theme, setTheme] = useState(
    localStorage.getItem("appscale_theme") || "Light"
  );
  const [language, setLanguage] = useState(
    localStorage.getItem("appscale_language") || "English"
  );
  const [dateFormat, setDateFormat] = useState(
    localStorage.getItem("appscale_date_format") || "DD/MM/YYYY"
  );

  const [notifications, setNotifications] = useState(() => {
    const saved = localStorage.getItem("appscale_notifications");
    return saved
      ? JSON.parse(saved)
      : {
          analysis: true,
          simulation: true,
          performance: true,
          email: false,
        };
  });

  const [message, setMessage] = useState("");

  const tabs = [
    { name: "Profile", icon: "👤" },
    { name: "Security", icon: "🔒" },
    { name: "Preferences", icon: "⚙️" },
    { name: "Integrations", icon: "🔗" },
    { name: "Notifications", icon: "🔔" },
    { name: "Data & Storage", icon: "💾" },
    { name: "System", icon: "🖥️" },
    { name: "Help & Support", icon: "❓" },
  ];

  const savePreference = (key, value, setter) => {
    setter(value);
    localStorage.setItem(key, value);
    setMessage("Preference saved successfully.");
    window.setTimeout(() => setMessage(""), 2500);
  };

  const updateNotification = (key, value) => {
    const updated = { ...notifications, [key]: value };
    setNotifications(updated);
    localStorage.setItem(
      "appscale_notifications",
      JSON.stringify(updated)
    );
  };

  const displayName = currentUser?.full_name || "Developer";
  const email = currentUser?.email || "Email unavailable";
  const initial = displayName.trim().charAt(0).toUpperCase() || "A";

  const renderContent = () => {
    switch (activeTab) {
      case "Profile":
        return (
          <>
            <div className="st-profile-card">
              <div className="st-avatar">{initial}</div>
              <div>
                <h3>{displayName}</h3>
                <p>{email}</p>
                <span className="st-status">Active account</span>
              </div>
            </div>

            <div className="st-card">
              <h3>Account Information</h3>
              <p className="st-description">
                Information associated with your AppScale account.
              </p>

              <div className="st-field-grid">
                <div className="st-field">
                  <label>Full Name</label>
                  <input value={displayName} readOnly />
                </div>
                <div className="st-field">
                  <label>Email Address</label>
                  <input value={email} readOnly />
                </div>
                <div className="st-field">
                  <label>Account Status</label>
                  <input value="Active" readOnly />
                </div>
                <div className="st-field">
                  <label>Platform</label>
                  <input value="AppScale" readOnly />
                </div>
              </div>
              <p className="st-note">
                Profile editing will be connected to the account API.
              </p>
            </div>
          </>
        );

      case "Security":
        return (
          <div className="st-card">
            <h3>Security & Privacy</h3>
            <p className="st-description">
              Manage account protection and access security.
            </p>

            <div className="st-setting-row">
              <div>
                <strong>Password Management</strong>
                <p>Change your account password securely.</p>
              </div>
              <span className="st-coming">API required</span>
            </div>

            <div className="st-setting-row">
              <div>
                <strong>Active Sessions</strong>
                <p>Review devices currently signed in to your account.</p>
              </div>
              <span className="st-coming">Coming soon</span>
            </div>

            <div className="st-setting-row">
              <div>
                <strong>Login History</strong>
                <p>Review recent account access activity.</p>
              </div>
              <span className="st-coming">Coming soon</span>
            </div>

            <div className="st-setting-row">
              <div>
                <strong>Session Timeout</strong>
                <p>Configure automatic logout after inactivity.</p>
              </div>
              <span className="st-coming">Coming soon</span>
            </div>
          </div>
        );

      case "Preferences":
        return (
          <div className="st-card">
            <h3>General Preferences</h3>
            <p className="st-description">
              Customize how AppScale looks and behaves.
            </p>

            <div className="st-form-row">
              <div>
                <strong>Appearance</strong>
                <p>Select your workspace theme.</p>
              </div>
              <select
                value={theme}
                onChange={(e) =>
                  savePreference(
                    "appscale_theme",
                    e.target.value,
                    setTheme
                  )
                }
              >
                <option>Light</option>
                <option>Dark</option>
                <option>System</option>
              </select>
            </div>

            <div className="st-form-row">
              <div>
                <strong>Language</strong>
                <p>Choose your preferred language.</p>
              </div>
              <select
                value={language}
                onChange={(e) =>
                  savePreference(
                    "appscale_language",
                    e.target.value,
                    setLanguage
                  )
                }
              >
                <option>English</option>
                <option>Tamil</option>
                <option>Hindi</option>
              </select>
            </div>

            <div className="st-form-row">
              <div>
                <strong>Date Format</strong>
                <p>Choose how dates are displayed.</p>
              </div>
              <select
                value={dateFormat}
                onChange={(e) =>
                  savePreference(
                    "appscale_date_format",
                    e.target.value,
                    setDateFormat
                  )
                }
              >
                <option>DD/MM/YYYY</option>
                <option>MM/DD/YYYY</option>
                <option>YYYY-MM-DD</option>
              </select>
            </div>
            <p className="st-note">
              Preferences are saved in this browser. Theme, language and
              date-format application across the workspace is a separate step.
            </p>
          </div>
        );

      case "Integrations":
        return (
          <div className="st-card">
            <h3>Connected Services</h3>
            <p className="st-description">
              Connect external platforms to extend AppScale functionality.
            </p>

            {[
              ["GitHub", "Repository access and source inspection"],
              ["Cloud Provider", "Infrastructure and resource information"],
              ["AI Provider", "AI-powered application recommendations"],
              ["Monitoring Provider", "Application metrics and monitoring"],
            ].map(([name, description]) => (
              <div className="st-setting-row" key={name}>
                <div>
                  <strong>{name}</strong>
                  <p>{description}</p>
                </div>
                <span className="st-coming">Not connected</span>
              </div>
            ))}
          </div>
        );

      case "Notifications":
        return (
          <div className="st-card">
            <h3>Notification Preferences</h3>
            <p className="st-description">
              Choose which notification preferences you want to enable.
            </p>

            {[
              ["analysis", "Analysis Completion", "When application analysis finishes."],
              ["simulation", "Simulation Completion", "When a simulation finishes."],
              ["performance", "Performance Alerts", "For performance-related warnings."],
              ["email", "Email Notifications", "Enable your email notification preference."],
            ].map(([key, title, description]) => (
              <div className="st-setting-row" key={key}>
                <div>
                  <strong>{title}</strong>
                  <p>{description}</p>
                </div>
                <label className="st-switch">
                  <input
                    type="checkbox"
                    checked={notifications[key]}
                    onChange={(e) =>
                      updateNotification(key, e.target.checked)
                    }
                  />
                  <span className="st-slider" />
                </label>
              </div>
            ))}
            <p className="st-note">
              These controls save preferences locally. Actual email and
              in-app notification delivery needs backend integration.
            </p>
          </div>
        );

      case "Data & Storage":
        return (
          <div className="st-card">
            <h3>Data & Storage</h3>
            <p className="st-description">
              Manage your application data and stored information.
            </p>

            {[
              ["Application Data", "Manage registered application information."],
              ["Export Data", "Export application and analysis information."],
              ["Backup & Restore", "Create and restore platform backups."],
              ["Storage Usage", "Review database and file storage usage."],
            ].map(([title, description]) => (
              <div className="st-setting-row" key={title}>
                <div>
                  <strong>{title}</strong>
                  <p>{description}</p>
                </div>
                <span className="st-coming">Coming soon</span>
              </div>
            ))}
          </div>
        );

      case "System":
        return (
          <div className="st-card">
            <h3>System Information</h3>
            <p className="st-description">
              Current AppScale platform information.
            </p>

            <div className="st-system-grid">
              <div className="st-system-item">
                <span>Platform</span>
                <strong>AppScale</strong>
              </div>
              <div className="st-system-item">
                <span>Version</span>
                <strong>1.0</strong>
              </div>
              <div className="st-system-item">
                <span>Backend</span>
                <strong>{backendStatus}</strong>
              </div>
              <div className="st-system-item">
                <span>Database</span>
                <strong>
                  {backendStatus === "API & DB Connected"
                    ? "Connected"
                    : "Not confirmed"}
                </strong>
              </div>
            </div>
          </div>
        );

      case "Help & Support":
        return (
          <div className="st-card">
            <h3>Help & Support</h3>
            <p className="st-description">
              Resources to help you use AppScale.
            </p>

            {[
              ["Documentation", "Learn how to use AppScale modules."],
              ["User Guide", "Understand application analysis and simulation."],
              ["FAQs", "Find answers to common questions."],
              ["Report an Issue", "Share a technical problem with the team."],
            ].map(([title, description]) => (
              <div className="st-setting-row" key={title}>
                <div>
                  <strong>{title}</strong>
                  <p>{description}</p>
                </div>
                <span className="st-coming">Coming soon</span>
              </div>
            ))}
          </div>
        );

      default:
        return null;
    }
  };

  return (
    <section className="st-page">
      <div className="st-heading">
        <div>
          <span className="st-eyebrow">WORKSPACE CONFIGURATION</span>
          <h1>Settings</h1>
          <p>Manage your account, preferences and AppScale environment.</p>
        </div>
        <div className="st-heading-icon">
          <Settings size={28} />
        </div>
      </div>

      {message && <div className="st-message">{message}</div>}

      <div className="st-layout">
        <aside className="st-menu">
          <h3>SETTINGS MENU</h3>
          {tabs.map((tab) => (
            <button
              type="button"
              key={tab.name}
              className={`st-menu-item ${
                activeTab === tab.name ? "active" : ""
              }`}
              onClick={() => setActiveTab(tab.name)}
            >
              <span>{tab.icon}</span>
              {tab.name}
              {activeTab === tab.name && <span className="st-menu-arrow">›</span>}
            </button>
          ))}

          <div className="st-menu-divider" />
          <button
            type="button"
            className="st-menu-item st-logout"
            onClick={onExit}
          >
            <LogOut size={18} />
            Sign Out
          </button>
        </aside>

        <div className="st-content">
          <div className="st-content-heading">
            <div>
              <span className="st-eyebrow">CONFIGURATION</span>
              <h2>{activeTab}</h2>
            </div>
            <span className="st-account-label">AppScale Account</span>
          </div>
          {renderContent()}
        </div>
      </div>

      <footer className="st-footer">
        AppScale Settings <span>Version 1.0</span>
      </footer>
    </section>
  );
}

export default Workspace;
