import { useEffect, useState } from "react";
import { adminService } from "../services/admin.service";
import { OfficerVettingCard } from "../components/admin/OfficerVettingCard";
import { BroadcastAlertForm } from "../components/admin/BroadcastAlertForm";
import { MasterTicketCard } from "../components/tickets/MasterTicketCard";

export default function AdminPage() {
  const [officers, setOfficers] = useState<any[]>([]);
  const [tickets, setTickets] = useState<any[]>([]);

  async function refresh() {
    setOfficers(await adminService.pendingOfficers());
    setTickets(await adminService.tickets());
  }

  useEffect(() => {
    void refresh();
  }, []);

  return (
    <div style={{ padding: 16 }}>
      <h1>EOC admin</h1>
      <h2>Officer vetting</h2>
      {officers.map((o) => (
        <OfficerVettingCard
          key={o.id}
          officer={o}
          onApprove={async () => {
            await adminService.approve(o.id);
            await refresh();
          }}
          onReject={async () => {
            await adminService.reject(o.id);
            await refresh();
          }}
        />
      ))}
      {!officers.length && <p>No pending officers.</p>}
      <h2>Broadcast</h2>
      <BroadcastAlertForm />
      <h2>Open tickets</h2>
      {tickets.map((t) => (
        <MasterTicketCard key={t.id} ticket={t} />
      ))}
    </div>
  );
}
