import { useEffect, useState } from "react";
import { reliefService } from "../services/relief.service";
import { FoodQueueBoard } from "../components/relief/FoodQueueBoard";

export default function ReliefPage() {
  const [requests, setRequests] = useState<any[]>([]);
  const [windows, setWindows] = useState<any[]>([]);

  useEffect(() => {
    void (async () => {
      setRequests(await reliefService.list());
      setWindows(await reliefService.windows());
    })();
  }, []);

  return (
    <div style={{ padding: 16 }}>
      <h1>Relief operations</h1>
      <h2>Meal windows (Asia/Colombo)</h2>
      <ul>
        {windows.map((w) => (
          <li key={w.meal}>
            {w.meal}: {w.label}
          </li>
        ))}
      </ul>
      <FoodQueueBoard requests={requests} />
    </div>
  );
}
