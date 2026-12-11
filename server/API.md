# Event Platform API

All JSON responses use `{ "success": true, "data": ..., "message": "optional" }`. Errors use `{ "success": false, "error": { "code": "...", "message": "...", "details": [{ "field": "...", "message": "..." }] } }`.

## Base URL and authentication

- Local: `http://localhost:3000/api`
- Railway: `https://<your-railway-domain>/api`
- Auth uses an httpOnly `token` cookie. Browser `fetch` must pass `credentials: "include"`; Axios must use `withCredentials: true`. Production cookies are `Secure; SameSite=None`; development uses `SameSite=Lax`.
- Error codes include `VALIDATION_ERROR`, `UNAUTHORIZED`, `FORBIDDEN`, `NOT_FOUND`, `EVENT_NOT_FOUND`, `REGISTRATION_NOT_FOUND`, `CONFLICT`, `EMAIL_IN_USE`, `INVALID_CREDENTIALS`, `ACCOUNT_INACTIVE`, `SOLD_OUT`, `ALREADY_REGISTERED`, `REGISTRATION_CLOSED`, `REGISTRATION_NOT_STARTED`, `REGISTRATION_ENDED`, `CAPACITY_EXCEEDED`, `RATE_LIMITED`, `INVALID_ID`, `INTERNAL_ERROR`.

## Data shapes

```ts
type EventStatus = "draft" | "published" | "cancelled";
type FormType =
  | "text"
  | "textarea"
  | "email"
  | "phone"
  | "number"
  | "dropdown"
  | "radio"
  | "checkbox"
  | "date";
interface Event {
  id: string;
  orgId: string;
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
  registrationsClosed: boolean;
  maxRegistrations?: number;
  registrationStart?: string;
  registrationEnd?: string;
  totalRegistered: number;
  page: Page;
  formFields: FormField[];
}
interface Page {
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
type Section =
  | {
      id: string;
      type: "about";
      title: string;
      enabled: boolean;
      order: number;
      content: { body: string; highlights: string[] };
    }
  | {
      id: string;
      type: "schedule";
      title: string;
      enabled: boolean;
      order: number;
      content: { items: { time: string; title: string; description: string }[] };
    }
  | {
      id: string;
      type: "speakers";
      title: string;
      enabled: boolean;
      order: number;
      content: {
        items: { name: string; role: string; bio: string; photoUrl?: string }[];
      };
    }
  | {
      id: string;
      type: "sponsors";
      title: string;
      enabled: boolean;
      order: number;
      content: { items: { name: string; logoUrl?: string; websiteUrl?: string }[] };
    }
  | {
      id: string;
      type: "venue";
      title: string;
      enabled: boolean;
      order: number;
      content: { address: string; mapUrl?: string; notes?: string };
    }
  | {
      id: string;
      type: "faqs";
      title: string;
      enabled: boolean;
      order: number;
      content: { items: { question: string; answer: string }[] };
    }
  | {
      id: string;
      type: "contact";
      title: string;
      enabled: boolean;
      order: number;
      content: { email?: string; phone?: string; website?: string };
    };
interface FormField {
  key: string;
  label: string;
  type: FormType;
  required: boolean;
  placeholder?: string;
  options?: string[];
  validation?: { minLength?: number; maxLength?: number; min?: number; max?: number };
  order: number;
  isSystem: boolean;
}
interface TicketCategory {
  id: string;
  eventId: string;
  name: string;
  description?: string;
  quantity: number;
  soldCount: number;
}
interface Registration {
  registrationId: string;
  eventId: string;
  ticketCategoryId: string;
  name: string;
  email: string;
  phone?: string;
  answers: { key: string; label: string; type: FormType; value: unknown }[];
  emailStatus: "pending" | "sent" | "failed";
  createdAt: string;
}
```

## Endpoints

`Auth` means organization cookie required unless marked public. All event management endpoints are owner scoped; a foreign event ID returns 404.

| Method and path                                              | Auth         | Request                                                                                      | Success data                                                                                       | Errors                |
| ------------------------------------------------------------ | ------------ | -------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------- | --------------------- |
| `GET /health`                                                | No           | None                                                                                         | `{status:"ok"}`                                                                                    | 500                   |
| `POST /auth/register`                                        | No           | multipart `name,email,phone,password,description,logo`; password min 8                       | `{organization}` and cookie                                                                        | 400, 409, 429         |
| `POST /auth/login`                                           | No           | JSON `{email,password}`                                                                      | `{organization}` and cookie                                                                        | 400, 401, 403, 429    |
| `POST /auth/logout`                                          | No           | None                                                                                         | `null`                                                                                             | —                     |
| `GET /auth/me`                                               | Yes          | None                                                                                         | `{organization}`                                                                                   | 401                   |
| `GET /dashboard`                                             | Yes          | None                                                                                         | totals, upcoming/past events, recent registrations                                                 | 401                   |
| `POST /events`                                               | Yes          | multipart event fields + optional `banner,logo`                                              | Event (201)                                                                                        | 400, 401              |
| `GET /events`                                                | Yes          | query `status,timeframe=upcoming                                                             | past,q,page,limit`                                                                                 | `{items,pagination}`  | 400 |
| `GET /events/:id`                                            | Yes          | ObjectId path                                                                                | Event                                                                                              | 400, 404              |
| `PATCH /events/:id`                                          | Yes          | JSON or multipart partial details + optional `banner,logo`                                   | Event                                                                                              | 400, 404, 422         |
| `DELETE /events/:id`                                         | Yes          | ObjectId path                                                                                | `null`                                                                                             | 404                   |
| `PATCH /events/:id/publish`                                  | Yes          | None                                                                                         | Event                                                                                              | 404, 422 requirements |
| `PATCH /events/:id/unpublish`                                | Yes          | None                                                                                         | Event                                                                                              | 404                   |
| `PATCH /events/:id/close-registrations`                      | Yes          | None                                                                                         | Event                                                                                              | 404                   |
| `PATCH /events/:id/reopen-registrations`                     | Yes          | None                                                                                         | Event                                                                                              | 404                   |
| `PATCH /events/:id/cancel`                                   | Yes          | None                                                                                         | Event                                                                                              | 404                   |
| `GET /events/slug-available?slug=...`                        | Yes          | query slug                                                                                   | `{available}`                                                                                      | 401                   |
| `PATCH /events/:id/slug`                                     | Yes          | JSON `{slug}`                                                                                | `{slug}`                                                                                           | 400, 404, 409         |
| `POST /uploads`                                              | Yes          | multipart image field `image` (5 MB max)                                                     | `{url}`                                                                                            | 400, 503              |
| `GET /events/:id/page`                                       | Yes          | ObjectId path                                                                                | Page                                                                                               | 404                   |
| `PUT /events/:id/page`                                       | Yes          | Complete Page JSON; content is plain text, sections reordered 0..n-1                         | Page                                                                                               | 400, 404              |
| `GET /events/:id/preview`                                    | Yes          | ObjectId path                                                                                | Public event/page/form/ticket shape, drafts included                                               | 404                   |
| `GET /events/:id/form`                                       | Yes          | ObjectId path                                                                                | FormField[]                                                                                        | 404                   |
| `PUT /events/:id/form`                                       | Yes          | JSON `{fields: FormField[]}` (max 30); omit a custom field key to generate it from its label | FormField[]                                                                                        | 400, 404              |
| `GET /events/:id/tickets`                                    | Yes          | ObjectId path                                                                                | TicketCategory[]                                                                                   | 404                   |
| `POST /events/:id/tickets`                                   | Yes          | JSON `{name,description?,quantity}`                                                          | TicketCategory (201)                                                                               | 400, 404, 422         |
| `PATCH /events/:id/tickets/:ticketId`                        | Yes          | JSON `{name,description?,quantity}`                                                          | TicketCategory                                                                                     | 400, 404, 422         |
| `DELETE /events/:id/tickets/:ticketId`                       | Yes          | ObjectId paths                                                                               | `null`                                                                                             | 404, 409              |
| `GET /public/events`                                         | No           | Optional `q,category,mode,timeframe,page,limit` filters                                        | Published event cards, categories, pagination                                                      | 400, 429              |
| `GET /public/events/:slug`                                   | No           | Slug                                                                                         | event, page, formFields, tickets, `totalRemaining`, `registrationOpen`, `registrationClosedReason` | 404, 429              |
| `POST /public/events/:slug/register`                         | No           | `{ticketCategoryId,answers:{key:value}}`                                                     | `{registrationId,name,email,eventTitle,ticket}` (201)                                              | 400, 404, 409, 429    |
| `GET /public/registrations/:registrationId`                  | No           | Registration ID                                                                              | `{id,name,eventTitle,eventDate,venue,ticket}`                                                      | 404, 429              |
| `GET /public/registrations/:registrationId/qr`               | No           | Registration ID                                                                              | PNG image encoding registration ID                                                                 | 404, 429              |
| `GET /events/:id/stats`                                      | Yes          | ObjectId path                                                                                | total, perCategory, seatsRemaining, overTime                                                       | 404                   |
| `GET /events/:id/participants`                               | Yes          | query `q,ticketId,from,to,page,limit,sort=oldest`                                            | `{items,pagination}`                                                                               | 404                   |
| `GET /events/:id/participants/export`                        | Yes          | Same filters as participants                                                                 | CSV attachment                                                                                     | 404                   |
| `GET /events/:id/participants/:registrationId`               | Yes          | Registration ID                                                                              | Full registration and answer snapshot                                                              | 404                   |
| `POST /events/:id/participants/:registrationId/resend-email` | Yes          | None                                                                                         | current email status                                                                               | 404                   |
| `POST /admin/auth/login`                                     | No           | JSON `{email,password}`                                                                      | admin email and cookie                                                                             | 400, 401, 429         |
| `GET /admin/stats`                                           | Admin cookie | None                                                                                         | organization/event/registration totals                                                             | 401, 403              |
| `GET /admin/organizations`                                   | Admin cookie | None                                                                                         | organization list                                                                                  | 401, 403              |
| `PATCH /admin/organizations/:id/status`                      | Admin cookie | `{isActive:boolean}`                                                                         | organization                                                                                       | 400, 404              |
| `GET /admin/events`                                          | Admin cookie | None                                                                                         | all events                                                                                         | 401, 403              |
| `PATCH /admin/events/:id/takedown`                           | Admin cookie | `{reason:string}`                                                                            | cancelled event                                                                                    | 400, 404              |

### Endpoint examples

Register: `POST /public/events/addon-demo-day/register`

```json
{
  "ticketCategoryId": "<ticket-id>",
  "answers": {
    "fullName": "Jordan Lee",
    "email": "jordan@example.com",
    "phone": "+15551234567",
    "track": "Backend"
  }
}
```

Success: `{"success":true,"data":{"registrationId":"REG-ABCD2345","name":"Jordan Lee","email":"jordan@example.com","eventTitle":"Addon Demo Day","ticket":"General"},"message":"Registration successful"}`

Ticket create: `POST /events/:id/tickets` with `{"name":"General","description":"General admission","quantity":100}`. Success data is the created TicketCategory.

## Pagination, uploads, and time

- Page and participant lists return `{items,pagination:{page,limit,total,pages}}`. Default limit is 20 and max is 100.
- Upload multipart names are `logo` on organization registration, `banner` and `logo` on event create/update, and `image` on `/uploads`. Images are limited to 5 MB and JPEG/PNG/WebP/GIF. Cloudinary credentials are required.
- Event dates and registration window values are ISO-8601 date/time strings. `startTime` and `endTime` use `HH:mm`.
- Download CSV with browser `fetch` using credentials, then read the response as a `Blob`; filename is provided by `Content-Disposition`.
- Email uniqueness is per event: a participant email can register once for a given event.

## Frontend flow guide

1. Signup/login screen: `POST /auth/register` or `/auth/login`; keep cookies by using credentials. App boot calls `GET /auth/me`.
2. Dashboard screen: `GET /dashboard`; quick-create action calls `POST /events`.
3. Event wizard: create/update via `POST /events` and `PATCH /events/:id`; add ticket categories using `POST /events/:id/tickets`.
4. Page builder: `GET`/`PUT /events/:id/page`, image assets via `POST /uploads`, preview with `GET /events/:id/preview`.
5. Form builder: `GET`/`PUT /events/:id/form`.
6. Publish step: verify tickets, then `PATCH /events/:id/publish`; copy public link from slug.
7. Public page: `GET /public/events/:slug`; registration form submits `POST /public/events/:slug/register`.
8. Confirmation: display returned registration ID, load `GET /public/registrations/:registrationId`, optionally show QR from `/qr`.
9. Participant dashboard: `GET /events/:id/stats` and `/participants`; participant detail by registration ID; export with `/participants/export`.

## Verified response details

- Owner event and ticket management responses are serialized Mongoose documents and expose `_id`; the public event response normalizes the event and ticket identifiers to `id`. Organization auth responses use `organization.id`. A client consuming owner/admin lists should accept `_id` and `id` where appropriate.
- `GET /dashboard` returns `{totalEvents,activeEvents,totalRegistrations,upcomingEvents,pastEvents,recentRegistrations}`. The two event arrays contain owner-side event documents. Each recent registration contains `{registrationId,name,email,createdAt,eventTitle}`.
- `GET /events/:id/stats` returns `{totalRegistrations,perCategory,seatsRemaining,overTime}`. `perCategory` entries are `{id,name,quantity,sold,remaining}`; `overTime` entries are `{_id:"YYYY-MM-DD",count}`.
- Participant rows are registration documents. The list endpoint populates `ticketCategoryId` as `{_id,name}`; the registration detail uses the same populated ticket shape and includes the stored answer snapshot. CSV export accepts `q,ticketId,from,to,sort`; `sort` may be `newest` or `oldest`.
- Validation errors place Zod issue paths in `details[].field`. For registration answer validation the backend path is the answer key itself (for example, `email`), rather than `answers.email`. A client may accept both forms when mapping inline errors.
- There is no admin `/auth/me` or dedicated admin logout endpoint. Probe an admin session with `GET /admin/stats`, and clear the shared cookie with `POST /auth/logout`. Organization and admin login both set the `token` cookie, so they replace each other in the same browser.
