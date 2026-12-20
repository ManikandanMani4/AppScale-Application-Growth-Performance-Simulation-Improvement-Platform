import { useEffect, useState } from "react";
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
  const currentUser = getLoggedInUser();
  const displayName = currentUser?.full_name || currentUser?.email || "Developer";
  const initial = displayName.trim().charAt(0).toUpperCase() || "A";

  const changePage = (page) => {
    setActive(page);
    setMenuOpen(false);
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
            <button
              type="button"
              className="ws-header-icon"
              aria-label="Settings"
              onClick={() => changePage("Settings")}
            >
              <Settings size={19} />
            </button>
            <div className="ws-avatar" title={displayName}>
              {initial}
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
        const rows = Array.isArray(res) ? res : [];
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
              ? "Connect MySQL to persist and track your application portfolio."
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
  return (
    <section className="ws-inner-page">
      <div className="ws-eyebrow">WORKSPACE PREFERENCES</div>
      <div className="ws-inner-heading">
        <div>
          <h1>Settings</h1>
          <p>Account details and platform connectivity status.</p>
        </div>
      </div>

      <div className="ws-option-grid">
        <div className="ws-option-card" style={{ cursor: "default" }}>
          <div className="ws-option-copy">
            <h3>Signed-in Account</h3>
            <p>
              <strong>{currentUser?.full_name || "Developer"}</strong>
              <br />
              {currentUser?.email || "No email loaded"}
            </p>
          </div>
        </div>
        <div className="ws-option-card" style={{ cursor: "default" }}>
          <div className="ws-option-copy">
            <h3>Backend Connectivity</h3>
            <p>{backendStatus}</p>
          </div>
        </div>
      </div>

      <button type="button" className="ws-primary-button" onClick={onExit}>
        <LogOut size={17} />
        Sign Out
      </button>
    </section>
  );
}

export default Workspace;
