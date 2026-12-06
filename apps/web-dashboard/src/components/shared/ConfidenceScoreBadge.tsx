export function ConfidenceScoreBadge({ score }: { score: number }) {
  const label = score >= 5 ? "VERIFIED" : score < 0 ? "DISMISSED" : "UNVERIFIED";
  return (
    <span
      className={`confidence-badge confidence-${label.toLowerCase()}`}
      style={{
        minHeight: 48,
        minWidth: 48,
        display: "inline-flex",
        alignItems: "center",
        padding: "0 12px",
        fontWeight: 700,
      }}
    >
      {label} · {score.toFixed(1)}
    </span>
  );
}
