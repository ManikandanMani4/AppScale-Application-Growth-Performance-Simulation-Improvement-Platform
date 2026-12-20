
import { useMemo, useState } from "react";
import {
  Activity,
  Users,
  Globe,
  Zap,
  RefreshCw,
  TrendingUp,
  Server
} from "lucide-react";
import {
  ResponsiveContainer,
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  AreaChart,
  Area
} from "recharts";

import "./TrafficPrediction.css";

function TrafficPrediction({ onNavigate }) {
  const [dailyVisitors, setDailyVisitors] = useState(1000);
  const [requestsPerUser, setRequestsPerUser] = useState(20);
  const [growthRate, setGrowthRate] = useState(5);
  const [days, setDays] = useState(30);
  const [peakMultiplier, setPeakMultiplier] = useState(2);

  const trafficData = useMemo(() => {
    const data = [];

    for (let day = 0; day <= days; day++) {
      const growthFactor = Math.pow(
        1 + growthRate / 100,
        day / 30
      );

      const visitors = dailyVisitors * growthFactor;
      const requests = visitors * requestsPerUser;

      data.push({
        day: day === 0 ? "Today" : `Day ${day}`,
        visitors: Math.round(visitors),
        requests: Math.round(requests),
        low: Math.round(requests * 0.7),
        expected: Math.round(requests),
        peak: Math.round(requests * peakMultiplier)
      });
    }

    return data;
  }, [dailyVisitors, requestsPerUser, growthRate, days, peakMultiplier]);

  const lastDay = trafficData[trafficData.length - 1];

  const averageDailyRequests =
    dailyVisitors * requestsPerUser;

  const peakDailyRequests =
    Math.round(lastDay.requests * peakMultiplier);

  // Illustrative peak RPS estimate assuming peak traffic
  // is distributed across a 1-hour busy period.
  const estimatedPeakRps = Math.ceil(
    peakDailyRequests / 3600
  );

  const formatNumber = (value) =>
    Number(value).toLocaleString("en-US");

  const resetValues = () => {
    setDailyVisitors(1000);
    setRequestsPerUser(20);
    setGrowthRate(5);
    setDays(30);
    setPeakMultiplier(2);
  };

  return (
    <div className="traffic-page">
      <div className="traffic-header">
        <div>
          <span className="traffic-eyebrow">
            APPSCALE / TRAFFIC ENGINE
          </span>
          <h1>Traffic Prediction</h1>
          <p>
            Forecast visitors, application requests and peak traffic
            under different growth assumptions.
          </p>
        </div>

        <button className="traffic-reset" onClick={resetValues}>
          <RefreshCw size={16} />
          Reset
        </button>
      </div>

      <div className="traffic-notice">
        <Activity size={20} />
        <div>
          <strong>Traffic simulation</strong>
          <p>
            Estimates are calculated from your inputs. They are not
            based on actual server logs or historical monitoring data.
          </p>
        </div>
      </div>

      <div className="traffic-layout">
        <section className="traffic-input-panel">
          <div className="traffic-section-title">
            <Zap size={20} />
            <h2>Traffic assumptions</h2>
          </div>

          <div className="traffic-field">
            <label htmlFor="daily-visitors">
              Current daily visitors
            </label>
            <input
              id="daily-visitors"
              type="number"
              min="1"
              value={dailyVisitors}
              onChange={(e) =>
                setDailyVisitors(Math.max(1, Number(e.target.value)))
              }
            />
          </div>

          <div className="traffic-field">
            <label htmlFor="requests-per-user">
              Average requests per user
            </label>
            <input
              id="requests-per-user"
              type="number"
              min="1"
              value={requestsPerUser}
              onChange={(e) =>
                setRequestsPerUser(Math.max(1, Number(e.target.value)))
              }
            />
          </div>

          <div className="traffic-field">
            <div className="traffic-label-row">
              <label htmlFor="traffic-growth">
                Monthly traffic growth
              </label>
              <strong>{growthRate}%</strong>
            </div>

            <input
              id="traffic-growth"
              type="range"
              min="0"
              max="50"
              value={growthRate}
              onChange={(e) =>
                setGrowthRate(Number(e.target.value))
              }
            />
            <div className="traffic-range-labels">
              <span>0%</span>
              <span>50%</span>
            </div>
          </div>

          <div className="traffic-field">
            <label htmlFor="traffic-days">
              Forecast duration
            </label>
            <select
              id="traffic-days"
              value={days}
              onChange={(e) => setDays(Number(e.target.value))}
            >
              <option value={7}>7 Days</option>
              <option value={30}>30 Days</option>
              <option value={90}>90 Days</option>
              <option value={180}>180 Days</option>
            </select>
          </div>

          <div className="traffic-field">
            <div className="traffic-label-row">
              <label htmlFor="peak-multiplier">
                Peak traffic multiplier
              </label>
              <strong>{peakMultiplier}x</strong>
            </div>

            <input
              id="peak-multiplier"
              type="range"
              min="1"
              max="5"
              step="0.5"
              value={peakMultiplier}
              onChange={(e) =>
                setPeakMultiplier(Number(e.target.value))
              }
            />
            <div className="traffic-range-labels">
              <span>1x</span>
              <span>5x</span>
            </div>
          </div>
        </section>

        <section className="traffic-results">
          <div className="traffic-section-title">
            <TrendingUp size={20} />
            <h2>Traffic overview</h2>
          </div>

          <div className="traffic-metrics">
            <div className="traffic-metric-card">
              <span>Daily Visitors</span>
              <strong>{formatNumber(dailyVisitors)}</strong>
              <Users size={20} />
            </div>

            <div className="traffic-metric-card">
              <span>Daily Requests</span>
              <strong>{formatNumber(averageDailyRequests)}</strong>
              <Globe size={20} />
            </div>

            <div className="traffic-metric-card">
              <span>Estimated Peak RPS</span>
              <strong>{formatNumber(estimatedPeakRps)}</strong>
              <Server size={20} />
            </div>
          </div>

          <div className="traffic-chart-card">
            <div className="traffic-chart-heading">
              <div>
                <h3>Traffic growth forecast</h3>
                <p>Daily visitors over {days} days</p>
              </div>
              <Activity size={21} />
            </div>

            <div className="traffic-chart">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={trafficData}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis
                    dataKey="day"
                    interval="preserveStartEnd"
                  />
                  <YAxis />
                  <Tooltip
                    formatter={(value) => formatNumber(value)}
                  />
                  <Area
                    type="monotone"
                    dataKey="visitors"
                    stroke="#2869d8"
                    fill="#dce9ff"
                    strokeWidth={2}
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </div>
        </section>
      </div>

      <section className="traffic-scenarios">
        <h2>Traffic scenario comparison</h2>
        <p>
          Estimated requests per day at the end of the selected period.
        </p>

        <div className="traffic-scenario-grid">
          <div className="traffic-scenario-card low">
            <span>Low Traffic</span>
            <strong>{formatNumber(lastDay.low)}</strong>
            <small>70% of expected traffic</small>
          </div>

          <div className="traffic-scenario-card expected">
            <span>Expected Traffic</span>
            <strong>{formatNumber(lastDay.expected)}</strong>
            <small>Based on your assumptions</small>
          </div>

          <div className="traffic-scenario-card peak">
            <span>Peak Traffic</span>
            <strong>{formatNumber(lastDay.peak)}</strong>
            <small>{peakMultiplier}x expected traffic</small>
          </div>
        </div>
      </section>

      <section className="traffic-chart-card traffic-comparison-chart">
        <div className="traffic-chart-heading">
          <div>
            <h3>Request volume comparison</h3>
            <p>Low, expected and peak daily requests</p>
          </div>
          <TrendingUp size={21} />
        </div>

        <div className="traffic-chart">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={trafficData}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="day" interval="preserveStartEnd" />
              <YAxis />
              <Tooltip
                formatter={(value) => formatNumber(value)}
              />
              <Legend />
              <Line
                type="monotone"
                dataKey="low"
                name="Low"
                stroke="#e69b39"
                dot={false}
              />
              <Line
                type="monotone"
                dataKey="expected"
                name="Expected"
                stroke="#2869d8"
                strokeWidth={2}
                dot={false}
              />
              <Line
                type="monotone"
                dataKey="peak"
                name="Peak"
                stroke="#d64b3f"
                dot={false}
              />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </section>

      <div className="traffic-footer">
        <div>
          <h3>Plan your infrastructure</h3>
          <p>
            Use your traffic estimates to explore server capacity requirements.
          </p>
        </div>

        <button
          onClick={() => onNavigate?.("Server Capacity Planning")}
        >
          Continue <TrendingUp size={17} />
        </button>
      </div>
    </div>
  );
}

export default TrafficPrediction;
