import { api } from "./client";
import type { AdminEvent, AdminOrganization } from "./types";
export const adminApi = {
  login: (email: string, password: string) =>
    api
      .post<{ email: string }>("/admin/auth/login", { email, password })
      .then((r) => r.data),
  stats: () =>
    api
      .get<{ organizations: number; events: number; registrations: number }>(
        "/admin/stats",
      )
      .then((r) => r.data),
  organizations: () =>
    api.get<AdminOrganization[]>("/admin/organizations").then((r) => r.data),
  events: () => api.get<AdminEvent[]>("/admin/events").then((r) => r.data),
  setOrganization: (id: string, isActive: boolean) =>
    api.patch(`/admin/organizations/${id}/status`, { isActive }),
  takeDown: (id: string, reason: string) =>
    api.patch(`/admin/events/${id}/takedown`, { reason }),
};
