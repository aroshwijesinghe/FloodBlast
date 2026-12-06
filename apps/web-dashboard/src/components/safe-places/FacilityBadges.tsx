const KEYS = [
  "drinking_water",
  "backup_power",
  "toilets",
  "kitchen",
  "medical_post",
  "wheelchair_accessible",
];

export function FacilityBadges({ description }: { description?: string }) {
  let parsed: Record<string, boolean> = {};
  try {
    parsed = description ? JSON.parse(description) : {};
  } catch {
    parsed = {};
  }
  return (
    <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
      {KEYS.map((key) => (
        <span
          key={key}
          style={{
            minHeight: 48,
            display: "inline-flex",
            alignItems: "center",
            padding: "0 10px",
            opacity: parsed[key] ? 1 : 0.45,
            border: "1px solid #888",
          }}
        >
          {key.replaceAll("_", " ")}
        </span>
      ))}
    </div>
  );
}
