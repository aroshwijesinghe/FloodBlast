import { useEffect, useState } from "react";
import { useParams } from "react-router-dom";
import { apiClient } from "../services/apiClient";
import { MasterTicketCard } from "../components/tickets/MasterTicketCard";
import { TicketTimeline } from "../components/tickets/TicketTimeline";
import { TicketMergeTool } from "../components/tickets/TicketMergeTool";

export default function TicketDetailPage() {
  const { id } = useParams();
  const [ticket, setTicket] = useState<any>(null);
  const [events, setEvents] = useState<any[]>([]);

  useEffect(() => {
    if (!id) return;
    void (async () => {
      setTicket(await apiClient.get(`/tickets/${id}`));
      try {
        setEvents(await apiClient.get(`/admin/audit-logs?limit=50`));
      } catch {
        setEvents([]);
      }
    })();
  }, [id]);

  if (!ticket) return <p style={{ padding: 16 }}>Loading ticket…</p>;

  return (
    <div style={{ padding: 16 }}>
      <MasterTicketCard ticket={ticket} />
      <h2>Timeline</h2>
      <TicketTimeline events={events.filter((e) => e.ticket_id === id)} />
      <h2>Merge</h2>
      <TicketMergeTool />
    </div>
  );
}
