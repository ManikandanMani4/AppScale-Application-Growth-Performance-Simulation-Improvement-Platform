
import { useMemo, useState } from "react";
import {
  Server,
  Users,
  Cpu,
  MemoryStick,
  Gauge,
  AlertTriangle,
  CheckCircle,
  Calculator,
} from "lucide-react";
import "./ServerCapacityPlanning.css";

const SERVER_TYPES = {
  small: {
    name: "Small Server",
    cpu: 2,
    ram: 4,
    capacity: 100,
    price: 25,
  },
  medium: {
    name: "Medium Server",
    cpu: 4,
    ram: 8,
    capacity: 250,
    price: 60,
  },
  large: {
    name: "Large Server",
    cpu: 8,
    ram: 16,
    capacity: 500,
    price: 120,
  },
};

function ServerCapacityPlanning() {
  const [users, setUsers] = useState(1000);
  const [requestsPerUser, setRequestsPerUser] = useState(10);
  const [peakMultiplier, setPeakMultiplier] = useState(3);
  const [cpuPerRequest, setCpuPerRequest] = useState(0.02);
  const [ramPerUser, setRamPerUser] = useState(5);
  const [selectedServer, setSelectedServer] = useState("medium");

  const result = useMemo(() => {
    const safeUsers = Math.max(0, Number(users) || 0);
    const safeRequests = Math.max(0, Number(requestsPerUser) || 0);
    const safePeak = Math.max(1, Number(peakMultiplier) || 1);
    const safeCpu = Math.max(0, Number(cpuPerRequest) || 0);
    const safeRam = Math.max(0, Number(ramPerUser) || 0);

    const averageRps = (safeUsers * safeRequests) / 86400;
    const peakRps = averageRps * safePeak;

    const estimatedCpuCores = Math.ceil(peakRps * safeCpu);
    const estimatedRamGB = Math.ceil(
      (safeUsers * safeRam) / 1024
    );

    const server = SERVER_TYPES[selectedServer];

    const cpuServers = Math.ceil(
      estimatedCpuCores / Math.max(1, server.cpu * 0.7)
    );

    const ramServers = Math.ceil(
      estimatedRamGB / Math.max(1, server.ram * 0.7)
    );

    const trafficServers = Math.ceil(
      peakRps / Math.max(1, server.capacity)
    );

    const requiredServers = Math.max(
      1,
      cpuServers,
      ramServers,
      trafficServers
    );

    const cpuUtilization =
      (estimatedCpuCores / (requiredServers * server.cpu)) * 100;

    const ramUtilization =
      (estimatedRamGB / (requiredServers * server.ram)) * 100;

    return {
      averageRps,
      peakRps,
      estimatedCpuCores,
      estimatedRamGB,
      requiredServers,
      cpuUtilization,
      ramUtilization,
      estimatedMonthlyCost: requiredServers * server.price,
    };
  }, [
    users,
    requestsPerUser,
    peakMultiplier,
    cpuPerRequest,
    ramPerUser,
    selectedServer,
  ]);

  const utilizationStatus = (value) => {
    if (value >= 85) return "high";
    if (value >= 65) return "medium";
    return "low";
  };

  return (
    <div className="scp-page">
      <div className="scp-header">
        <div>
          <span className="scp-eyebrow">INFRASTRUCTURE PLANNING</span>
          <h1>Server Capacity Planning</h1>
          <p>
            Estimate infrastructure requirements for your application's
            expected workload.
          </p>
        </div>
        <div className="scp-header-icon">
          <Server size={30} />
        </div>
      </div>

      <div className="scp-layout">
        <section className="scp-card scp-input-card">
          <h2>
            <Calculator size={20} /> Workload Configuration
          </h2>

          <div className="scp-field">
            <label>Expected Total Users</label>
            <input
              type="number"
              min="0"
              value={users}
              onChange={(e) => setUsers(e.target.value)}
            />
            <small>Total users expected to use the application.</small>
          </div>

          <div className="scp-field">
            <label>Average Requests Per User / Day</label>
            <input
              type="number"
              min="0"
              value={requestsPerUser}
              onChange={(e) => setRequestsPerUser(e.target.value)}
            />
          </div>

          <div className="scp-field">
            <label>Peak Traffic Multiplier</label>
            <input
              type="number"
              min="1"
              max="20"
              value={peakMultiplier}
              onChange={(e) => setPeakMultiplier(e.target.value)}
            />
            <small>For example, 3 means peak traffic is 3 times average.</small>
          </div>

          <div className="scp-field">
            <label>Estimated CPU Cores Per Request</label>
            <input
              type="number"
              min="0"
              step="0.01"
              value={cpuPerRequest}
              onChange={(e) => setCpuPerRequest(e.target.value)}
            />
            <small>Planning assumption, not a measured CPU benchmark.</small>
          </div>

          <div className="scp-field">
            <label>RAM Per Active User (MB)</label>
            <input
              type="number"
              min="0"
              value={ramPerUser}
              onChange={(e) => setRamPerUser(e.target.value)}
            />
          </div>

          <div className="scp-field">
            <label>Server Configuration</label>
            <select
              value={selectedServer}
              onChange={(e) => setSelectedServer(e.target.value)}
            >
              <option value="small">Small - 2 CPU / 4 GB RAM</option>
              <option value="medium">Medium - 4 CPU / 8 GB RAM</option>
              <option value="large">Large - 8 CPU / 16 GB RAM</option>
            </select>
          </div>
        </section>

        <section className="scp-results">
          <div className="scp-card scp-main-result">
            <div className="scp-result-icon">
              <Server size={25} />
            </div>
            <div>
              <span>Estimated Required Servers</span>
              <h2>{result.requiredServers}</h2>
              <small>
                Based on the selected server configuration
              </small>
            </div>
          </div>

          <div className="scp-metrics">
            <div className="scp-card scp-metric">
              <Users size={21} />
              <span>Average Requests / Sec</span>
              <strong>{result.averageRps.toFixed(2)}</strong>
            </div>

            <div className="scp-card scp-metric">
              <Gauge size={21} />
              <span>Peak Requests / Sec</span>
              <strong>{result.peakRps.toFixed(2)}</strong>
            </div>

            <div className="scp-card scp-metric">
              <Cpu size={21} />
              <span>Estimated CPU Cores</span>
              <strong>{result.estimatedCpuCores}</strong>
            </div>

            <div className="scp-card scp-metric">
              <MemoryStick size={21} />
              <span>Estimated RAM</span>
              <strong>{result.estimatedRamGB} GB</strong>
            </div>
          </div>

          <div className="scp-card">
            <h2>Server Utilization</h2>

            <div className="scp-utilization">
              <div className="scp-util-heading">
                <span>CPU Utilization</span>
                <strong>{result.cpuUtilization.toFixed(1)}%</strong>
              </div>
              <div className="scp-progress">
                <div
                  className={`scp-progress-fill ${utilizationStatus(result.cpuUtilization)}`}
                  style={{
                    width: `${Math.min(100, result.cpuUtilization)}%`,
                  }}
                />
              </div>
            </div>

            <div className="scp-utilization">
              <div className="scp-util-heading">
                <span>RAM Utilization</span>
                <strong>{result.ramUtilization.toFixed(1)}%</strong>
              </div>
              <div className="scp-progress">
                <div
                  className={`scp-progress-fill ${utilizationStatus(result.ramUtilization)}`}
                  style={{
                    width: `${Math.min(100, result.ramUtilization)}%`,
                  }}
                />
              </div>
            </div>
          </div>

          <div className="scp-card scp-cost-card">
            <div>
              <span>Illustrative Monthly Server Cost</span>
              <h2>${result.estimatedMonthlyCost}</h2>
              <small>
                Based on sample server prices; not a cloud provider quote.
              </small>
            </div>
          </div>

          <div className="scp-card scp-risk-card">
            {result.cpuUtilization >= 85 ||
            result.ramUtilization >= 85 ? (
              <>
                <AlertTriangle size={22} />
                <div>
                  <strong>High utilization warning</strong>
                  <p>
                    Estimated CPU or RAM usage is high. Consider a larger
                    configuration or additional servers.
                  </p>
                </div>
              </>
            ) : (
              <>
                <CheckCircle size={22} />
                <div>
                  <strong>Capacity estimate generated</strong>
                  <p>
                    Review these estimates against real application
                    measurements before deployment.
                  </p>
                </div>
              </>
            )}
          </div>
        </section>
      </div>

      <div className="scp-disclaimer">
        <AlertTriangle size={18} />
        <p>
          <strong>Planning simulation:</strong> These are simplified estimates
          based on your inputs and illustrative server configurations. Actual
          capacity depends on application architecture, database workload,
          caching, network limits, runtime behavior and real load testing.
          This module does not provision servers or measure a live application.
        </p>
      </div>
    </div>
  );
}

export default ServerCapacityPlanning;
