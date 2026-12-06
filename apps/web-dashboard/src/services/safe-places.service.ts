import { apiClient } from "./apiClient";

export const safePlacesService = {
  list: () => apiClient.get<any[]>("/safe-places"),
  get: (id: string) => apiClient.get<any>(`/safe-places/${id}`),
  needs: (id: string) => apiClient.get<any>(`/safe-places/${id}/needs`),
  occupancy: (id: string, current_occupancy: number) =>
    apiClient.patch<any>(`/safe-places/${id}/occupancy`, { current_occupancy }),
};
