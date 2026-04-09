import React from "react";

export function RiskBadge({ category }) {
  const dots = { Low: "●", Medium: "◆", High: "■" };
  return (
    <span className={`risk-badge ${category}`}>
      {dots[category] || "○"} {category}
    </span>
  );
}

export function RiskCircle({ score, category }) {
  return (
    <div className={`risk-circle ${category}`}>
      <div className="risk-number">{score ? Math.round(score) : "--"}</div>
      <div className="text-xs" style={{ color: "var(--text-3)", fontFamily: "var(--font-mono)" }}>/100</div>
    </div>
  );
}
