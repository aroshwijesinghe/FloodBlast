import { apiClient } from "./apiClient";

export const donationsService = {
  pledge: (body: { relief_request_id: string; quantity_pledged: number }) =>
    apiClient.post<any>("/donations", body),
  mine: () => apiClient.get<any[]>("/donations/mine"),
  advance: (id: string, status: string) =>
    apiClient.patch<any>(`/donations/${id}/status`, { status }),
};
