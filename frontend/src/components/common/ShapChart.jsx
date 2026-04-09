import React from "react";

export default function ShapChart({ contributions }) {
  if (!contributions || Object.keys(contributions).length === 0) {
    return <div className="text-xs text-muted text-mono">No SHAP data available</div>;
  }

  const sorted = Object.entries(contributions).sort((a, b) => b[1] - a[1]);
  const max = sorted[0]?.[1] || 1;

  return (
    <div className="shap-bars">
      {sorted.map(([feature, pct]) => (
        <div key={feature} className="shap-row">
          <div className="shap-label">{feature}</div>
          <div className="shap-bar-track">
            <div
              className="shap-bar-fill"
              style={{ width: `${(pct / max) * 100}%` }}
            />
          </div>
          <div className="shap-pct">{pct.toFixed(1)}%</div>
        </div>
      ))}
    </div>
  );
}
