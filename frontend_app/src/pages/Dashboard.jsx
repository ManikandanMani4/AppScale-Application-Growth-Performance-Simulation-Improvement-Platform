
import {
  Layers,
  Gauge,
  Activity,
  TrendingUp,
  ArrowUpRight,
  ArrowRight,
  Sparkles,
  Clock3,
  CheckCircle2,
  AlertTriangle,
  Zap,
  Plus,
  MoreHorizontal,
} from "lucide-react";

import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  BarChart,
  Bar,
} from "recharts";

import MetricCard from "../components/cards/MetricCard";
import "./Dashboard.css";

const performanceData = [
  { day: "Mon", performance: 72, traffic: 42 },
  { day: "Tue", performance: 78, traffic: 48 },
  { day: "Wed", performance: 74, traffic: 55 },
  { day: "Thu", performance: 84, traffic: 52 },
  { day: "Fri", performance: 81, traffic: 68 },
  { day: "Sat", performance: 89, traffic: 74 },
  { day: "Sun", performance: 94, traffic: 82 },
];

const simulationData = [
  { name: "Growth", value: 78 },
  { name: "Traffic", value: 65 },
  { name: "Capacity", value: 88 },
  { name: "Performance", value: 92 },
];

const activities = [
  {
    title: "Application analysis completed",
    detail: "ConnectMe application",
    time: "10 minutes ago",
    icon: CheckCircle2,
    status: "success",
  },
  {
    title: "Performance opportunity detected",
    detail: "Database optimization recommended",
    time: "35 minutes ago",
    icon: AlertTriangle,
    status: "warning",
  },
  {
    title: "Growth simulation completed",
    detail: "12-month growth scenario",
    time: "1 hour ago",
    icon: TrendingUp,
    status: "info",
  },
];

const CustomTooltip = ({ active, payload, label }) => {
  if (!active || !payload?.length) return null;

  return (
    <div className="dashboard-tooltip">
      <strong>{label}</strong>
      {payload.map((item) => (
        <div key={item.dataKey}>
          <span>{item.name || item.dataKey}</span>
          <b>{item.value}</b>
        </div>
      ))}
    </div>
  );
};

export default function Dashboard() {
  return (
    <div className="dashboard-page">

      {/* PAGE HEADER */}
      <section className="welcome-section">
        <div>
          <div className="eyebrow">
            <Sparkles size={15} />
            APPLICATION INTELLIGENCE
          </div>

          <h1>Dashboard Overview</h1>

          <p>
            Monitor your applications, discover opportunities and
            predict what comes next.
          </p>
        </div>

        <button className="primary-button">
          <Plus size={17} />
          Add Application
        </button>
      </section>

      {/* METRICS */}
      <section className="metrics-grid">
        <MetricCard
          title="Total Applications"
          value="12"
          change="+2 this month"
          description="vs previous month"
          icon={Layers}
          accent="blue"
        />

        <MetricCard
          title="Average Performance"
          value="94.2%"
          change="+8.4%"
          description="vs last analysis"
          icon={Gauge}
          accent="green"
        />

        <MetricCard
          title="Active Simulations"
          value="08"
          change="+3 this week"
          description="Currently running"
          icon={Activity}
          accent="purple"
        />

        <MetricCard
          title="Growth Potential"
          value="+68%"
          change="+12.5%"
          description="Predicted opportunity"
          icon={TrendingUp}
          accent="orange"
        />
      </section>

      {/* ANALYTICS */}
      <section className="charts-grid">

        {/* PERFORMANCE ANALYTICS */}
        <div className="panel performance-panel">

          <div className="panel-header">
            <div>
              <h3>Performance Analytics</h3>
              <p>Application performance trends</p>
            </div>

            <select className="period-select" defaultValue="7">
              <option value="7">Last 7 days</option>
              <option value="30">Last 30 days</option>
              <option value="90">Last 90 days</option>
            </select>
          </div>

          <div className="chart-legend">
            <span>
              <i className="legend-dot blue-dot" />
              Performance
            </span>

            <span>
              <i className="legend-dot purple-dot" />
              Traffic
            </span>
          </div>

          <div className="chart-container">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={performanceData}>

                <defs>
                  <linearGradient
                    id="performanceFill"
                    x1="0"
                    y1="0"
                    x2="0"
                    y2="1"
                  >
                    <stop
                      offset="0%"
                      stopColor="#3b82f6"
                      stopOpacity={0.3}
                    />
                    <stop
                      offset="95%"
                      stopColor="#3b82f6"
                      stopOpacity={0}
                    />
                  </linearGradient>

                  <linearGradient
                    id="trafficFill"
                    x1="0"
                    y1="0"
                    x2="0"
                    y2="1"
                  >
                    <stop
                      offset="0%"
                      stopColor="#a78bfa"
                      stopOpacity={0.2}
                    />
                    <stop
                      offset="95%"
                      stopColor="#a78bfa"
                      stopOpacity={0}
                    />
                  </linearGradient>
                </defs>

                <CartesianGrid
                  stroke="#263449"
                  strokeDasharray="3 3"
                  vertical={false}
                />

                <XAxis
                  dataKey="day"
                  stroke="#8794a9"
                  tickLine={false}
                  axisLine={false}
                />

                <YAxis
                  stroke="#8794a9"
                  tickLine={false}
                  axisLine={false}
                />

                <Tooltip content={<CustomTooltip />} />

                <Area
                  type="monotone"
                  dataKey="performance"
                  name="Performance"
                  stroke="#3b82f6"
                  strokeWidth={3}
                  fill="url(#performanceFill)"
                />

                <Area
                  type="monotone"
                  dataKey="traffic"
                  name="Traffic"
                  stroke="#a78bfa"
                  strokeWidth={2}
                  fill="url(#trafficFill)"
                />

              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* SIMULATION OVERVIEW */}
        <div className="panel simulation-panel">

          <div className="panel-header">
            <div>
              <h3>Simulation Overview</h3>
              <p>Simulation performance scores</p>
            </div>

            <button className="more-button" aria-label="More options">
              <MoreHorizontal size={18} />
            </button>
          </div>

          <div className="simulation-chart">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={simulationData}
                layout="vertical"
                margin={{ left: 5, right: 15 }}
              >
                <XAxis
                  type="number"
                  hide
                  domain={[0, 100]}
                />

                <YAxis
                  type="category"
                  dataKey="name"
                  width={82}
                  stroke="#a1aec1"
                  tickLine={false}
                  axisLine={false}
                />

                <Tooltip content={<CustomTooltip />} />

                <Bar
                  dataKey="value"
                  name="Score"
                  fill="#3b82f6"
                  radius={[0, 6, 6, 0]}
                  barSize={13}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>

          <div className="simulation-footer">
            <span className="status-indicator" />
            All simulation scores are illustrative
          </div>
        </div>
      </section>

      {/* ACTIVITY AND AI INSIGHTS */}
      <section className="bottom-grid">

        {/* RECENT ACTIVITY */}
        <div className="panel activity-panel">

          <div className="panel-header">
            <div>
              <h3>Recent Activity</h3>
              <p>Latest platform events</p>
            </div>

            <button className="text-button">
              View all
              <ArrowRight size={15} />
            </button>
          </div>

          <div className="activity-list">
            {activities.map((activity, index) => {
              const Icon = activity.icon;

              return (
                <div className="activity-item" key={index}>

                  <div className={`activity-icon ${activity.status}`}>
                    <Icon size={18} />
                  </div>

                  <div className="activity-content">
                    <strong>{activity.title}</strong>
                    <span>{activity.detail}</span>
                  </div>

                  <div className="activity-time">
                    <Clock3 size={13} />
                    {activity.time}
                  </div>

                </div>
              );
            })}
          </div>
        </div>

        {/* AI INSIGHTS */}
        <div className="panel ai-insight-panel">

          <div className="ai-heading">
            <div className="ai-icon">
              <Sparkles size={20} />
            </div>

            <span>APPSCALE AI INSIGHTS</span>
          </div>

          <h3>Optimization opportunity detected</h3>

          <p>
            Your application could benefit from database query
            optimization and caching improvements.
          </p>

          <div className="insight-highlight">
            <Zap size={17} />
            Potential improvement: 20% faster response time
          </div>

          <button className="insight-button">
            Explore Recommendations
            <ArrowUpRight size={16} />
          </button>

        </div>
      </section>

      {/* FOOTER */}
      <footer className="dashboard-footer">
        <span>APPSCALE APPLICATION INTELLIGENCE</span>
        <span>Dashboard • Overview</span>
      </footer>

    </div>
  );
}
