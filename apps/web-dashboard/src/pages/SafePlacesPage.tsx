import { useEffect, useState } from "react";
import { safePlacesService } from "../services/safe-places.service";
import { SafePlaceCard } from "../components/safe-places/SafePlaceCard";

export default function SafePlacesPage() {
  const [places, setPlaces] = useState<any[]>([]);

  useEffect(() => {
    void (async () => setPlaces(await safePlacesService.list()))();
  }, []);

  return (
    <div style={{ padding: 16 }}>
      <h1>Safe places</h1>
      {places.map((p) => (
        <SafePlaceCard key={p.id} place={p} />
      ))}
      {!places.length && <p>No shelters loaded from NestJS yet.</p>}
    </div>
  );
}
