import MyApplications from "./MyApplications";
import SimilarApplicationDiscovery from "./SimilarApplicationDiscovery";
import ApplicationAnalysis from "./ApplicationAnalysis";
import React, { useState } from "react";
import {
  LayoutDashboard,
  AppWindow,
  ChartNoAxesCombined,
  FileText,
  Settings,
  Bell,
  Plus,
  ArrowRight,
  ArrowUpRight,
  Sparkles,
  TrendingUp,
  Activity,
  Server,
  ShieldCheck,
  Menu,
  X,
  ChevronRight,
  FolderOpen,
  Clock3,
  CircleHelp,
  Upload,
  GitBranch,
  Globe,
  BarChart3,
  Gauge,
  Lightbulb,
  History,
  Zap,
} from "lucide-react";

import "./Workspace.css";

const menuItems = [
  { name: "Dashboard", icon: LayoutDashboard },
  { name: "My Applications", icon: AppWindow },
  { name: "Analysis & Simulation", icon: ChartNoAxesCombined },
  { name: "Reports", icon: FileText },
];

const pageInfo = {
  "My Applications": {
    eyebrow: "APPLICATION MANAGEMENT",
    title: "My Applications",
    description:
      "Register, organize and manage the applications you want to analyze.",
    options: [
      { title: "Register Application", description: "Add a new application to your workspace.", icon: Plus },
      { title: "Upload ZIP Project", description: "Upload an application source-code ZIP file.", icon: Upload },
      { title: "Connect GitHub", description: "Connect an authorized GitHub repository.", icon: GitBranch },
      { title: "Add Website URL", description: "Register a public or authorized website.", icon: Globe },
    ],
  },
  "Analysis & Simulation": {
    eyebrow: "APPLICATION INTELLIGENCE",
    title: "Analysis & Simulation",
    description:
      "Understand your application, identify improvement opportunities and simulate future conditions.",
    options: [
      { title: "Application Analysis", description: "Inspect application structure and capabilities.", icon: Activity },
      { title: "Similar Application Discovery", description: "Discover publicly available similar applications.", icon: Globe },
      { title: "Feature Comparison", description: "Compare identified application features.", icon: BarChart3 },
      { title: "Improvement Suggestions", description: "Explore recommendations for your application.", icon: Lightbulb },
      { title: "User Growth Prediction", description: "Explore possible future user-growth scenarios.", icon: TrendingUp },
      { title: "Traffic Simulation", description: "Simulate different traffic conditions.", icon: Zap },
      { title: "Server Capacity Planning", description: "Estimate infrastructure capacity requirements.", icon: Server },
      { title: "Performance Analysis", description: "Review application performance indicators.", icon: Gauge },
      { title: "Cost Estimation", description: "Estimate infrastructure costs.", icon: Activity },
      { title: "Scenario Comparison", description: "Compare alternative simulation scenarios.", icon: BarChart3 },
      { title: "History Analysis", description: "Review previous analysis results.", icon: History },
      { title: "Live Monitoring", description: "View monitoring data when connected.", icon: Activity },
      { title: "Auto-Scaling Simulation", description: "Explore scaling behavior under changing loads.", icon: TrendingUp },
      { title: "Failure Simulation", description: "Explore application behavior under simulated failures.", icon: ShieldCheck },
    ],
  },
  Reports: {
    eyebrow: "INSIGHTS & DOCUMENTATION",
    title: "Reports",
    description:
      "Access reports generated from application analysis and simulation activities.",
    options: [
      { title: "Analysis Reports", description: "Review application analysis results.", icon: FileText },
      { title: "Simulation Reports", description: "Review growth and performance simulations.", icon: BarChart3 },
      { title: "History", description: "Review previously generated reports.", icon: History },
    ],
  },
  Settings: {
    eyebrow: "WORKSPACE PREFERENCES",
    title: "Settings",
    description: "Manage your AppScale workspace preferences.",
    options: [
      { title: "Account Settings", description: "Manage your account information.", icon: Settings },
      { title: "Workspace Settings", description: "Manage workspace preferences.", icon: AppWindow },
      { title: "Notifications", description: "Manage notification preferences.", icon: Bell },
    ],
  },
};

function Workspace({ onExit }) {
  const [active, setActive] = useState("Dashboard");
  const [menuOpen, setMenuOpen] = useState(false);

  const changePage = (page) => {
    setActive(page);
    setMenuOpen(false);
  };

  const handleExplore = () => {
    changePage("Analysis & Simulation");
  };

  return (
    <div className="ws-app">
      {menuOpen && (
        <button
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
                key={item.name}
                className={`ws-nav-item ${active === item.name ? "active" : ""}`}
                onClick={() => changePage(item.name)}
              >
                <Icon size={21} />
                <span>{item.name}</span>
                {active === item.name && <span className="ws-active-dot" />}
              </button>
            );
          })}
        </nav>

        <div className="ws-sidebar-bottom">
          <div className="ws-menu-label">PREFERENCES</div>
          <button
            className={`ws-nav-item ${active === "Settings" ? "active" : ""}`}
            onClick={() => changePage("Settings")}
          >
            <Settings size={21} />
            <span>Settings</span>
          </button>

          <div className="ws-sidebar-divider ws-bottom-divider" />

          <div className="ws-version-card">
            <div className="ws-version-icon">
              <Server size={22} />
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
            <div className="ws-environment">
              <span />
              Demo Environment
            </div>
            <button className="ws-header-icon" aria-label="Notifications">
              <Bell size={19} />
            </button>
            <button
              className="ws-header-icon"
              aria-label="Settings"
              onClick={() => changePage("Settings")}
            >
              <Settings size={19} />
            </button>
            <div className="ws-avatar">A</div>
          </div>
        </header>

        
<div className="ws-content">
  {active === "Dashboard" ? (
    <Dashboard
      changePage={changePage}
      handleExplore={handleExplore}
    />
  ) : active === "My Applications" ? (
    <MyApplications />
  ) : active === "Analysis & Simulation" ? (
    <ApplicationAnalysis onNavigate={changePage} />
  ) : active === "Similar Application Discovery" ? (
    <SimilarApplicationDiscovery onNavigate={changePage} />
  ) : (
    <InnerPage page={active} changePage={changePage} />
  )}
</div>

      </main>
    </div>
  );
}

function Dashboard({ changePage, handleExplore }) {
  const quickLinks = [
    {
      title: "My Applications",
      description: "Register and manage your applications.",
      icon: AppWindow,
      color: "blue",
      action: () => changePage("My Applications"),
    },
    {
      title: "Analysis & Simulation",
      description: "Analyze, compare and simulate application behavior.",
      icon: ChartNoAxesCombined,
      color: "purple",
      action: handleExplore,
    },
    {
      title: "Reports",
      description: "Access your analysis and simulation reports.",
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
            Welcome to AppScale<span>.</span>
          </h1>
          <p>
            Your workspace to analyze, improve and prepare applications for
            future growth.
          </p>
        </div>

        <button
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
            YOUR APPLICATION GROWTH JOURNEY
          </div>

          <h2>
            Understand your application.
            <span>Unlock its potential.</span>
          </h2>

          <p>
            Discover application insights, identify improvement opportunities,
            simulate future growth and plan infrastructure with AppScale.
          </p>

          <div className="ws-hero-actions">
            <button
              className="ws-hero-primary"
              onClick={() => changePage("My Applications")}
            >
              Get Started <ArrowRight size={19} />
            </button>
            <button className="ws-hero-secondary" onClick={handleExplore}>
              Explore Platform
            </button>
          </div>

          <div className="ws-hero-footnote">
            <ShieldCheck size={17} />
            One platform. Smarter application decisions.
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
              <strong>Growth insights</strong>
              <span>Explore predictions</span>
            </div>
          </div>

          <div className="ws-floating-card ws-performance-card">
            <div className="ws-floating-icon">
              <Activity size={21} />
            </div>
            <div>
              <strong>Performance</strong>
              <span>Analyze your app</span>
            </div>
          </div>
        </div>
      </section>

      <section className="ws-get-started">
        <div className="ws-section-heading">
          <div>
            <div className="ws-eyebrow">YOUR WORKSPACE</div>
            <h2>Everything you need to get started</h2>
            <p>Choose a workspace area to continue.</p>
          </div>
        </div>

        <div className="ws-quick-grid">
          {quickLinks.map((item) => {
            const Icon = item.icon;
            return (
              <button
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
        <div className="ws-section-heading">
          <div>
            <div className="ws-eyebrow">WORKSPACE OVERVIEW</div>
            <h2>Your application activity</h2>
            <p>Your real statistics will appear here as you use AppScale.</p>
          </div>
        </div>

        <div className="ws-empty-card">
          <div className="ws-empty-icon">
            <FolderOpen size={28} />
          </div>
          <h3>No applications registered yet</h3>
          <p>
            Add your first application to begin analysis, feature discovery
            and performance simulation.
          </p>
          <button
            className="ws-outline-button"
            onClick={() => changePage("My Applications")}
          >
            Register an application <ArrowRight size={17} />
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

function InnerPage({ page, changePage }) {
  const data = pageInfo[page] || pageInfo["My Applications"];

  return (
    <section className="ws-inner-page">
      <div className="ws-eyebrow">{data.eyebrow}</div>

      <div className="ws-inner-heading">
        <div>
          <h1>{data.title}</h1>
          <p>{data.description}</p>
        </div>

        {page === "My Applications" && (
          <button className="ws-primary-button" onClick={() => alert("Application registration will be connected to the backend in a later development step.")}>
            <Plus size={19} />
            Add Application
          </button>
        )}
      </div>

      {page === "My Applications" && (
        <div className="ws-empty-card ws-app-empty">
          <div className="ws-empty-icon">
            <FolderOpen size={28} />
          </div>
          <h3>No applications added yet</h3>
          <p>
            Start by uploading a ZIP project, connecting an authorized
            repository or adding a website URL.
          </p>
        </div>
      )}

      <div className="ws-option-grid">
        {data.options.map((option) => {
          const Icon = option.icon;
          return (
            <button
              className="ws-option-card"
              key={option.title}
              onClick={() =>
                alert(`${option.title} is a workspace entry point. Its functionality will be implemented in the relevant development step.`)
              }
            >
              <div className="ws-option-icon">
                <Icon size={23} />
              </div>
              <div className="ws-option-copy">
                <h3>{option.title}</h3>
                <p>{option.description}</p>
              </div>
              <ArrowUpRight size={19} className="ws-option-arrow" />
            </button>
          );
        })}
      </div>

      <button
        className="ws-back-button"
        onClick={() => changePage("Dashboard")}
      >
        <ArrowRight size={17} className="ws-back-arrow" />
        Back to Dashboard
      </button>
    </section>
  );
}

export default Workspace;
