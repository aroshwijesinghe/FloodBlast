export function TicketTimeline({ events }: { events: any[] }) {
  if (!events?.length) return <p>No timeline events yet.</p>;
  return (
    <ol>
      {events.map((e) => (
        <li key={e.id}>
          <strong>{e.action}</strong> — {e.description}
          <div>{e.created_at}</div>
        </li>
      ))}
    </ol>
  );
}
