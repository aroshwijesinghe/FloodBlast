import { useState } from "react";
import { adminService } from "../../services/admin.service";

export function TicketMergeTool({ onMerged }: { onMerged?: () => void }) {
  const [source, setSource] = useState("");
  const [target, setTarget] = useState("");
  const [error, setError] = useState("");

  async function merge() {
    setError("");
    try {
      await adminService.mergeTickets(source, target);
      onMerged?.();
    } catch (e) {
      setError((e as Error).message);
    }
  }

  return (
    <div style={{ display: "grid", gap: 8, maxWidth: 480 }}>
      <label>
        Source ticket id
        <input style={{ minHeight: 48, width: "100%" }} value={source} onChange={(e) => setSource(e.target.value)} />
      </label>
      <label>
        Target ticket id
        <input style={{ minHeight: 48, width: "100%" }} value={target} onChange={(e) => setTarget(e.target.value)} />
      </label>
      <button style={{ minHeight: 48 }} type="button" onClick={merge}>
        Merge tickets
      </button>
      {error && <p role="alert">{error}</p>}
    </div>
  );
}
