export type IdDoc = { id?: string; _id?: string };
export type EventStatus = "draft" | "published" | "cancelled";
export type FormType =
  | "text"
  | "textarea"
  | "email"
  | "phone"
  | "number"
  | "dropdown"
  | "radio"
  | "checkbox"
  | "date";
export type SectionType =
  "about" | "schedule" | "speakers" | "sponsors" | "venue" | "faqs" | "contact";
export interface Organization {
  id: string;
  name: string;
  email: string;
  phone?: string;
  logoUrl?: string;
  description?: string;
}
export interface SectionBase {
  id: string;
  type: SectionType;
  title: string;
  enabled: boolean;
  order: number;
}
export type Section = SectionBase & { content: Record<string, unknown> };
export interface Page {
  template: "classic" | "modern" | "editorial" | "immersive";
  headline: string;
  subheadline?: string;
  textAlignment?: "left" | "center" | "right";
  heroPadding?: "compact" | "comfortable" | "spacious";
  heroImageSource?: "event-banner" | "custom" | "none";
  heroImageUrl?: string;
  theme: {
    primaryColor: string;
    backgroundColor: string;
    textColor: string;
    fontFamily: "Inter" | "Arial" | "Roboto" | "Lato" | "Georgia" | "Merriweather";
  };
  sections: Section[];
}
export interface FormField {
  key: string;
  label: string;
  type: FormType;
  required: boolean;
  placeholder?: string;
  options?: string[];
  validation?: {
    minLength?: number;
    maxLength?: number;
    min?: number;
    max?: number;
  };
  order: number;
  isSystem: boolean;
}
export interface Event extends IdDoc {
  orgId?: string;
  title: string;
  slug: string;
  description?: string;
  category?: string;
  date?: string;
  startTime?: string;
  endTime?: string;
  mode: "online" | "offline";
  venue?: string;
  onlineLink?: string;
  bannerUrl?: string;
  logoUrl?: string;
  organizerName?: string;
  contactEmail?: string;
  contactPhone?: string;
  status: EventStatus;
  cancellationReason?: string;
  registrationsClosed?: boolean;
  maxRegistrations?: number | null;
  registrationStart?: string;
  registrationEnd?: string;
  totalRegistered?: number;
  page?: Page;
  formFields?: FormField[];
  createdAt?: string;
}
export interface Ticket extends IdDoc {
  eventId?: string;
  name: string;
  description?: string;
  quantity: number;
  soldCount: number;
}
export interface RegistrationAnswer {
  key: string;
  label: string;
  type: FormType;
  value: unknown;
}
export interface Registration extends IdDoc {
  registrationId: string;
  eventId?: string;
  ticketCategoryId?: string | { _id: string; name: string };
  name: string;
  email: string;
  phone?: string;
  answers: RegistrationAnswer[];
  emailStatus: "pending" | "sent" | "failed";
  createdAt: string;
}
export interface Pagination {
  page: number;
  limit: number;
  total: number;
  pages: number;
}
export interface PageResult<T> {
  items: T[];
  pagination: Pagination;
}
export interface Dashboard {
  totalEvents: number;
  activeEvents: number;
  totalRegistrations: number;
  upcomingEvents: Event[];
  pastEvents: Event[];
  recentRegistrations: {
    registrationId: string;
    name: string;
    email: string;
    createdAt: string;
    eventTitle: string;
  }[];
}
export interface PublicEvent {
  event: Pick<
    Event,
    | "id"
    | "title"
    | "slug"
    | "description"
    | "category"
    | "date"
    | "startTime"
    | "endTime"
    | "mode"
    | "venue"
    | "onlineLink"
    | "bannerUrl"
    | "logoUrl"
    | "organizerName"
    | "contactEmail"
    | "contactPhone"
    | "status"
  >;
  page: Page;
  formFields: Omit<FormField, "isSystem">[];
  tickets: {
    id: string;
    name: string;
    description?: string;
    remaining: number;
  }[];
  totalRemaining: number;
  registrationOpen: boolean;
  registrationClosedReason:
    "closed_by_organizer" | "not_started" | "ended" | "sold_out" | null;
}
export type PublicEventSummary = Pick<
  Event,
  | "title"
  | "slug"
  | "description"
  | "category"
  | "date"
  | "startTime"
  | "endTime"
  | "mode"
  | "venue"
  | "onlineLink"
  | "bannerUrl"
  | "logoUrl"
  | "totalRegistered"
>;
export interface PublicEventList {
  items: PublicEventSummary[];
  categories: string[];
  pagination: Pagination;
}
export interface Confirmation {
  id: string;
  name: string;
  eventTitle: string;
  eventDate?: string;
  venue?: string;
  ticket: string;
}
export interface ApiDetail {
  field: string;
  message: string;
}
export interface AdminOrganization extends IdDoc {
  name: string;
  email: string;
  phone?: string;
  isActive: boolean;
  createdAt: string;
}
export type AdminEvent = Omit<Event, "orgId"> & {
  orgId: { _id: string; name: string; email: string } | string;
};
