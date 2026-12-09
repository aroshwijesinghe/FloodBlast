import { apiClient } from "./apiClient";

export const adminService = {
  pendingOfficers: () => apiClient.get<any[]>("/admin/officers/pending"),
  approve: (id: string) => apiClient.patch<any>(`/admin/officers/${id}/approve`, {}),
  reject: (id: string) => apiClient.patch<any>(`/admin/officers/${id}/reject`, {}),
  auditLogs: () => apiClient.get<any[]>("/admin/audit-logs"),
  broadcast: (message: string, district?: string) =>
    apiClient.post<any>("/admin/broadcast", { message, district }),
  tickets: () => apiClient.get<any[]>("/tickets"),
  mergeTickets: (source_ticket_id: string, target_ticket_id: string) =>
    apiClient.post<any>("/tickets/merge", { source_ticket_id, target_ticket_id }),
};
