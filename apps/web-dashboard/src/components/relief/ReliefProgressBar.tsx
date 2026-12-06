export function ReliefProgressBar({
  required,
  pledged,
  remaining,
}: {
  required: number;
  pledged: number;
  remaining: number;
}) {
  const pct = required ? Math.min(100, Math.round((pledged / required) * 100)) : 0;
  return (
    <div>
      <div style={{ display: "flex", justifyContent: "space-between", gap: 8 }}>
        <span>Required {required}</span>
        <span>Pledged {pledged}</span>
        <span>Remaining {remaining}</span>
      </div>
      <div style={{ background: "#e5e5e5", height: 12, marginTop: 6 }}>
        <div style={{ width: `${pct}%`, height: "100%", background: "#1b6b3a" }} />
      </div>
    </div>
  );
}
