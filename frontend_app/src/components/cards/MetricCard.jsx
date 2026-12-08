
import { TrendingUp, TrendingDown } from "lucide-react";

export default function MetricCard({
  title,
  value,
  change,
  description,
  icon: Icon,
  trend = "up",
  accent = "blue",
}) {
  return (
    <div className={`metric-card accent-${accent}`}>
      <div className="metric-card-top">
        <div className="metric-title">{title}</div>

        <div className="metric-icon">
          {Icon && <Icon size={20} strokeWidth={1.8} />}
        </div>
      </div>

      <div className="metric-value">{value}</div>

      <div className="metric-footer">
        <div className={`metric-change ${trend}`}>
          {trend === "up" ? (
            <TrendingUp size={15} />
          ) : (
            <TrendingDown size={15} />
          )}
          <span>{change}</span>
        </div>

        <span className="metric-description">{description}</span>
      </div>
    </div>
  );
}
