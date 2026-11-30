/** Small dependency-free SVG/CSS charts. */

export function DonutChart({ data, centerLabel = "Tasks" }) {
  const total = data.reduce((sum, d) => sum + d.value, 0);
  const radius = 54;
  const circumference = 2 * Math.PI * radius;
  let offset = 0;

  const summary = data.map((d) => `${d.label}: ${d.value}`).join(", ");

  return (
    <div className="donut">
      <svg viewBox="0 0 140 140" role="img" aria-label={`Task status chart. ${summary}`}>
        <circle cx="70" cy="70" r={radius} fill="none" stroke="var(--surface-2)" strokeWidth="16" />
        {total > 0 &&
          data
            .filter((d) => d.value > 0)
            .map((d) => {
              const length = (d.value / total) * circumference;
              const circle = (
                <circle
                  key={d.label}
                  cx="70"
                  cy="70"
                  r={radius}
                  fill="none"
                  stroke={d.color}
                  strokeWidth="16"
                  strokeDasharray={`${length} ${circumference - length}`}
                  strokeDashoffset={-offset}
                  transform="rotate(-90 70 70)"
                />
              );
              offset += length;
              return circle;
            })}
        <text x="70" y="68" textAnchor="middle" className="donut-total">
          {total}
        </text>
        <text x="70" y="86" textAnchor="middle" className="donut-label">
          {centerLabel}
        </text>
      </svg>
      <ul className="legend">
        {data.map((d) => (
          <li key={d.label}>
            <span className="legend-dot" style={{ background: d.color }} />
            <span>{d.label}</span>
            <strong>{d.value}</strong>
          </li>
        ))}
      </ul>
    </div>
  );
}

export function BarChart({ data }) {
  const max = Math.max(1, ...data.map((d) => d.value));
  return (
    <ul className="bars">
      {data.map((d) => (
        <li key={d.label} className="bar-row">
          <span className="bar-label">{d.label}</span>
          <div
            className="bar-track"
            role="meter"
            aria-label={d.label}
            aria-valuemin={0}
            aria-valuemax={max}
            aria-valuenow={d.value}
          >
            <div className="bar-fill" style={{ width: `${(d.value / max) * 100}%`, background: d.color }} />
          </div>
          <strong className="bar-value">{d.value}</strong>
        </li>
      ))}
    </ul>
  );
}
