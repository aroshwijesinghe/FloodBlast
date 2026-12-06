import { useEffect, useState } from "react";
import { donationsService } from "../services/donations.service";
import { reliefService } from "../services/relief.service";
import { FoodQueueBoard } from "../components/relief/FoodQueueBoard";

export default function DonorPage() {
  const [requests, setRequests] = useState<any[]>([]);
  const [history, setHistory] = useState<any[]>([]);
  const [qty, setQty] = useState(10);
  const [selected, setSelected] = useState("");
  const reputation = Number(localStorage.getItem("floodblast_reputation") || "0");

  async function refresh() {
    setRequests(await reliefService.list());
    try {
      setHistory(await donationsService.mine());
    } catch {
      setHistory([]);
    }
  }

  useEffect(() => {
    void refresh();
  }, []);

  async function pledge() {
    if (!selected) return;
    await donationsService.pledge({ relief_request_id: selected, quantity_pledged: qty });
    await refresh();
  }

  return (
    <div style={{ padding: 16 }}>
      <h1>Donor portal</h1>
      {reputation >= 10 && (
        <p style={{ minHeight: 48, display: "inline-flex", alignItems: "center", fontWeight: 700 }}>
          Trusted Responder badge
        </p>
      )}
      <FoodQueueBoard requests={requests} />
      <div style={{ display: "grid", gap: 8, maxWidth: 420, marginTop: 24 }}>
        <select style={{ minHeight: 48 }} value={selected} onChange={(e) => setSelected(e.target.value)}>
          <option value="">Select unmet need</option>
          {requests.map((r) => (
            <option key={r.id} value={r.id}>
              {r.meal_type || r.request_type} · remaining {r.remaining}
            </option>
          ))}
        </select>
        <input
          style={{ minHeight: 48 }}
          type="number"
          min={1}
          value={qty}
          onChange={(e) => setQty(Number(e.target.value))}
        />
        <button style={{ minHeight: 48 }} type="button" onClick={pledge}>
          Pledge
        </button>
      </div>
      <h2>My pledges</h2>
      <ul>
        {history.map((h) => (
          <li key={h.id}>
            {h.quantity_pledged} · {h.status}
          </li>
        ))}
      </ul>
    </div>
  );
}
