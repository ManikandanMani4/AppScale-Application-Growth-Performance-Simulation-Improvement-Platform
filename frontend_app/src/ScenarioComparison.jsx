
import { useMemo, useState } from "react";
import {
  Activity,
  BarChart3,
  CheckCircle2,
  CircleDollarSign,
  Cpu,
  Gauge,
  Play,
  Plus,
  Server,
  Trash2,
  Users,
  Zap,
  TrendingUp,
  AlertCircle,
  RefreshCw,
} from "lucide-react";

import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

import { runScenarioComparison } from "./services/api";
import "./PlatformModules.css";
import "./ScenarioComparison.css";

const DEFAULT_SCENARIOS = [
  {
    name: "Startup",
    users: 1000,
    requests_per_user_day: 12,
    peak_multiplier: 2,
    server_type: "small",
  },
  {
    name: "Growth",
    users: 10000,
    requests_per_user_day: 18,
    peak_multiplier: 3,
    server_type: "medium",
  },
  {
    name: "Enterprise",
    users: 50000,
    requests_per_user_day: 25,
    peak_multiplier: 4,
    server_type: "large",
  },
];

const SCENARIO_COLORS = [
  "#2563eb",
  "#8b5cf6",
  "#0d9488",
  "#f59e0b",
  "#e11d48",
];

const SERVER_TIERS = [
  {
    value: "small",
    label: "Small",
    description: "Starter workloads",
  },
  {
    value: "medium",
    label: "Medium",
    description: "Growing applications",
  },
  {
    value: "large",
    label: "Large",
    description: "High-demand workloads",
  },
];

const formatNumber = (value) =>
  Number(value || 0).toLocaleString("en-US");

const formatCurrency = (value) =>
  new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: 2,
  }).format(Number(value || 0));

export default function ScenarioComparison() {
  const [scenarios, setScenarios] = useState(DEFAULT_SCENARIOS);
  const [outcomes, setOutcomes] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const totalUsers = useMemo(
    () => scenarios.reduce((total, item) => total + Number(item.users || 0), 0),
    [scenarios]
  );

  const updateRow = (idx, field, value) => {
    setScenarios((prev) =>
      prev.map((row, i) =>
        i === idx
          ? {
              ...row,
              [field]:
                field === "name" || field === "server_type"
                  ? value
                  : value === ""
                    ? ""
                    : Number(value),
            }
          : row
      )
    );

    setError("");
    setSuccess("");
  };

  const addScenario = () => {
    if (scenarios.length >= 5) return;

    const nextNumber = scenarios.length + 1;

    setScenarios((prev) => [
      ...prev,
      {
        name: `Scenario ${nextNumber}`,
        users: 25000,
        requests_per_user_day: 20,
        peak_multiplier: 3,
        server_type: "medium",
      },
    ]);

    setError("");
  };

  const removeScenario = (idx) => {
    if (scenarios.length <= 2) return;

    setScenarios((prev) => prev.filter((_, i) => i !== idx));
    setError("");
  };

  const validateScenarios = () => {
    if (scenarios.length < 2 || scenarios.length > 5) {
      return "Configure between 2 and 5 scenarios.";
    }

    for (let i = 0; i < scenarios.length; i++) {
      const scenario = scenarios[i];

      if (!scenario.name.trim()) {
        return `Enter a name for Scenario ${i + 1}.`;
      }

      if (
        !Number.isFinite(Number(scenario.users)) ||
        Number(scenario.users) <= 0
      ) {
        return `Enter a valid user count for ${scenario.name}.`;
      }

      if (
        !Number.isFinite(Number(scenario.requests_per_user_day)) ||
        Number(scenario.requests_per_user_day) <= 0
      ) {
        return `Enter valid requests per user per day for ${scenario.name}.`;
      }

      if (
        !Number.isFinite(Number(scenario.peak_multiplier)) ||
        Number(scenario.peak_multiplier) <= 0
      ) {
        return `Enter a valid peak multiplier for ${scenario.name}.`;
      }
    }

    const names = scenarios.map((s) => s.name.trim().toLowerCase());

    if (new Set(names).size !== names.length) {
      return "Scenario names must be unique.";
    }

    return "";
  };

  const handleRun = async () => {
    const validationError = validateScenarios();

    if (validationError) {
      setError(validationError);
      return;
    }

    setLoading(true);
    setError("");
    setSuccess("");

    try {
      const payload = {
        label: "Workspace Scenario Comparison",
        scenarios: scenarios.map((scenario) => ({
          ...scenario,
          name: scenario.name.trim(),
          users: Number(scenario.users),
          requests_per_user_day: Number(
            scenario.requests_per_user_day
          ),
          peak_multiplier: Number(scenario.peak_multiplier),
        })),
        save: true,
      };

      const res = await runScenarioComparison(payload);

      const results = res?.result?.scenarios;

      if (!Array.isArray(results) || results.length === 0) {
        throw new Error("The server returned no comparison results.");
      }

      setOutcomes(results);
      setSuccess("Scenario comparison completed successfully.");
    } catch (err) {
      setError(
        err.message || "Unable to compare scenarios. Please try again."
      );
    } finally {
      setLoading(false);
    }
  };

  const chartData = outcomes.map((row) => ({
    name: row.name,
    monthly_cost: Number(row.monthly_cost || 0),
    users: Number(row.users || 0),
  }));

  const bestScenario = outcomes.length
    ? outcomes.reduce((best, current) =>
        Number(current.monthly_cost || 0) <
        Number(best.monthly_cost || 0)
          ? current
          : best
      )
    : null;

  const totalMonthlyCost = outcomes.reduce(
    (total, row) => total + Number(row.monthly_cost || 0),
    0
  );

  const totalServers = outcomes.reduce(
    (total, row) => total + Number(row.required_servers || 0),
    0
  );

  return (
    <div className="sc-page">

      {/* PAGE HEADER */}
      <div className="sc-page-header">
        <div className="sc-heading-content">
          <div className="sc-eyebrow">
            <Zap size={15} />
            SIMULATION & STRATEGY
          </div>

          <h1>Scenario Comparison</h1>

          <p>
            Compare multiple growth and infrastructure configurations
            to evaluate capacity, resource utilization and estimated costs.
          </p>
        </div>

        <button
          type="button"
          className="sc-primary-button"
          onClick={handleRun}
          disabled={loading}
        >
          {loading ? (
            <RefreshCw size={17} className="sc-spin" />
          ) : (
            <Play size={17} />
          )}

          {loading ? "Comparing..." : "Compare Scenarios"}
        </button>
      </div>

      {/* SUMMARY CARDS */}
      <div className="sc-summary-grid">

        <div className="sc-summary-card">
          <div className="sc-summary-icon blue">
            <Users size={21} />
          </div>

          <div>
            <span>Total Planned Users</span>
            <strong>{formatNumber(totalUsers)}</strong>
            <small>Across configured scenarios</small>
          </div>
        </div>

        <div className="sc-summary-card">
          <div className="sc-summary-icon purple">
            <BarChart3 size={21} />
          </div>

          <div>
            <span>Scenarios Configured</span>
            <strong>{scenarios.length} / 5</strong>
            <small>Minimum 2 required</small>
          </div>
        </div>

        <div className="sc-summary-card">
          <div className="sc-summary-icon green">
            <CircleDollarSign size={21} />
          </div>

          <div>
            <span>Combined Monthly Cost</span>
            <strong>
              {outcomes.length
                ? formatCurrency(totalMonthlyCost)
                : "—"}
            </strong>
            <small>
              {outcomes.length
                ? "From comparison results"
                : "Run comparison to calculate"}
            </small>
          </div>
        </div>

        <div className="sc-summary-card">
          <div className="sc-summary-icon orange">
            <Server size={21} />
          </div>

          <div>
            <span>Total Required Servers</span>
            <strong>
              {outcomes.length ? formatNumber(totalServers) : "—"}
            </strong>
            <small>
              {outcomes.length
                ? "Estimated infrastructure"
                : "Awaiting simulation"}
            </small>
          </div>
        </div>

      </div>

      {/* ALERTS */}
      {error && (
        <div className="sc-alert error">
          <AlertCircle size={18} />
          {error}
        </div>
      )}

      {success && (
        <div className="sc-alert success">
          <CheckCircle2 size={18} />
          {success}
        </div>
      )}

      {/* CONFIGURATION */}
      <section className="sc-section">

        <div className="sc-section-header">
          <div>
            <span className="sc-section-label">CONFIGURATION</span>
            <h2>Configure Your Scenarios</h2>
            <p>
              Define expected traffic and infrastructure for each
              growth stage.
            </p>
          </div>

          <span className="sc-count-badge">
            {scenarios.length} / 5 scenarios
          </span>
        </div>

        <div className="sc-scenario-list">

          {scenarios.map((scenario, idx) => (
            <div className="sc-scenario-card" key={idx}>

              <div className="sc-scenario-top">
                <div className="sc-scenario-identity">
                  <div
                    className="sc-scenario-number"
                    style={{
                      background: `${SCENARIO_COLORS[idx]}15`,
                      color: SCENARIO_COLORS[idx],
                    }}
                  >
                    {String(idx + 1).padStart(2, "0")}
                  </div>

                  <div>
                    <span className="sc-scenario-label">
                      SCENARIO {idx + 1}
                    </span>
                    <strong>{scenario.name || "Unnamed Scenario"}</strong>
                  </div>
                </div>

                <button
                  type="button"
                  className="sc-remove-button"
                  onClick={() => removeScenario(idx)}
                  disabled={scenarios.length <= 2}
                  title="Remove scenario"
                  aria-label={`Remove ${scenario.name}`}
                >
                  <Trash2 size={17} />
                </button>
              </div>

              <div className="sc-fields-grid">

                <div className="sc-field">
                  <label>Scenario Name</label>
                  <input
                    type="text"
                    value={scenario.name}
                    maxLength={40}
                    onChange={(e) =>
                      updateRow(idx, "name", e.target.value)
                    }
                    placeholder="Enter scenario name"
                  />
                </div>

                <div className="sc-field">
                  <label>
                    <Users size={14} />
                    Expected Users
                  </label>

                  <input
                    type="number"
                    min="1"
                    value={scenario.users}
                    onChange={(e) =>
                      updateRow(idx, "users", e.target.value)
                    }
                    placeholder="1000"
                  />
                </div>

                <div className="sc-field">
                  <label>
                    <Activity size={14} />
                    Requests / User / Day
                  </label>

                  <input
                    type="number"
                    min="1"
                    value={scenario.requests_per_user_day}
                    onChange={(e) =>
                      updateRow(
                        idx,
                        "requests_per_user_day",
                        e.target.value
                      )
                    }
                    placeholder="12"
                  />
                </div>

                <div className="sc-field">
                  <label>
                    <TrendingUp size={14} />
                    Peak Multiplier
                  </label>

                  <input
                    type="number"
                    min="0.1"
                    step="0.5"
                    value={scenario.peak_multiplier}
                    onChange={(e) =>
                      updateRow(
                        idx,
                        "peak_multiplier",
                        e.target.value
                      )
                    }
                    placeholder="2"
                  />
                </div>

                <div className="sc-field">
                  <label>
                    <Server size={14} />
                    Server Tier
                  </label>

                  <select
                    value={scenario.server_type}
                    onChange={(e) =>
                      updateRow(idx, "server_type", e.target.value)
                    }
                  >
                    {SERVER_TIERS.map((tier) => (
                      <option
                        value={tier.value}
                        key={tier.value}
                      >
                        {tier.label}
                      </option>
                    ))}
                  </select>

                  <small>
                    {
                      SERVER_TIERS.find(
                        (tier) => tier.value === scenario.server_type
                      )?.description
                    }
                  </small>
                </div>

              </div>

              <div className="sc-scenario-footer">
                <span
                  className="sc-status-dot"
                  style={{
                    background: SCENARIO_COLORS[idx],
                  }}
                />
                <span>Ready for comparison</span>
              </div>

            </div>
          ))}

        </div>

        <div className="sc-configuration-footer">
          <button
            type="button"
            className="sc-add-button"
            onClick={addScenario}
            disabled={scenarios.length >= 5}
          >
            <Plus size={18} />
            Add Scenario
          </button>

          <span>
            You can configure between 2 and 5 scenarios.
          </span>
        </div>

      </section>

      {/* RESULTS */}
      {outcomes.length > 0 && (
        <>

          <section className="sc-section">

            <div className="sc-section-header">
              <div>
                <span className="sc-section-label">
                  COMPARISON RESULTS
                </span>

                <h2>Infrastructure Cost Analysis</h2>

                <p>
                  Compare the estimated monthly infrastructure
                  costs across your scenarios.
                </p>
              </div>

              <span className="sc-result-badge">
                <CheckCircle2 size={15} />
                Analysis complete
              </span>
            </div>

            {/* RESULT INSIGHTS */}
            <div className="sc-insight-grid">

              <div className="sc-insight-card">
                <div className="sc-insight-icon green">
                  <Gauge size={19} />
                </div>

                <span>Lowest Cost Scenario</span>

                <strong>
                  {bestScenario?.name || "—"}
                </strong>

                <small>
                  {formatCurrency(bestScenario?.monthly_cost)}
                  {" / month"}
                </small>
              </div>

              <div className="sc-insight-card">
                <div className="sc-insight-icon blue">
                  <Cpu size={19} />
                </div>

                <span>Total CPU Cores</span>

                <strong>
                  {formatNumber(
                    outcomes.reduce(
                      (total, row) =>
                        total + Number(row.estimated_cpu_cores || 0),
                      0
                    )
                  )}
                </strong>

                <small>Across all scenarios</small>
              </div>

              <div className="sc-insight-card">
                <div className="sc-insight-icon purple">
                  <Server size={19} />
                </div>

                <span>Total RAM</span>

                <strong>
                  {formatNumber(
                    outcomes.reduce(
                      (total, row) =>
                        total + Number(row.estimated_ram_gb || 0),
                      0
                    )
                  )} GB
                </strong>

                <small>Estimated memory requirement</small>
              </div>

            </div>

            {/* COST CHART */}
            <div className="sc-chart-container">
              <div className="sc-chart-heading">
                <div>
                  <h3>Monthly Cost Comparison</h3>
                  <p>Estimated infrastructure cost in USD</p>
                </div>

                <span className="sc-chart-unit">USD / MONTH</span>
              </div>

              <div className="sc-chart">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={chartData}
                    margin={{
                      top: 15,
                      right: 20,
                      left: 10,
                      bottom: 5,
                    }}
                  >
                    <CartesianGrid
                      strokeDasharray="3 3"
                      vertical={false}
                      stroke="#e9edf5"
                    />

                    <XAxis
                      dataKey="name"
                      tick={{ fill: "#64748b", fontSize: 12 }}
                      axisLine={false}
                      tickLine={false}
                    />

                    <YAxis
                      tick={{ fill: "#64748b", fontSize: 12 }}
                      axisLine={false}
                      tickLine={false}
                    />

                    <Tooltip
                      formatter={(value) => [
                        formatCurrency(value),
                        "Monthly Cost",
                      ]}
                      contentStyle={{
                        borderRadius: "12px",
                        border: "1px solid #e2e8f0",
                      }}
                    />

                    <Legend />

                    <Bar
                      dataKey="monthly_cost"
                      name="Monthly Cost"
                      fill="#2563eb"
                      radius={[7, 7, 0, 0]}
                      maxBarSize={75}
                    />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

          </section>

          {/* DETAILED TABLE */}
          <section className="sc-section">

            <div className="sc-section-header">
              <div>
                <span className="sc-section-label">
                  DETAILED ANALYSIS
                </span>

                <h2>Scenario Breakdown</h2>

                <p>
                  Detailed infrastructure and cost estimates
                  returned by the comparison engine.
                </p>
              </div>
            </div>

            <div className="sc-table-wrapper">
              <table className="sc-results-table">
                <thead>
                  <tr>
                    <th>Scenario</th>
                    <th>Users</th>
                    <th>Peak RPS</th>
                    <th>Servers</th>
                    <th>CPU Cores</th>
                    <th>RAM</th>
                    <th>Monthly Cost</th>
                    <th>Yearly Cost</th>
                  </tr>
                </thead>

                <tbody>
                  {outcomes.map((row, idx) => (
                    <tr key={`${row.name}-${idx}`}>

                      <td>
                        <div className="sc-table-scenario">
                          <span
                            style={{
                              background: SCENARIO_COLORS[
                                idx % SCENARIO_COLORS.length
                              ],
                            }}
                          />
                          <strong>{row.name}</strong>
                        </div>
                      </td>

                      <td>{formatNumber(row.users)}</td>
                      <td>{formatNumber(row.peak_rps)}</td>

                      <td>
                        {formatNumber(row.required_servers)}
                        <small>{row.server_type}</small>
                      </td>

                      <td>
                        {formatNumber(row.estimated_cpu_cores)}
                      </td>

                      <td>
                        {formatNumber(row.estimated_ram_gb)} GB
                      </td>

                      <td className="sc-cost-cell">
                        {formatCurrency(row.monthly_cost)}
                      </td>

                      <td>
                        {formatCurrency(row.yearly_cost)}
                      </td>

                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

          </section>

        </>
      )}

      {/* EMPTY STATE */}
      {outcomes.length === 0 && !loading && (
        <div className="sc-empty-state">
          <div className="sc-empty-icon">
            <BarChart3 size={30} />
          </div>

          <h3>Your comparison results will appear here</h3>

          <p>
            Configure at least two scenarios and click
            Compare Scenarios to analyze infrastructure
            requirements and estimated costs.
          </p>
        </div>
      )}

    </div>
  );
}
