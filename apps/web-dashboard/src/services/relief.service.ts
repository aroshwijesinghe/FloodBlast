import { apiClient } from "./apiClient";

export const reliefService = {
  list: () => apiClient.get<any[]>("/relief"),
  windows: () => apiClient.get<any[]>("/relief/meals/windows"),
  get: (id: string) => apiClient.get<any>(`/relief/${id}`),
  create: (body: unknown) => apiClient.post<any>("/relief", body),
};
