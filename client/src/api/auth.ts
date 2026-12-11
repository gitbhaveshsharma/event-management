import { api } from "./client";
import type { Organization } from "./types";
export const authApi = {
  me: () =>
    api.get<{ organization: Organization }>("/auth/me").then((r) => r.data.organization),
  login: (body: { email: string; password: string }) =>
    api
      .post<{ organization: Organization }>("/auth/login", body)
      .then((r) => r.data.organization),
  register: (body: FormData) =>
    api
      .post<{ organization: Organization }>("/auth/register", body)
      .then((r) => r.data.organization),
  logout: () => api.post("/auth/logout"),
};
