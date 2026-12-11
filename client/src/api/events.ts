import { api } from "./client";
import type { Event, PageResult, Ticket } from "./types";
export const eventsApi = {
  list: (params?: Record<string, string | number | undefined>) =>
    api.get<PageResult<Event>>("/events", { params }).then((r) => r.data),
  get: (id: string) => api.get<Event>(`/events/${id}`).then((r) => r.data),
  create: (body: FormData) => api.post<Event>("/events", body).then((r) => r.data),
  update: (id: string, body: FormData | Record<string, unknown>) =>
    api.patch<Event>(`/events/${id}`, body).then((r) => r.data),
  action: (
    id: string,
    action:
      "publish" | "unpublish" | "cancel" | "close-registrations" | "reopen-registrations",
  ) => api.patch<Event>(`/events/${id}/${action}`).then((r) => r.data),
  remove: (id: string) => api.delete(`/events/${id}`),
  slugAvailable: (slug: string) =>
    api
      .get<{ available: boolean }>("/events/slug-available", {
        params: { slug },
      })
      .then((r) => r.data.available),
  updateSlug: (id: string, slug: string) =>
    api.patch<{ slug: string }>(`/events/${id}/slug`, { slug }).then((r) => r.data),
  tickets: (id: string) => api.get<Ticket[]>(`/events/${id}/tickets`).then((r) => r.data),
};
