import { ConfidenceScoreBadge } from "../shared/ConfidenceScoreBadge";

export function MasterTicketCard({ ticket }: { ticket: any }) {
  return (
    <article style={{ padding: 16, borderBottom: "1px solid #ccc" }}>
      <h3 style={{ margin: 0 }}>{ticket.ticket_code || ticket.id}</h3>
      <p>
        {ticket.category} · {ticket.status} · {ticket.district || "Unknown district"}
      </p>
      <p>Affected (aggregated reports): {ticket.total_affected_persons ?? 0}</p>
      {typeof ticket.confidence_score === "number" && (
        <ConfidenceScoreBadge score={ticket.confidence_score} />
      )}
    </article>
  );
}
