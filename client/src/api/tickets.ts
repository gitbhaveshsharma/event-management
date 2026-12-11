import { api } from "./client";
import type { Event, PageResult, Registration, Ticket } from "./types";
export const ticketsApi = {
  list: (id: string) => api.get<Ticket[]>(`/events/${id}/tickets`).then((r) => r.data),
  create: (id: string, body: { name: string; description?: string; quantity: number }) =>
    api.post<Ticket>(`/events/${id}/tickets`, body).then((r) => r.data),
  update: (
    id: string,
    ticketId: string,
    body: { name: string; description?: string; quantity: number },
  ) => api.patch<Ticket>(`/events/${id}/tickets/${ticketId}`, body).then((r) => r.data),
  remove: (id: string, ticketId: string) =>
    api.delete(`/events/${id}/tickets/${ticketId}`),
  stats: (id: string) =>
    api
      .get<{
        totalRegistrations: number;
        perCategory: {
          id: string;
          name: string;
          quantity: number;
          sold: number;
          remaining: number;
        }[];
        seatsRemaining: number;
        overTime: { _id: string; count: number }[];
      }>(`/events/${id}/stats`)
      .then((r) => r.data),
  participants: (id: string, params: Record<string, string | number | undefined>) =>
    api
      .get<PageResult<Registration>>(`/events/${id}/participants`, { params })
      .then((r) => r.data),
  resend: (id: string, registrationId: string) =>
    api
      .post<{ emailStatus: string }>(
        `/events/${id}/participants/${registrationId}/resend-email`,
      )
      .then((r) => r.data),
  export: (id: string, params: Record<string, string | number | undefined>) =>
    api.get(`/events/${id}/participants/export`, {
      params,
      responseType: "blob",
    }),
  detail: (id: string, registrationId: string) =>
    api
      .get<Registration>(`/events/${id}/participants/${registrationId}`)
      .then((r) => r.data),
  updateCapacity: (
    id: string,
    body: {
      maxRegistrations?: number | null;
      registrationStart?: string | null;
      registrationEnd?: string | null;
    },
  ) => api.patch<Event>(`/events/${id}`, body).then((r) => r.data),
};
