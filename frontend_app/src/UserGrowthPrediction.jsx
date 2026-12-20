
import { useMemo, useState } from "react";
import {
  Users,
  TrendingUp,
  CalendarDays,
  Target,
  RefreshCw,
  ArrowUpRight
} from "lucide-react";
import {
  ResponsiveContainer,
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend
} from "recharts";

import "./UserGrowthPrediction.css";

function UserGrowthPrediction({ onNavigate }) {
  const [currentUsers, setCurrentUsers] = useState(1000);
  const [monthlyNewUsers, setMonthlyNewUsers] = useState(200);
  const [growthRate, setGrowthRate] = useState(10);
  const [months, setMonths] = useState(12);

  const forecast = useMemo(() => {
    const results = [];

    let conservative = Number(currentUsers);
    let realistic = Number(currentUsers);
    let optimistic = Number(currentUsers);

    for (let month = 0; month <= Number(months); month++) {
      if (month > 0) {
        conservative =
          conservative * (1 + Math.max(0, growthRate - 5) / 100) +
          monthlyNewUsers * 0.7;

        realistic =
          realistic * (1 + growthRate / 100) + monthlyNewUsers;

        optimistic =
          optimistic * (1 + (growthRate + 5) / 100) +
          monthlyNewUsers * 1.3;
      }

      results.push({
        month: month === 0 ? "Now" : `Month ${month}`,
        Conservative: Math.round(conservative),
        Realistic: Math.round(realistic),
        Optimistic: Math.round(optimistic)
      });
    }

    return results;
  }, [currentUsers, monthlyNewUsers, growthRate, months]);

  const finalForecast = forecast[forecast.length - 1];

  const growthPercentage =
    currentUsers > 0
      ? (
          ((finalForecast.Realistic - currentUsers) / currentUsers) *
          100
        ).toFixed(1)
      : "0.0";

  const formatNumber = (value) =>
    Number(value).toLocaleString("en-US");

  const resetValues = () => {
    setCurrentUsers(1000);
    setMonthlyNewUsers(200);
    setGrowthRate(10);
    setMonths(12);
  };

  return (
    <div className="growth-page">
      <div className="growth-header">
        <div>
          <span className="growth-eyebrow">
            APPSCALE / GROWTH ENGINE
          </span>
          <h1>User Growth Prediction</h1>
          <p>
            Forecast your application's potential user growth
            using customizable growth assumptions.
          </p>
        </div>

        <button className="growth-reset" onClick={resetValues}>
          <RefreshCw size={16} />
          Reset
        </button>
      </div>

      <div className="growth-notice">
        <TrendingUp size={20} />
        <div>
          <strong>Forecast simulation</strong>
          <p>
            Results are mathematical estimates based on your inputs,
            not predictions trained on historical user data.
          </p>
        </div>
      </div>

      <div className="growth-layout">
        <section className="growth-input-panel">
          <div className="growth-panel-heading">
            <Target size={20} />
            <h2>Growth assumptions</h2>
          </div>

          <div className="growth-field">
            <label htmlFor="current-users">
              Current total users
            </label>
            <input
              id="current-users"
              type="number"
              min="1"
              value={currentUsers}
              onChange={(e) =>
                setCurrentUsers(Math.max(1, Number(e.target.value)))
              }
            />
          </div>

          <div className="growth-field">
            <label htmlFor="monthly-users">
              Monthly new users
            </label>
            <input
              id="monthly-users"
              type="number"
              min="0"
              value={monthlyNewUsers}
              onChange={(e) =>
                setMonthlyNewUsers(Math.max(0, Number(e.target.value)))
              }
            />
          </div>

          <div className="growth-field">
            <div className="growth-label-row">
              <label htmlFor="growth-rate">
                Monthly growth rate
              </label>
              <strong>{growthRate}%</strong>
            </div>
            <input
              id="growth-rate"
              type="range"
              min="0"
              max="50"
              step="1"
              value={growthRate}
              onChange={(e) => setGrowthRate(Number(e.target.value))}
            />
            <div className="growth-range-labels">
              <span>0%</span>
              <span>50%</span>
            </div>
          </div>

          <div className="growth-field">
            <label htmlFor="forecast-months">
              Forecast duration
            </label>
            <select
              id="forecast-months"
              value={months}
              onChange={(e) => setMonths(Number(e.target.value))}
            >
              <option value={3}>3 Months</option>
              <option value={6}>6 Months</option>
              <option value={12}>12 Months</option>
              <option value={24}>24 Months</option>
            </select>
          </div>
        </section>

        <section className="growth-results">
          <div className="growth-panel-heading">
            <TrendingUp size={20} />
            <h2>Prediction overview</h2>
          </div>

          <div className="growth-metrics">
            <div className="growth-metric-card">
              <span>Current Users</span>
              <strong>{formatNumber(currentUsers)}</strong>
              <Users size={20} />
            </div>

            <div className="growth-metric-card">
              <span>Predicted Users</span>
              <strong>{formatNumber(finalForecast.Realistic)}</strong>
              <TrendingUp size={20} />
            </div>

            <div className="growth-metric-card">
              <span>Expected Growth</span>
              <strong>{growthPercentage}%</strong>
              <ArrowUpRight size={20} />
            </div>
          </div>

          <div className="growth-chart-card">
            <div className="growth-chart-heading">
              <div>
                <h3>User growth forecast</h3>
                <p>Estimated users over {months} months</p>
              </div>
              <CalendarDays size={21} />
            </div>

            <div className="growth-chart">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart
                  data={forecast}
                  margin={{
                    top: 15,
                    right: 15,
                    left: 5,
                    bottom: 5
                  }}
                >
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="month" />
                  <YAxis
                    tickFormatter={(value) =>
                      value >= 1000
                        ? `${(value / 1000).toFixed(0)}k`
                        : value
                    }
                  />
                  <Tooltip
                    formatter={(value) => formatNumber(value)}
                  />
                  <Legend />
                  <Line
                    type="monotone"
                    dataKey="Conservative"
                    stroke="#e69b39"
                    strokeWidth={2}
                    dot={false}
                  />
                  <Line
                    type="monotone"
                    dataKey="Realistic"
                    stroke="#2869d8"
                    strokeWidth={3}
                    dot={false}
                  />
                  <Line
                    type="monotone"
                    dataKey="Optimistic"
                    stroke="#24a36a"
                    strokeWidth={2}
                    dot={false}
                  />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </div>
        </section>
      </div>

      <section className="growth-scenarios">
        <h2>Scenario comparison</h2>
        <p>Estimated user count at the end of your selected period.</p>

        <div className="growth-scenario-grid">
          <div className="growth-scenario-card conservative">
            <span>Conservative</span>
            <strong>{formatNumber(finalForecast.Conservative)}</strong>
            <small>Lower growth assumption</small>
          </div>

          <div className="growth-scenario-card realistic">
            <span>Realistic</span>
            <strong>{formatNumber(finalForecast.Realistic)}</strong>
            <small>Based on your entered growth rate</small>
          </div>

          <div className="growth-scenario-card optimistic">
            <span>Optimistic</span>
            <strong>{formatNumber(finalForecast.Optimistic)}</strong>
            <small>Higher growth assumption</small>
          </div>
        </div>
      </section>

      <div className="growth-footer">
        <div>
          <h3>Continue your AppScale analysis</h3>
          <p>Explore traffic and server capacity planning next.</p>
        </div>

        <button
          onClick={() => onNavigate?.("Traffic Prediction")}
        >
          Continue <ArrowUpRight size={17} />
        </button>
      </div>
    </div>
  );
}

export default UserGrowthPrediction;
