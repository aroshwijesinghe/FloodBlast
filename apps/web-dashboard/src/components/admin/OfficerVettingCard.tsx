export function OfficerVettingCard({
  officer,
  onApprove,
  onReject,
}: {
  officer: any;
  onApprove: () => void;
  onReject: () => void;
}) {
  return (
    <div style={{ borderBottom: "1px solid #ddd", padding: 12 }}>
      <div>
        {officer.name || "Unnamed"} · {officer.trusted_role} · {officer.nic_number}
      </div>
      <div style={{ display: "flex", gap: 8, marginTop: 8 }}>
        <button style={{ minHeight: 48, minWidth: 48 }} type="button" onClick={onApprove}>
          Approve
        </button>
        <button style={{ minHeight: 48, minWidth: 48 }} type="button" onClick={onReject}>
          Reject
        </button>
      </div>
    </div>
  );
}
