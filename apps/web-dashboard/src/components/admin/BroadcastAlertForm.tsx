import { useState } from "react";
import { adminService } from "../../services/admin.service";

export function BroadcastAlertForm() {
  const [message, setMessage] = useState("");
  const [district, setDistrict] = useState("");
  const [status, setStatus] = useState("");

  async function send() {
    await adminService.broadcast(message, district || undefined);
    setStatus("Broadcast queued");
    setMessage("");
  }

  return (
    <div style={{ display: "grid", gap: 8 }}>
      <textarea
        style={{ minHeight: 96 }}
        value={message}
        onChange={(e) => setMessage(e.target.value)}
        placeholder="Emergency broadcast"
      />
      <input
        style={{ minHeight: 48 }}
        value={district}
        onChange={(e) => setDistrict(e.target.value)}
        placeholder="District (optional)"
      />
      <button style={{ minHeight: 48 }} type="button" onClick={send} disabled={!message.trim()}>
        Send broadcast
      </button>
      {status && <p>{status}</p>}
    </div>
  );
}
