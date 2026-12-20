
import { useMemo, useState } from "react";
import {
  Calculator,
  Server,
  Database,
  HardDrive,
  Network,
  Cloud,
  TrendingUp,
  AlertTriangle,
  Wallet,
} from "lucide-react";
import "./CostEstimation.css";

const COST_PLANS = {
  basic: {
    name: "Basic Infrastructure",
    multiplier: 0.8,
    description: "Lower-cost configuration for smaller workloads.",
  },
  standard: {
    name: "Standard Infrastructure",
    multiplier: 1,
    description: "Balanced configuration for regular workloads.",
  },
  premium: {
    name: "Premium Infrastructure",
    multiplier: 1.5,
    description: "Higher-capacity planning configuration.",
  },
};

function CostEstimation() {
  const [servers, setServers] = useState(2);
  const [serverPrice, setServerPrice] = useState(60);
  const [databasePrice, setDatabasePrice] = useState(45);
  const [storage, setStorage] = useState(100);
  const [storagePrice, setStoragePrice] = useState(0.10);
  const [bandwidth, setBandwidth] = useState(200);
  const [bandwidthPrice, setBandwidthPrice] = useState(0.08);
  const [additionalServices, setAdditionalServices] = useState(25);
  const [budget, setBudget] = useState(300);
  const [selectedPlan, setSelectedPlan] = useState("standard");

  const plans = COST_PLANS;

  const result = useMemo(() => {
    const safeServers = Math.max(0, Number(servers) || 0);
    const safeServerPrice = Math.max(0, Number(serverPrice) || 0);
    const safeDatabase = Math.max(0, Number(databasePrice) || 0);
    const safeStorage = Math.max(0, Number(storage) || 0);
    const safeStoragePrice = Math.max(0, Number(storagePrice) || 0);
    const safeBandwidth = Math.max(0, Number(bandwidth) || 0);
    const safeBandwidthPrice = Math.max(0, Number(bandwidthPrice) || 0);
    const safeServices = Math.max(0, Number(additionalServices) || 0);

    const plan = COST_PLANS[selectedPlan];

    const compute = safeServers * safeServerPrice * plan.multiplier;
    const database = safeDatabase * plan.multiplier;
    const storageCost = safeStorage * safeStoragePrice;
    const bandwidthCost = safeBandwidth * safeBandwidthPrice;
    const services = safeServices;

    const total =
      compute + database + storageCost + bandwidthCost + services;

    const yearly = total * 12;
    const safeBudget = Math.max(0, Number(budget) || 0);

    return {
      compute,
      database,
      storageCost,
      bandwidthCost,
      services,
      total,
      yearly,
      budget: safeBudget,
      difference: safeBudget - total,
      budgetUsed:
        safeBudget > 0 ? (total / safeBudget) * 100 : 0,
    };
  }, [
    servers,
    serverPrice,
    databasePrice,
    storage,
    storagePrice,
    bandwidth,
    bandwidthPrice,
    additionalServices,
    budget,
    selectedPlan,
  ]);

  const costItems = [
    { name: "Compute / Servers", value: result.compute, icon: Server },
    { name: "Database", value: result.database, icon: Database },
    { name: "Storage", value: result.storageCost, icon: HardDrive },
    { name: "Bandwidth", value: result.bandwidthCost, icon: Network },
    { name: "Additional Services", value: result.services, icon: Cloud },
  ];

  const comparison = [
    {
      name: "Basic",
      value:
        (result.compute / plans[selectedPlan].multiplier) * plans.basic.multiplier +
        (result.database / plans[selectedPlan].multiplier) * plans.basic.multiplier +
        result.storageCost +
        result.bandwidthCost +
        result.services,
    },
    {
      name: "Standard",
      value:
        (result.compute / plans[selectedPlan].multiplier) * plans.standard.multiplier +
        (result.database / plans[selectedPlan].multiplier) * plans.standard.multiplier +
        result.storageCost +
        result.bandwidthCost +
        result.services,
    },
    {
      name: "Premium",
      value:
        (result.compute / plans[selectedPlan].multiplier) * plans.premium.multiplier +
        (result.database / plans[selectedPlan].multiplier) * plans.premium.multiplier +
        result.storageCost +
        result.bandwidthCost +
        result.services,
    },
  ];

  const reset = () => {
    setServers(2);
    setServerPrice(60);
    setDatabasePrice(45);
    setStorage(100);
    setStoragePrice(0.10);
    setBandwidth(200);
    setBandwidthPrice(0.08);
    setAdditionalServices(25);
    setBudget(300);
    setSelectedPlan("standard");
  };

  const money = (value) =>
    "$" + value.toLocaleString("en-US", {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    });

  return (
    <div className="ce-page">
      <div className="ce-header">
        <div>
          <span className="ce-eyebrow">INFRASTRUCTURE FINANCIAL PLANNING</span>
          <h1>Cost Estimation</h1>
          <p>Estimate infrastructure expenses and compare deployment plans.</p>
        </div>

        <button className="ce-reset" onClick={reset}>
          Reset Calculator
        </button>
      </div>

      <div className="ce-summary">
        <div className="ce-summary-icon">
          <Wallet size={28} />
        </div>
        <div>
          <span>Estimated Monthly Infrastructure Cost</span>
          <h2>{money(result.total)}</h2>
          <small>Estimated yearly cost: {money(result.yearly)}</small>
        </div>
      </div>

      <div className="ce-layout">
        <section className="ce-card">
          <h2><Calculator size={19} /> Cost Configuration</h2>

          <div className="ce-field">
            <label>Infrastructure Plan</label>
            <select
              value={selectedPlan}
              onChange={(e) => setSelectedPlan(e.target.value)}
            >
              <option value="basic">Basic</option>
              <option value="standard">Standard</option>
              <option value="premium">Premium</option>
            </select>
            <small>{plans[selectedPlan].description}</small>
          </div>

          <div className="ce-field">
            <label>Number of Servers</label>
            <input
              type="number"
              min="0"
              value={servers}
              onChange={(e) => setServers(e.target.value)}
            />
          </div>

          <div className="ce-field">
            <label>Cost Per Server / Month ($)</label>
            <input
              type="number"
              min="0"
              step="0.01"
              value={serverPrice}
              onChange={(e) => setServerPrice(e.target.value)}
            />
          </div>

          <div className="ce-field">
            <label>Database Monthly Cost ($)</label>
            <input
              type="number"
              min="0"
              step="0.01"
              value={databasePrice}
              onChange={(e) => setDatabasePrice(e.target.value)}
            />
          </div>

          <div className="ce-field">
            <label>Storage Required (GB)</label>
            <input
              type="number"
              min="0"
              value={storage}
              onChange={(e) => setStorage(e.target.value)}
            />
          </div>

          <div className="ce-field">
            <label>Storage Price Per GB / Month ($)</label>
            <input
              type="number"
              min="0"
              step="0.01"
              value={storagePrice}
              onChange={(e) => setStoragePrice(e.target.value)}
            />
          </div>

          <div className="ce-field">
            <label>Monthly Bandwidth (GB)</label>
            <input
              type="number"
              min="0"
              value={bandwidth}
              onChange={(e) => setBandwidth(e.target.value)}
            />
          </div>

          <div className="ce-field">
            <label>Bandwidth Price Per GB ($)</label>
            <input
              type="number"
              min="0"
              step="0.01"
              value={bandwidthPrice}
              onChange={(e) => setBandwidthPrice(e.target.value)}
            />
          </div>

          <div className="ce-field">
            <label>Additional Services / Month ($)</label>
            <input
              type="number"
              min="0"
              value={additionalServices}
              onChange={(e) => setAdditionalServices(e.target.value)}
            />
          </div>

          <div className="ce-field">
            <label>Monthly Budget ($)</label>
            <input
              type="number"
              min="0"
              value={budget}
              onChange={(e) => setBudget(e.target.value)}
            />
          </div>
        </section>

        <section className="ce-results">
          <div className="ce-card">
            <h2>Monthly Cost Breakdown</h2>

            {costItems.map((item) => {
              const Icon = item.icon;
              const percentage =
                result.total > 0
                  ? (item.value / result.total) * 100
                  : 0;

              return (
                <div className="ce-cost-item" key={item.name}>
                  <div className="ce-cost-heading">
                    <div>
                      <Icon size={18} />
                      <span>{item.name}</span>
                    </div>
                    <strong>{money(item.value)}</strong>
                  </div>

                  <div className="ce-bar">
                    <div style={{ width: `${percentage}%` }} />
                  </div>
                  <small>{percentage.toFixed(1)}% of total cost</small>
                </div>
              );
            })}
          </div>

          <div className="ce-card ce-budget-card">
            <h2>Budget Analysis</h2>

            <div className="ce-budget-values">
              <div>
                <span>Monthly Budget</span>
                <strong>{money(result.budget)}</strong>
              </div>
              <div>
                <span>Estimated Cost</span>
                <strong>{money(result.total)}</strong>
              </div>
            </div>

            {result.budget > 0 ? (
              <>
                <div className="ce-budget-bar">
                  <div
                    className={
                      result.budgetUsed > 100 ? "ce-over-budget" : ""
                    }
                    style={{
                      width: `${Math.min(100, result.budgetUsed)}%`,
                    }}
                  />
                </div>

                <p>
                  {result.difference >= 0
                    ? `${money(result.difference)} remaining in budget`
                    : `${money(Math.abs(result.difference))} above budget`}
                </p>

                {result.total > result.budget && (
                  <div className="ce-budget-warning">
                    <AlertTriangle size={18} />
                    Estimated expenses exceed your monthly budget.
                  </div>
                )}
              </>
            ) : (
              <p>Enter a monthly budget to view budget usage.</p>
            )}
          </div>

          <div className="ce-card">
            <h2><TrendingUp size={19} /> Infrastructure Plan Comparison</h2>

            {comparison.map((item) => (
              <div className="ce-plan-item" key={item.name}>
                <div>
                  <strong>{item.name}</strong>
                  <span>{money(item.value)} / month</span>
                </div>
                <span
                  className={
                    item.name.toLowerCase() === selectedPlan
                      ? "ce-selected"
                      : ""
                  }
                >
                  {item.name.toLowerCase() === selectedPlan
                    ? "Selected"
                    : "Estimate"}
                </span>
              </div>
            ))}
          </div>

          <div className="ce-yearly-card">
            <div>
              <span>Projected Annual Infrastructure Cost</span>
              <h2>{money(result.yearly)}</h2>
            </div>
            <TrendingUp size={30} />
          </div>
        </section>
      </div>

      <div className="ce-disclaimer">
        <AlertTriangle size={18} />
        <p>
          <strong>Estimation only:</strong> These are illustrative prices and
          calculations, not actual cloud-provider quotations. Real costs may
          include taxes, discounts, data transfer charges, backups, support,
          regional pricing and usage-based fees. All amounts are shown in USD.
        </p>
      </div>
    </div>
  );
}

export default CostEstimation;
