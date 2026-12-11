import { api } from "./client";
import type { FormField } from "./types";
type FormInput = Pick<FormField, "label" | "type" | "required"> &
  Partial<Pick<FormField, "key" | "placeholder" | "options" | "validation">>;
export const formApi = {
  get: (id: string) => api.get<FormField[]>(`/events/${id}/form`).then((r) => r.data),
  save: (id: string, fields: FormInput[]) =>
    api.put<FormField[]>(`/events/${id}/form`, { fields }).then((r) => r.data),
};
