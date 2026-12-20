
import { useMemo, useState } from "react";
import {
  Activity,
  Clock,
  Gauge,
  Cpu,
  MemoryStick,
  AlertTriangle,
  CheckCircle,
  Zap,
  RefreshCw,
} from "lucide-react";
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  CartesianGrid,
  XAxis,
  YAxis,
  Tooltip,
} from "recharts";
import "./PerformanceAnalysis.css";

function PerformanceAnalysis() {
  const [avgResponse, setAvgResponse] = useState(250);
  const [minResponse, setMinResponse] = useState(80);
  const [maxResponse, setMaxResponse] = useState(900);
  const [requests, setRequests] = useState(1200);
  const [errors, setErrors] = useState(12);
  const [cpu, setCpu] = useState(55);
  const [memory, setMemory] = useState(62);

  const result = useMemo(() => {
    const average = Math.max(0, Number(avgResponse) || 0);
    const minimum = Math.max(0, Number(minResponse) || 0);
    const maximum = Math.max(0, Number(maxResponse) || 0);
    const totalRequests = Math.max(0, Number(requests) || 0);
    const totalErrors = Math.min(
      totalRequests,
      Math.max(0, Number(errors) || 0)
    );
    const cpuUsage = Math.min(100, Math.max(0, Number(cpu) || 0));
    const memoryUsage = Math.min(100, Math.max(0, Number(memory) || 0));

    const errorRate =
      totalRequests > 0 ? (totalErrors / totalRequests) * 100 : 0;

    const throughput = totalRequests / 60;

    const responseScore = Math.max(
      0,
      100 - (average / 1000) * 100
    );

    const errorScore = Math.max(0, 100 - errorRate * 20);
    const cpuScore = Math.max(0, 100 - cpuUsage);
    const memoryScore = Math.max(0, 100 - memoryUsage);

    const score = Math.round(
      responseScore * 0.35 +
      errorScore * 0.25 +
      cpuScore * 0.20 +
      memoryScore * 0.20
    );

    const bottlenecks = [];

    if (average > 500) {
      bottlenecks.push("High average response time");
    }

    if (maximum > 1500) {
      bottlenecks.push("Very slow peak response time");
    }

    if (errorRate > 2) {
      bottlenecks.push("High application error rate");
    }

    if (cpuUsage > 80) {
      bottlenecks.push("High CPU utilization");
    }

    if (memoryUsage > 85) {
      bottlenecks.push("High memory utilization");
    }

    if (
      minimum > average ||
      average > maximum
    ) {
      bottlenecks.push("Response time values are inconsistent");
    }

    return {
      errorRate,
      throughput,
      score,
      bottlenecks,
      cpuUsage,
      memoryUsage,
      average,
      minimum,
      maximum,
    };
  }, [
    avgResponse,
    minResponse,
    maxResponse,
    requests,
    errors,
    cpu,
    memory,
  ]);

  const recommendations = [];

  if (result.average > 500) {
    recommendations.push({
      title: "Improve API response time",
      description:
        "Review slow database queries, API calls and unnecessary processing.",
      priority: "High",
    });
  }

  if (result.errorRate > 2) {
    recommendations.push({
      title: "Investigate application errors",
      description:
        "Inspect server logs, failed requests and exception handling.",
      priority: "High",
    });
  }

  if (result.cpuUsage > 80) {
    recommendations.push({
      title: "Optimize CPU utilization",
      description:
        "Profile CPU-intensive operations and review background tasks.",
      priority: "High",
    });
  }

  if (result.memoryUsage > 85) {
    recommendations.push({
      title: "Reduce memory consumption",
      description:
        "Check memory leaks, large objects and caching strategies.",
      priority: "High",
    });
  }

  if (recommendations.length === 0) {
    recommendations.push({
      title: "Continue performance monitoring",
      description:
        "Current sample metrics do not cross the configured warning thresholds.",
      priority: "Normal",
    });
  }

  const chartData = [
    { time: "09:00", response: result.minimum },
    { time: "10:00", response: result.average * 0.85 },
    { time: "11:00", response: result.average },
    { time: "12:00", response: result.maximum * 0.7 },
    { time: "13:00", response: result.average * 1.1 },
    { time: "14:00", response: result.maximum },
    { time: "15:00", response: result.average * 0.9 },
  ];

  const scoreLabel =
    result.score >= 85
      ? "Excellent"
      : result.score >= 70
      ? "Good"
      : result.score >= 50
      ? "Needs Improvement"
      : "Poor";

  const resetMetrics = () => {
    setAvgResponse(250);
    setMinResponse(80);
    setMaxResponse(900);
    setRequests(1200);
    setErrors(12);
    setCpu(55);
    setMemory(62);
  };

  return (
    <div className="pa-page">
      <div className="pa-header">
        <div>
          <span className="pa-eyebrow">APPLICATION MONITORING</span>
          <h1>Performance Analysis</h1>
          <p>
            Evaluate response time, throughput, errors and resource usage.
          </p>
        </div>

        <button className="pa-reset-btn" onClick={resetMetrics}>
          <RefreshCw size={16} />
          Reset Metrics
        </button>
      </div>

      <div className="pa-score-card">
        <div>
          <span className="pa-label">Overall Performance Score</span>
          <div className="pa-score">
            {result.score}
            <small>/100</small>
          </div>
          <strong>{scoreLabel}</strong>
          <p>Calculated from the metrics entered below.</p>
        </div>

        <div className="pa-score-icon">
          <Gauge size={42} />
        </div>
      </div>

      <div className="pa-metrics-grid">
        <div className="pa-metric-card">
          <Clock />
          <span>Average Response Time</span>
          <strong>{result.average} ms</strong>
        </div>

        <div className="pa-metric-card">
          <Activity />
          <span>Throughput</span>
          <strong>{result.throughput.toFixed(2)} req/sec</strong>
        </div>

        <div className="pa-metric-card">
          <AlertTriangle />
          <span>Error Rate</span>
          <strong>{result.errorRate.toFixed(2)}%</strong>
        </div>

        <div className="pa-metric-card">
          <Zap />
          <span>Maximum Response</span>
          <strong>{result.maximum} ms</strong>
        </div>
      </div>

      <div className="pa-main-grid">
        <section className="pa-card">
          <div className="pa-section-heading">
            <div>
              <h2>Performance Metrics</h2>
              <p>Enter your application's measured values.</p>
            </div>
            <Activity size={22} />
          </div>

          <div className="pa-input-grid">
            <div className="pa-field">
              <label>Average Response Time (ms)</label>
              <input
                type="number"
                min="0"
                value={avgResponse}
                onChange={(e) => setAvgResponse(e.target.value)}
              />
            </div>

            <div className="pa-field">
              <label>Minimum Response Time (ms)</label>
              <input
                type="number"
                min="0"
                value={minResponse}
                onChange={(e) => setMinResponse(e.target.value)}
              />
            </div>

            <div className="pa-field">
              <label>Maximum Response Time (ms)</label>
              <input
                type="number"
                min="0"
                value={maxResponse}
                onChange={(e) => setMaxResponse(e.target.value)}
              />
            </div>

            <div className="pa-field">
              <label>Total Requests (last 60 seconds)</label>
              <input
                type="number"
                min="0"
                value={requests}
                onChange={(e) => setRequests(e.target.value)}
              />
            </div>

            <div className="pa-field">
              <label>Failed Requests</label>
              <input
                type="number"
                min="0"
                value={errors}
                onChange={(e) => setErrors(e.target.value)}
              />
            </div>

            <div className="pa-field">
              <label>CPU Usage (%)</label>
              <input
                type="number"
                min="0"
                max="100"
                value={cpu}
                onChange={(e) => setCpu(e.target.value)}
              />
            </div>

            <div className="pa-field">
              <label>Memory Usage (%)</label>
              <input
                type="number"
                min="0"
                max="100"
                value={memory}
                onChange={(e) => setMemory(e.target.value)}
              />
            </div>
          </div>
        </section>

        <section className="pa-card">
          <div className="pa-section-heading">
            <div>
              <h2>Response Time Trend</h2>
              <p>Illustrative trend generated from entered values.</p>
            </div>
            <Clock size={22} />
          </div>

          <div className="pa-chart">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={chartData}>
                <defs>
                  <linearGradient
                    id="responseGradient"
                    x1="0"
                    y1="0"
                    x2="0"
                    y2="1"
                  >
                    <stop
                      offset="0%"
                      stopColor="#2869d8"
                      stopOpacity={0.25}
                    />
                    <stop
                      offset="100%"
                      stopColor="#2869d8"
                      stopOpacity={0.02}
                    />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#e9eef5" />
                <XAxis dataKey="time" />
                <YAxis />
                <Tooltip />
                <Area
                  type="monotone"
                  dataKey="response"
                  stroke="#2869d8"
                  fill="url(#responseGradient)"
                  strokeWidth={3}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
          <small className="pa-chart-note">
            This is a generated illustration, not historical monitoring data.
          </small>
        </section>
      </div>

      <div className="pa-resource-grid">
        <div className="pa-card pa-resource-card">
          <Cpu size={23} />
          <div>
            <span>CPU Utilization</span>
            <strong>{result.cpuUsage}%</strong>
            <div className="pa-progress">
              <div
                style={{ width: `${result.cpuUsage}%` }}
                className={result.cpuUsage > 80 ? "pa-danger" : ""}
              />
            </div>
          </div>
        </div>

        <div className="pa-card pa-resource-card">
          <MemoryStick size={23} />
          <div>
            <span>Memory Utilization</span>
            <strong>{result.memoryUsage}%</strong>
            <div className="pa-progress">
              <div
                style={{ width: `${result.memoryUsage}%` }}
                className={result.memoryUsage > 85 ? "pa-danger" : ""}
              />
            </div>
          </div>
        </div>
      </div>

      <div className="pa-bottom-grid">
        <section className="pa-card">
          <h2>Detected Bottlenecks</h2>

          {result.bottlenecks.length > 0 ? (
            result.bottlenecks.map((item, index) => (
              <div className="pa-warning-item" key={index}>
                <AlertTriangle size={18} />
                <span>{item}</span>
              </div>
            ))
          ) : (
            <div className="pa-success-item">
              <CheckCircle size={19} />
              No configured warning thresholds were exceeded.
            </div>
          )}
        </section>

        <section className="pa-card">
          <h2>Optimization Recommendations</h2>

          {recommendations.map((item, index) => (
            <div className="pa-recommendation" key={index}>
              <div>
                <strong>{item.title}</strong>
                <p>{item.description}</p>
              </div>
              <span className={item.priority === "High" ? "pa-high" : "pa-normal"}>
                {item.priority}
              </span>
            </div>
          ))}
        </section>
      </div>

      <div className="pa-disclaimer">
        <AlertTriangle size={18} />
        <p>
          <strong>Important:</strong> This module currently uses manually
          entered sample metrics and illustrative chart data. It does not
          automatically monitor a live application. Real performance analysis
          will require backend monitoring and measured application data.
        </p>
      </div>
    </div>
  );
}

export default PerformanceAnalysis;
