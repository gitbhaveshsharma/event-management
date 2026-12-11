import { useEffect, useState, type FormEvent } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useLocation, useNavigate, useParams } from "react-router-dom";
import {
  ArrowLeft,
  ArrowRight,
  CalendarDays,
  Check,
  Circle,
  Copy,
  ExternalLink,
  FileText,
  Globe2,
  Link2,
  MapPin,
  Settings2,
  Ticket,
  UsersRound,
} from "lucide-react";
import { eventsApi } from "../../api/events";
import { ApiError } from "../../api/client";
import { pageApi } from "../../api/page";
import type { Event } from "../../api/types";
import {
  Button,
  Badge,
  Card,
  ErrorState,
  Field,
  Input,
  Modal,
  Select,
  Spinner,
  Textarea,
} from "../../components/ui";
import { notify } from "../../lib/notify";
import {
  copyTextToClipboard,
  errorMessage,
  fileToForm,
  formatDate,
  idOf,
} from "../../lib/utils";
import { StatusBadge } from "./Events";
import PageBuilder from "../page-builder/PageBuilder";
import FormBuilder from "../form-builder/FormBuilder";
import Tickets from "../tickets/Tickets";
import Participants from "../participants/Participants";
import { EventLandingView } from "../public-event/EventLandingView";

const tabs = [
  { id: "overview", label: "Overview", icon: Circle },
  { id: "details", label: "Details", icon: Settings2 },
  { id: "tickets", label: "Tickets", icon: Ticket },
  { id: "page", label: "Landing page", icon: Globe2 },
  { id: "form", label: "Registration form", icon: FileText },
  { id: "participants", label: "Participants", icon: UsersRound },
];
export default function Workspace({
  mode,
  presentation,
}: {
  mode?: "new" | "preview";
  presentation?: "sheet";
}) {
  const params = useParams();
  const id = params.id;
  const navigate = useNavigate();
  const location = useLocation();
  const query = useQuery({
    queryKey: ["event", id],
    queryFn: () => eventsApi.get(id!),
    enabled: !!id && mode !== "new",
  });
  const event = query.data;
  if (mode === "new") return <CreateWizard inSheet={presentation === "sheet"} />;
  if (mode === "preview") return <EventPreview id={id || ""} />;
  if (query.isPending) return <Spinner />;
  if (query.isError || !event || !id)
    return <ErrorState retry={() => void query.refetch()} />;
  const pathSegments = location.pathname.split("/").filter(Boolean);
  const eventsIndex = pathSegments.indexOf("events");
  const tab =
    eventsIndex >= 0 && pathSegments.length <= eventsIndex + 2
      ? "overview"
      : (pathSegments.at(-1) ?? "overview");
  return (
    <>
      <div className="workspace-top">
        <div>
          <div className="workspace-kicker">
            EVENT WORKSPACE · {event.category || "UNCATEGORIZED"}
          </div>
          <div className="workspace-title">
            <h1>{event.title}</h1>
            <StatusBadge status={event.status} closed={event.registrationsClosed} />
          </div>
          <div style={{ fontSize: 10, color: "#858c83", marginTop: 7 }}>
            {formatDate(event.date)}
            {event.startTime ? ` · ${event.startTime}` : ""}
          </div>
        </div>
        <div className="heading-actions">
          <Button
            variant="secondary"
            onClick={() => navigate(`/app/events/${id}/preview`)}
          >
            <ExternalLink size={14} /> Preview
          </Button>
        </div>
      </div>
      <nav className="workspace-tabs" aria-label="Event workspace">
        {tabs.map((item) => (
          <button
            key={item.id}
            onClick={() =>
              navigate(`/app/events/${id}${item.id === "overview" ? "" : `/${item.id}`}`)
            }
            className={`workspace-tab ${tab === item.id ? "active" : ""}`}
          >
            <item.icon
              size={14}
              style={{
                display: "inline",
                verticalAlign: "middle",
                marginRight: 6,
              }}
            />
            {item.label}
          </button>
        ))}
      </nav>
      {event.status === "cancelled" && (
        <section className="event-cancellation-alert" role="status">
          <div>
            <strong>
              {event.cancellationReason
                ? "This event was cancelled by platform support."
                : "This event is cancelled."}
            </strong>
            <p>
              {event.cancellationReason?.trim() ||
                "No cancellation reason was provided. Contact the event administrator for details."}
            </p>
          </div>
        </section>
      )}
      {tab === "overview" && <Overview event={event} id={id} />}
      {tab === "details" && <Details event={event} id={id} />}
      {tab === "tickets" && <Tickets event={event} id={id} />}
      {tab === "page" && <PageBuilder id={id} />}
      {tab === "form" && <FormBuilder id={id} />}
      {tab === "participants" && <Participants id={id} />}
    </>
  );
}

function Overview({ event, id }: { event: Event; id: string }) {
  const [dialog, setDialog] = useState("");
  const [reason, setReason] = useState("");
  const [publishRequirements, setPublishRequirements] = useState<string[]>([]);
  const navigate = useNavigate();
  const qc = useQueryClient();
  const actions = useMutation({
    mutationFn: async (action: string) => {
      if (action === "delete") return eventsApi.remove(id);
      if (action === "takedown") return eventsApi.action(id, "cancel");
      return eventsApi.action(
        id,
        action as
          "publish" | "unpublish" | "close-registrations" | "reopen-registrations",
      );
    },
    onSuccess: async (_data, action) => {
      notify.success(action === "delete" ? "Event deleted." : "Event updated.");
      await qc.invalidateQueries({ queryKey: ["event", id] });
      await qc.invalidateQueries({ queryKey: ["events"] });
      if (action === "delete") location.assign("/app/events");
      setDialog("");
    },
    onError: (e) => {
      notify.error(errorMessage(e));
      if (e instanceof ApiError && e.code === "PUBLISH_REQUIREMENTS") {
        setPublishRequirements(e.details.map((item) => item.field));
        setDialog("publish");
      } else setDialog("");
    },
  });
  const tickets = useQuery({
    queryKey: ["tickets", id],
    queryFn: () => eventsApi.tickets(id),
  });
  const done = {
    details: !!event.date && !!event.description,
    tickets: (tickets.data?.length || 0) > 0,
    page: !!event.page?.headline,
    form: (event.formFields?.length || 0) > 0,
  };
  const steps = [
    { key: "details", label: "Add event details", to: "details" },
    { key: "tickets", label: "Create ticket categories", to: "tickets" },
    { key: "page", label: "Design the event page", to: "page" },
    { key: "form", label: "Set up registration questions", to: "form" },
  ];
  const completed = Object.values(done).filter(Boolean).length;
  const copy = async () => {
    const publicUrl = `${window.location.origin}/event/${event.slug}`;
    try {
      await copyTextToClipboard(publicUrl);
      notify.success("Public event link copied to clipboard.");
    } catch {
      notify.error(
        "Could not copy the public link. Select and copy it from the event details.",
      );
    }
  };
  return (
    <>
      <div className="section-grid">
        <Card className="checklist">
          <div className="section-head">
            <div>
              <h2>Make it ready to share</h2>
              <p>{completed} of 4 setup steps complete</p>
            </div>
            <Badge tone={completed === 4 ? "green" : "neutral"}>
              {completed === 4 ? "Ready" : "In progress"}
            </Badge>
          </div>
          <div className="setup-progress">
            <span style={{ width: `${completed * 25}%` }} />
          </div>
          {steps.map((item) => (
            <button
              key={item.key}
              className="check-row"
              style={{
                width: "100%",
                textAlign: "left",
                background: "transparent",
                border: 0,
              }}
              onClick={() => navigate(`/app/events/${id}/${item.to}`)}
            >
              <span
                className={`check-circle ${done[item.key as keyof typeof done] ? "done" : ""}`}
              >
                {done[item.key as keyof typeof done] ? <Check size={12} /> : null}
              </span>
              <span style={{ flex: 1 }}>{item.label}</span>
              <ArrowRight size={14} color="#8c938a" />
            </button>
          ))}
        </Card>
        <Card className="checklist">
          <div className="section-head">
            <div>
              <h2>At a glance</h2>
              <p>Event overview</p>
            </div>
            <CalendarDays size={17} color="#507855" />
          </div>
          <div className="answer-row">
            <span>Event date</span>
            <strong>{formatDate(event.date)}</strong>
          </div>
          <div className="answer-row">
            <span>Registration</span>
            <strong>
              {event.registrationsClosed
                ? "Closed"
                : event.status === "published"
                  ? "Open"
                  : "Not published"}
            </strong>
          </div>
          <div className="answer-row">
            <span>Guests registered</span>
            <strong>
              {event.totalRegistered || 0}
              {event.maxRegistrations != null ? ` of ${event.maxRegistrations}` : ""}
            </strong>
          </div>
          <div className="answer-row">
            <span>Public URL</span>
            <strong
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
              }}
            >
              /event/{event.slug}
              <button
                className="icon-surface"
                aria-label="Copy public event URL"
                onClick={() => void copy()}
              >
                <Copy size={13} />
              </button>
            </strong>
          </div>
        </Card>
      </div>
      <Card className="panel" style={{ marginTop: 15 }}>
        <div className="section-head">
          <div>
            <h2>Event actions</h2>
            <p>
              {event.status === "published"
                ? "Event updates are visible to guests on the public page."
                : event.status === "cancelled"
                  ? "This event was taken down and cannot be published again."
                  : "Complete the setup checklist, then publish to make this page public."}
            </p>
          </div>
        </div>
        <div className="heading-actions" style={{ flexWrap: "wrap", paddingBottom: 13 }}>
          {event.status === "cancelled" ? (
            <Button
              variant="primary"
              disabled
              title="Cancelled events cannot be published"
            >
              Event cancelled
            </Button>
          ) : event.status === "published" ? (
            <Button variant="secondary" onClick={() => setDialog("unpublish")}>
              Unpublish
            </Button>
          ) : (
            <Button variant="primary" onClick={() => setDialog("publish")}>
              Publish event
            </Button>
          )}
          {event.status === "published" &&
            (event.registrationsClosed ? (
              <Button
                variant="secondary"
                onClick={() => setDialog("reopen-registrations")}
              >
                Reopen registration
              </Button>
            ) : (
              <Button
                variant="secondary"
                onClick={() => setDialog("close-registrations")}
              >
                Close registration
              </Button>
            ))}
          <Button variant="secondary" onClick={() => void copy()}>
            <Link2 size={14} /> Copy public link
          </Button>
          {event.status !== "cancelled" && (
            <Button variant="danger" onClick={() => setDialog("takedown")}>
              Cancel event
            </Button>
          )}
          <Button variant="danger" onClick={() => setDialog("delete")}>
            Delete
          </Button>
        </div>
      </Card>
      <Modal
        open={!!dialog}
        close={() => setDialog("")}
        title={
          dialog === "publish"
            ? "Publish this event?"
            : dialog === "delete"
              ? "Delete this event?"
              : dialog === "takedown"
                ? "Cancel this event?"
                : "Confirm change"
        }
      >
        <p className="modal-copy">
          {dialog === "publish"
            ? "Complete all four setup steps below before publishing. Select an unfinished step to continue setup."
            : dialog === "delete"
              ? "This permanently removes the event, its ticket categories and registrations. This cannot be undone."
              : dialog === "takedown"
                ? "This event will be marked as cancelled and registration will stop."
                : `Apply ${dialog.replaceAll("-", " ")} to this event?`}
        </p>
        {dialog === "publish" && (
          <div style={{ display: "grid", gap: 6, marginTop: 13 }}>
            {publishRequirements.map((requirement) => (
              <div
                className="check-row"
                key={requirement}
                style={{ border: 0, padding: "4px 0" }}
              >
                <span className="check-circle" />
                {requirement} is required before publishing
              </div>
            ))}
            {steps.map((s) => (
              <button
                className="check-row"
                key={s.key}
                type="button"
                style={{
                  width: "100%",
                  border: 0,
                  padding: "7px 4px",
                  background: "transparent",
                  textAlign: "left",
                }}
                onClick={() => {
                  setDialog("");
                  navigate(`/app/events/${id}/${s.to}`);
                }}
              >
                <span
                  className={`check-circle ${done[s.key as keyof typeof done] ? "done" : ""}`}
                >
                  {done[s.key as keyof typeof done] ? <Check size={12} /> : null}
                </span>
                <span style={{ flex: 1 }}>{s.label}</span>
                <span className="publish-step-status">
                  {done[s.key as keyof typeof done] ? "Done" : "Set up"}
                </span>
                <ArrowRight size={13} />
              </button>
            ))}
          </div>
        )}
        {dialog === "takedown" && (
          <div style={{ marginTop: 14 }}>
            <Field label="Reason" htmlFor="reason">
              <Textarea
                id="reason"
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                placeholder="Why is this event being cancelled?"
              />
            </Field>
          </div>
        )}
        <div className="modal-actions">
          <Button variant="secondary" onClick={() => setDialog("")}>
            Go back
          </Button>
          <Button
            variant={dialog === "delete" || dialog === "takedown" ? "danger" : "primary"}
            loading={actions.isPending}
            disabled={
              (dialog === "publish" && completed < 4) ||
              (dialog === "takedown" && !reason.trim())
            }
            onClick={() => actions.mutate(dialog)}
          >
            {dialog === "delete"
              ? "Delete event"
              : dialog === "publish"
                ? "Publish event"
                : "Confirm"}
          </Button>
        </div>
      </Modal>
    </>
  );
}

function Details({ event, id }: { event: Event; id: string }) {
  const qc = useQueryClient();
  const [form, setForm] = useState({
    title: event.title,
    category: event.category || "",
    description: event.description || "",
    mode: event.mode || "offline",
    venue: event.venue || "",
    onlineLink: event.onlineLink || "",
    date: event.date?.slice(0, 10) || "",
    startTime: event.startTime || "",
    endTime: event.endTime || "",
    organizerName: event.organizerName || "",
    contactEmail: event.contactEmail || "",
    contactPhone: event.contactPhone || "",
    slug: event.slug,
    maxRegistrations: event.maxRegistrations?.toString() || "",
    registrationStart: event.registrationStart?.slice(0, 16) || "",
    registrationEnd: event.registrationEnd?.slice(0, 16) || "",
  });
  const [banner, setBanner] = useState<File>();
  const [logo, setLogo] = useState<File>();
  const bannerPreview = useFilePreview(banner);
  const logoPreview = useFilePreview(logo);
  const [slugCheck, setSlugCheck] = useState("");
  useEffect(() => {
    if (!form.slug.trim()) {
      setSlugCheck("Enter a public address.");
      return;
    }
    if (form.slug === event.slug) {
      setSlugCheck("Current address");
      return;
    }
    setSlugCheck("Checking availability…");
    const timer = setTimeout(() => {
      eventsApi
        .slugAvailable(form.slug)
        .then((available) => setSlugCheck(available ? "Available" : "Already in use"))
        .catch(() => setSlugCheck("Could not check this address"));
    }, 350);
    return () => clearTimeout(timer);
  }, [event.slug, form.slug]);
  const mutation = useMutation({
    mutationFn: () =>
      eventsApi.update(
        id,
        fileToForm(
          {
            ...form,
            maxRegistrations: form.maxRegistrations || undefined,
            registrationStart: form.registrationStart
              ? new Date(form.registrationStart).toISOString()
              : undefined,
            registrationEnd: form.registrationEnd
              ? new Date(form.registrationEnd).toISOString()
              : undefined,
          },
          { banner, logo },
        ),
      ),
    onSuccess: async () => {
      notify.success("Event details saved.");
      await qc.invalidateQueries({ queryKey: ["event", id] });
    },
    onError: (e) => notify.error(errorMessage(e)),
  });
  const submit = (e: FormEvent) => {
    e.preventDefault();
    mutation.mutate();
  };
  const updateSlug = async () => {
    if (slugCheck === "Available") {
      await eventsApi.updateSlug(id, form.slug);
      await qc.invalidateQueries({ queryKey: ["event", id] });
      notify.success("Public URL updated.");
    } else notify.error("Enter an available public address first.");
  };
  const set =
    (k: keyof typeof form) =>
    (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) =>
      setForm((v) => ({ ...v, [k]: e.target.value }));
  const media =
    (setter: (file: File | undefined) => void) =>
    (e: React.ChangeEvent<HTMLInputElement>) => {
      const file = e.target.files?.[0];
      if (!file) return;
      if (
        !["image/jpeg", "image/png", "image/webp", "image/gif"].includes(file.type) ||
        file.size > 5 * 1024 * 1024
      ) {
        notify.error("Choose a JPEG, PNG, WebP or GIF under 5 MB.");
        return;
      }
      setter(file);
    };
  return (
    <form className="form-shell" onSubmit={submit}>
      <Card className="form-card">
        <div className="section-head">
          <div>
            <h2>Event information</h2>
            <p>Keep the important details clear for your guests.</p>
          </div>
        </div>
        <div className="form-grid">
          <Field label="Event title" htmlFor="title">
            <Input id="title" required value={form.title} onChange={set("title")} />
          </Field>
          <Field label="Category" htmlFor="category">
            <Input
              id="category"
              value={form.category}
              onChange={set("category")}
              placeholder="Conference, workshop…"
            />
          </Field>
          <div className="span-2">
            <Field label="Description" htmlFor="description">
              <Textarea
                id="description"
                value={form.description}
                onChange={set("description")}
              />
            </Field>
          </div>
          <Field label="Format" htmlFor="mode">
            <Select id="mode" value={form.mode} onChange={set("mode")}>
              <option value="offline">In person</option>
              <option value="online">Online</option>
            </Select>
          </Field>
          <Field
            label={form.mode === "online" ? "Online meeting link" : "Venue"}
            htmlFor="venue"
          >
            <Input
              id="venue"
              value={form.mode === "online" ? form.onlineLink : form.venue}
              onChange={(e) =>
                setForm((v) => ({
                  ...v,
                  [form.mode === "online" ? "onlineLink" : "venue"]: e.target.value,
                }))
              }
            />
          </Field>
          <Field label="Date" htmlFor="date">
            <Input type="date" id="date" value={form.date} onChange={set("date")} />
          </Field>
          <div className="split-fields">
            <Field label="Starts" htmlFor="start">
              <Input
                type="time"
                id="start"
                value={form.startTime}
                onChange={set("startTime")}
              />
            </Field>
            <Field label="Ends" htmlFor="end">
              <Input
                type="time"
                id="end"
                value={form.endTime}
                onChange={set("endTime")}
              />
            </Field>
          </div>
          <Field label="Organizer name" htmlFor="organizer">
            <Input
              id="organizer"
              value={form.organizerName}
              onChange={set("organizerName")}
            />
          </Field>
          <Field label="Contact email" htmlFor="contact">
            <Input
              id="contact"
              type="email"
              value={form.contactEmail}
              onChange={set("contactEmail")}
            />
          </Field>
          <Field label="Contact phone" htmlFor="phone">
            <Input id="phone" value={form.contactPhone} onChange={set("contactPhone")} />
          </Field>
          <div className="span-2">
            <div className="split-fields">
              <Field label="Event banner" htmlFor="banner">
                <Input
                  id="banner"
                  type="file"
                  accept="image/jpeg,image/png,image/webp,image/gif"
                  onChange={media(setBanner)}
                />
              </Field>
              <Field label="Event logo" htmlFor="logo">
                <Input
                  id="logo"
                  type="file"
                  accept="image/jpeg,image/png,image/webp,image/gif"
                  onChange={media(setLogo)}
                />
              </Field>
            </div>
            {(bannerPreview || event.bannerUrl || logoPreview || event.logoUrl) && (
              <div
                style={{ display: "flex", gap: 10, marginTop: 10, alignItems: "center" }}
              >
                {(bannerPreview || event.bannerUrl) && (
                  <img
                    src={bannerPreview || event.bannerUrl}
                    alt="Event banner preview"
                    width="180"
                    height="68"
                    style={{
                      width: 180,
                      height: 68,
                      objectFit: "cover",
                      borderRadius: 8,
                    }}
                  />
                )}
                {(logoPreview || event.logoUrl) && (
                  <img
                    src={logoPreview || event.logoUrl}
                    alt="Event logo preview"
                    width="54"
                    height="54"
                    style={{ width: 54, height: 54, objectFit: "cover", borderRadius: 9 }}
                  />
                )}
              </div>
            )}
            <p className="field-hint">
              JPEG, PNG, WebP or GIF up to 5 MB. Leave empty to keep the current image.
            </p>
          </div>
          <div className="span-2">
            <div className="section-head" style={{ marginTop: 7 }}>
              <div>
                <h2>Registration window</h2>
                <p>Set when guests can reserve a place.</p>
              </div>
            </div>
            <div className="form-grid">
              <Field label="Maximum registrations" htmlFor="max">
                <Input
                  id="max"
                  type="number"
                  min="0"
                  value={form.maxRegistrations}
                  onChange={set("maxRegistrations")}
                  placeholder="No limit"
                />
              </Field>
              <Field label="Registration opens" htmlFor="opens">
                <Input
                  id="opens"
                  type="datetime-local"
                  value={form.registrationStart}
                  onChange={set("registrationStart")}
                />
              </Field>
              <Field label="Registration closes" htmlFor="closes">
                <Input
                  id="closes"
                  type="datetime-local"
                  value={form.registrationEnd}
                  onChange={set("registrationEnd")}
                />
              </Field>
            </div>
          </div>
          <div className="span-2">
            <div className="section-head" style={{ marginTop: 7 }}>
              <div>
                <h2>Public address</h2>
                <p>Changing the slug changes the shared event URL.</p>
              </div>
            </div>
            <div className="toolbar" style={{ margin: 0 }}>
              <Input value={form.slug} onChange={set("slug")} />
              <Button
                type="button"
                variant="secondary"
                disabled={slugCheck !== "Available"}
                onClick={() => void updateSlug()}
              >
                Update URL
              </Button>
            </div>
            {slugCheck && <p className="field-hint">{slugCheck}</p>}
          </div>
        </div>
        <div className="form-footer">
          <Button type="submit" loading={mutation.isPending}>
            Save details
          </Button>
        </div>
      </Card>
    </form>
  );
}

function CreateWizard({ inSheet = false }: { inSheet?: boolean }) {
  const navigate = useNavigate();
  const [step, setStep] = useState(0);
  const [busy, setBusy] = useState(false);
  const [banner, setBanner] = useState<File>();
  const [logo, setLogo] = useState<File>();
  const bannerPreview = useFilePreview(banner);
  const logoPreview = useFilePreview(logo);
  const [values, setValues] = useState({
    title: "",
    category: "",
    description: "",
    mode: "offline",
    venue: "",
    onlineLink: "",
    date: "",
    startTime: "",
    endTime: "",
    organizerName: "",
    contactEmail: "",
    contactPhone: "",
    maxRegistrations: "",
    registrationStart: "",
    registrationEnd: "",
  });
  const names = ["Basics", "Organizer", "Media", "Registration", "Review"];
  useEffect(() => {
    const saved = sessionStorage.getItem("gather-create-draft");
    if (saved)
      try {
        setValues(JSON.parse(saved) as typeof values);
      } catch {
        sessionStorage.removeItem("gather-create-draft");
      }
  }, []);
  useEffect(() => {
    sessionStorage.setItem("gather-create-draft", JSON.stringify(values));
  }, [values]);
  const set =
    (k: keyof typeof values) =>
    (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) =>
      setValues((v) => ({ ...v, [k]: e.target.value }));
  const go = (next: number) => {
    if (
      step === 0 &&
      (!values.title.trim() ||
        !values.date ||
        (values.mode === "offline" && !values.venue.trim()) ||
        (values.mode === "online" && !values.onlineLink.trim()))
    ) {
      notify.error("Complete the required event details first.");
      return;
    }
    if (step === 1 && (!values.organizerName || !values.contactEmail)) {
      notify.error("Add organizer name and contact email.");
      return;
    }
    setStep(next);
  };
  const image =
    (setter: (f: File | undefined) => void) =>
    (e: React.ChangeEvent<HTMLInputElement>) => {
      const file = e.target.files?.[0];
      if (!file) return;
      if (
        file.size > 5 * 1024 * 1024 ||
        !["image/jpeg", "image/png", "image/webp", "image/gif"].includes(file.type)
      ) {
        notify.error("Choose a JPEG, PNG, WebP or GIF under 5 MB.");
        return;
      }
      setter(file);
    };
  const create = async () => {
    setBusy(true);
    try {
      const event = await eventsApi.create(
        fileToForm(
          {
            ...values,
            maxRegistrations: values.maxRegistrations || undefined,
            registrationStart: values.registrationStart
              ? new Date(values.registrationStart).toISOString()
              : undefined,
            registrationEnd: values.registrationEnd
              ? new Date(values.registrationEnd).toISOString()
              : undefined,
          },
          { banner, logo },
        ),
      );
      sessionStorage.removeItem("gather-create-draft");
      notify.success("Your event draft is ready.");
      navigate(`/app/events/${idOf(event)}`);
    } catch (e) {
      notify.error(errorMessage(e));
    } finally {
      setBusy(false);
    }
  };
  return (
    <>
      {!inSheet && (
        <>
          <button className="button button-quiet" onClick={() => navigate("/app/events")}>
            <ArrowLeft size={14} /> All events
          </button>
          <div className="page-heading" style={{ marginTop: 17 }}>
            <div>
              <div className="eyebrow">New event</div>
              <h1 className="page-title">Start with the essentials.</h1>
              <p className="page-subtitle">
                You can refine the page and registration setup after creating your draft.
              </p>
            </div>
          </div>
        </>
      )}
      <div className="steps">
        {names.map((name, i) => (
          <div key={name} style={{ display: "contents" }}>
            <div
              className={`step-pill ${i === step ? "active" : ""} ${i < step ? "done" : ""}`}
            >
              <span>{i < step ? <Check size={12} /> : i + 1}</span>
              {name}
            </div>
            {i < names.length - 1 && <div className="step-line" />}
          </div>
        ))}
      </div>
      <Card className="form-card form-shell">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (step < 4) go(step + 1);
            else void create();
          }}
        >
          {step === 0 && (
            <>
              <div className="section-head">
                <div>
                  <h2>The basics</h2>
                  <p>Give guests a useful first impression.</p>
                </div>
              </div>
              <div className="form-grid">
                <Field label="Event title" htmlFor="title">
                  <Input
                    required
                    id="title"
                    value={values.title}
                    onChange={set("title")}
                    placeholder="e.g. A night of new ideas"
                  />
                </Field>
                <Field label="Category" htmlFor="category">
                  <Input
                    id="category"
                    value={values.category}
                    onChange={set("category")}
                    placeholder="Community, conference…"
                  />
                </Field>
                <div className="span-2">
                  <Field label="Description" htmlFor="description">
                    <Textarea
                      id="description"
                      value={values.description}
                      onChange={set("description")}
                      placeholder="What will guests experience?"
                    />
                  </Field>
                </div>
                <div className="span-2">
                  <span className="field-label">Where is it happening?</span>
                  <div className="radio-row">
                    <button
                      type="button"
                      className={`radio-option ${values.mode === "offline" ? "selected" : ""}`}
                      onClick={() => setValues((v) => ({ ...v, mode: "offline" }))}
                    >
                      <MapPin size={15} /> In person
                    </button>
                    <button
                      type="button"
                      className={`radio-option ${values.mode === "online" ? "selected" : ""}`}
                      onClick={() => setValues((v) => ({ ...v, mode: "online" }))}
                    >
                      <Globe2 size={15} /> Online
                    </button>
                  </div>
                </div>
                <Field label="Event date" htmlFor="date">
                  <Input
                    required
                    id="date"
                    type="date"
                    value={values.date}
                    onChange={set("date")}
                  />
                </Field>
                <div className="split-fields">
                  <Field label="Start time" htmlFor="start">
                    <Input
                      id="start"
                      type="time"
                      value={values.startTime}
                      onChange={set("startTime")}
                    />
                  </Field>
                  <Field label="End time" htmlFor="end">
                    <Input
                      id="end"
                      type="time"
                      value={values.endTime}
                      onChange={set("endTime")}
                    />
                  </Field>
                </div>
                <Field
                  label={
                    values.mode === "online" ? "Meeting link" : "Venue name and address"
                  }
                  htmlFor="venue"
                >
                  <Input
                    required
                    id="venue"
                    value={values.mode === "online" ? values.onlineLink : values.venue}
                    onChange={(e) =>
                      setValues((v) => ({
                        ...v,
                        [values.mode === "online" ? "onlineLink" : "venue"]:
                          e.target.value,
                      }))
                    }
                    placeholder={
                      values.mode === "online" ? "https://…" : "Studio, hall or address"
                    }
                  />
                </Field>
              </div>
            </>
          )}
          {step === 1 && (
            <>
              <div className="section-head">
                <div>
                  <h2>Who’s hosting?</h2>
                  <p>Help guests know who is welcoming them.</p>
                </div>
              </div>
              <div className="form-grid">
                <Field label="Organizer name" htmlFor="organizer">
                  <Input
                    required
                    id="organizer"
                    value={values.organizerName}
                    onChange={set("organizerName")}
                  />
                </Field>
                <Field label="Contact email" htmlFor="email">
                  <Input
                    required
                    type="email"
                    id="email"
                    value={values.contactEmail}
                    onChange={set("contactEmail")}
                  />
                </Field>
                <Field label="Contact phone" htmlFor="phone">
                  <Input
                    id="phone"
                    value={values.contactPhone}
                    onChange={set("contactPhone")}
                  />
                </Field>
              </div>
            </>
          )}
          {step === 2 && (
            <>
              <div className="section-head">
                <div>
                  <h2>Set the visual tone</h2>
                  <p>Add a banner and logo; you can change these later.</p>
                </div>
              </div>
              <div className="form-grid">
                <Field label="Event banner" htmlFor="banner">
                  <Input
                    id="banner"
                    type="file"
                    accept="image/jpeg,image/png,image/webp,image/gif"
                    onChange={image(setBanner)}
                  />
                  <p className="field-hint">Wide images work well. Up to 5 MB.</p>
                </Field>
                <Field label="Event logo" htmlFor="logo">
                  <Input
                    id="logo"
                    type="file"
                    accept="image/jpeg,image/png,image/webp,image/gif"
                    onChange={image(setLogo)}
                  />
                  <p className="field-hint">Square or transparent image. Up to 5 MB.</p>
                </Field>
              </div>
              {(bannerPreview || logoPreview) && (
                <div
                  style={{
                    display: "flex",
                    gap: 10,
                    marginTop: 15,
                    alignItems: "center",
                  }}
                >
                  {bannerPreview && (
                    <img
                      src={bannerPreview}
                      alt="Selected event banner preview"
                      width="180"
                      height="68"
                      style={{
                        width: 180,
                        height: 68,
                        objectFit: "cover",
                        borderRadius: 8,
                      }}
                    />
                  )}
                  {logoPreview && (
                    <img
                      src={logoPreview}
                      alt="Selected event logo preview"
                      width="54"
                      height="54"
                      style={{
                        width: 54,
                        height: 54,
                        objectFit: "cover",
                        borderRadius: 9,
                      }}
                    />
                  )}
                </div>
              )}
            </>
          )}
          {step === 3 && (
            <>
              <div className="section-head">
                <div>
                  <h2>Registration window</h2>
                  <p>Decide how many guests can register and when.</p>
                </div>
              </div>
              <div className="form-grid">
                <Field label="Maximum registrations" htmlFor="max">
                  <Input
                    id="max"
                    type="number"
                    min="0"
                    value={values.maxRegistrations}
                    onChange={set("maxRegistrations")}
                    placeholder="Leave blank for no cap"
                  />
                </Field>
                <Field label="Registration opens" htmlFor="opens">
                  <Input
                    id="opens"
                    type="datetime-local"
                    value={values.registrationStart}
                    onChange={set("registrationStart")}
                  />
                </Field>
                <Field label="Registration closes" htmlFor="closes">
                  <Input
                    id="closes"
                    type="datetime-local"
                    value={values.registrationEnd}
                    onChange={set("registrationEnd")}
                  />
                </Field>
              </div>
            </>
          )}
          {step === 4 && (
            <>
              <div className="section-head">
                <div>
                  <h2>Review your event</h2>
                  <p>This creates a private draft. You can publish after setup.</p>
                </div>
                <Badge>Draft</Badge>
              </div>
              <div className="answer-row">
                <span>Event</span>
                <strong>{values.title}</strong>
              </div>
              <div className="answer-row">
                <span>When</span>
                <strong>
                  {formatDate(values.date)}
                  {values.startTime ? ` · ${values.startTime}` : ""}
                </strong>
              </div>
              <div className="answer-row">
                <span>Where</span>
                <strong>
                  {values.mode === "online" ? values.onlineLink : values.venue}
                </strong>
              </div>
              <div className="answer-row">
                <span>Organizer</span>
                <strong>
                  {values.organizerName} · {values.contactEmail}
                </strong>
              </div>
            </>
          )}
          <div className="form-footer">
            {step > 0 && (
              <Button
                type="button"
                variant="secondary"
                onClick={() => setStep((s) => s - 1)}
              >
                Back
              </Button>
            )}
            <Button type="submit" loading={busy}>
              {step === 4 ? "Create event" : "Continue"}
              {step < 4 && <ArrowRight size={14} />}
            </Button>
          </div>
        </form>
      </Card>
    </>
  );
}

function useFilePreview(file?: File) {
  const [preview, setPreview] = useState("");
  useEffect(() => {
    if (!file) {
      setPreview("");
      return;
    }
    const url = URL.createObjectURL(file);
    setPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [file]);
  return preview;
}

function EventPreview({ id }: { id: string }) {
  const query = useQuery({
    queryKey: ["event-preview", id],
    queryFn: () => pageApi.preview(id),
  });
  if (query.isPending) return <Spinner />;
  if (query.isError || !query.data)
    return <ErrorState retry={() => void query.refetch()} />;
  const data = query.data as {
    event: Event;
    page: NonNullable<Event["page"]>;
    tickets: { id: string; name: string; remaining: number }[];
    formFields: NonNullable<Event["formFields"]>;
  };
  return (
    <div className="public-site">
      <div className="public-nav">
        <span className="public-brand">Gather preview</span>
        <Button variant="secondary" onClick={() => history.back()}>
          <ArrowLeft size={14} /> Back to editor
        </Button>
      </div>
      <EventLandingView event={data.event} page={data.page} />
      <div className="public-layout">
        <div />
        <Card className="register-card">
          <h2>Registration preview</h2>
          <p>Guest registration will appear here when your event is published.</p>
          <Badge>{data.event.status}</Badge>
        </Card>
      </div>
    </div>
  );
}
