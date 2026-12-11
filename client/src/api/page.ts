import { api } from "./client";
import type { Page } from "./types";
export const pageApi = {
  get: (id: string) => api.get<Page>(`/events/${id}/page`).then((r) => r.data),
  save: (id: string, body: Page) =>
    api.put<Page>(`/events/${id}/page`, body).then((r) => r.data),
  preview: (id: string) => api.get(`/events/${id}/preview`).then((r) => r.data),
};
