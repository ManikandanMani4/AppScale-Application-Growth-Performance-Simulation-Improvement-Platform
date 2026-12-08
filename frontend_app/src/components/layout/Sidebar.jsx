
import {
  LayoutDashboard,
  Layers,
  ScanSearch,
  GitCompareArrows,
  Lightbulb,
  TrendingUp,
  Activity,
  Server,
  Gauge,
  DollarSign,
  History,
  Radio,
  Scaling,
  ShieldAlert,
  FileBarChart,
  Settings,
  ChevronLeft,
  Zap
} from "lucide-react";

const navigation = [
  {
    title: "OVERVIEW",
    items: [
      { name: "Dashboard", icon: LayoutDashboard },
      { name: "Applications", icon: Layers },
    ],
  },
  {
    title: "AI INTELLIGENCE",
    items: [
      { name: "Application Analysis", icon: ScanSearch },
      { name: "App Discovery", icon: GitCompareArrows },
      { name: "Feature Comparison", icon: GitCompareArrows },
      { name: "Improvement Advisor", icon: Lightbulb },
    ],
  },
  {
    title: "SIMULATION CENTER",
    items: [
      { name: "Growth Simulator", icon: TrendingUp },
      { name: "Traffic Simulator", icon: Activity },
      { name: "Capacity Simulator", icon: Server },
      { name: "Performance", icon: Gauge },
      { name: "Cost Estimator", icon: DollarSign },
    ],
  },
  {
    title: "MONITORING & CONTROL",
    items: [
      { name: "Historical Analysis", icon: History },
      { name: "Live Monitoring", icon: Radio },
      { name: "Auto Scaling", icon: Scaling },
      { name: "Failure Simulation", icon: ShieldAlert },
    ],
  },
  {
    title: "MANAGEMENT",
    items: [
      { name: "Reports & Analytics", icon: FileBarChart },
      { name: "Settings", icon: Settings },
    ],
  },
];

export default function Sidebar({ activePage, setActivePage }) {
  return (
    <aside className="sidebar">
      <div className="sidebar-brand">
        <div className="brand-icon">
          <Zap size={23} />
        </div>
        <div>
          <h2>AppScale</h2>
          <span>INTELLIGENCE PLATFORM</span>
        </div>
        <button className="collapse-button" title="Sidebar">
          <ChevronLeft size={17} />
        </button>
      </div>

      <div className="workspace-label">WORKSPACE</div>

      <nav className="sidebar-navigation">
        {navigation.map((group) => (
          <div className="nav-group" key={group.title}>
            <p className="nav-group-title">{group.title}</p>

            {group.items.map((item) => {
              const Icon = item.icon;

              return (
                <button
                  key={item.name}
                  className={`nav-item ${
                    activePage === item.name ? "active" : ""
                  }`}
                  onClick={() => setActivePage(item.name)}
                >
                  <Icon size={18} strokeWidth={1.8} />
                  <span>{item.name}</span>
                </button>
              );
            })}
          </div>
        ))}
      </nav>

      <div className="sidebar-bottom">
        <div className="upgrade-card">
          <div className="upgrade-icon">
            <Zap size={18} />
          </div>
          <strong>Scale smarter</strong>
          <p>Turn application insights into growth opportunities.</p>
        </div>

        <div className="user-profile">
          <div className="user-avatar">M</div>
          <div>
            <strong>Workspace Admin</strong>
            <span>Administrator</span>
          </div>
        </div>
      </div>
    </aside>
  );
}
