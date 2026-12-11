import { api } from "./client";
import type { Confirmation, PublicEvent, PublicEventList } from "./types";
export const publicApi = {
  listEvents: (params?: Record<string, string | number | undefined>) =>
    api.get<PublicEventList>("/public/events", { params }).then((r) => r.data),
  getEvent: (slug: string) =>
    api.get<PublicEvent>(`/public/events/${slug}`).then((r) => r.data),
  register: (
    slug: string,
    body: { ticketCategoryId: string; answers: Record<string, unknown> },
  ) =>
    api
      .post<{
        registrationId: string;
        name: string;
        email: string;
        eventTitle: string;
        ticket: string;
      }>(`/public/events/${slug}/register`, body)
      .then((r) => r.data),
  confirmation: (id: string) =>
    api.get<Confirmation>(`/public/registrations/${id}`).then((r) => r.data),
};
export const qrUrl = (id: string) =>
  `${import.meta.env.VITE_API_URL || "/api"}/public/registrations/${id}/qr`;
