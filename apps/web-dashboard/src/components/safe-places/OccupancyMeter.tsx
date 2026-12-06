export function OccupancyMeter({
  capacity,
  current,
  available,
}: {
  capacity: number;
  current: number;
  available?: number;
}) {
  const free = available ?? Math.max(0, capacity - current);
  return (
    <p>
      Capacity {capacity} · Current {current} · Available {free}
    </p>
  );
}
