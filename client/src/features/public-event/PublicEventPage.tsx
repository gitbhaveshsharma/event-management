import { useEffect, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { ArrowLeft, Globe2, MapPin } from "lucide-react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { publicApi } from "../../api/publicEvents";
import { ApiError, getErrorMessage } from "../../api/client";
import type { FormField } from "../../api/types";
import { EventLandingView, EventSections } from "./EventLandingView";
import { safeUrl } from "../../lib/utils";
import { DynamicForm } from "./DynamicForm";
import { Card, ErrorState, Spinner } from "../../components/ui";
import { notify } from "../../lib/notify";

const closedMessage: Record<string, string> = {
  closed_by_organizer: "Registration is closed by the organizer.",
  not_started: "Registration opens soon. Check back a little later.",
  ended: "Registration has ended for this event.",
  sold_out: "All available places have been reserved.",
};
export default function PublicEventPage() {
  const { slug = "" } = useParams();
  const navigate = useNavigate();
  const query = useQuery({
    queryKey: ["public-event", slug],
    queryFn: () => publicApi.getEvent(slug),
  });
  const data = query.data;
  const [ticket, setTicket] = useState("");
  const [busy, setBusy] = useState(false);
  const [externalError, setExternalError] = useState("");
  const [externalErrors, setExternalErrors] = useState<Record<string, string>>({});
  useEffect(() => {
    if (data?.event.title) document.title = `${data.event.title} — Gather`;
  }, [data?.event.title]);
  if (query.isPending)
    return (
      <div className="public-site">
        <Spinner />
      </div>
    );
  if (
    query.isError &&
    query.error instanceof ApiError &&
    query.error.code !== "EVENT_NOT_FOUND"
  )
    return (
      <div className="public-site">
        <ErrorState retry={() => void query.refetch()} />
      </div>
    );
  if (query.isError || !data)
    return (
      <div className="marketing-page">
        <div className="public-nav">
          <Link className="public-event-back" to="/events">
            <ArrowLeft size={15} /> All events
          </Link>
        </div>
        <div className="empty-state" style={{ paddingTop: 90 }}>
          <div className="eyebrow">Event unavailable</div>
          <h3>This event could not be found.</h3>
          <p>It may be unpublished or the link may have changed.</p>
        </div>
      </div>
    );
  const submit = async (answers: Record<string, unknown>) => {
    if (!ticket) {
      setExternalError("Choose a ticket category first.");
      return;
    }
    setBusy(true);
    setExternalError("");
    setExternalErrors({});
    try {
      const result = await publicApi.register(slug, {
        ticketCategoryId: ticket,
        answers,
      });
      notify.success("You’re on the guest list. Confirmation is on its way.");
      navigate(`/registration/${result.registrationId}`);
    } catch (e) {
      if (e instanceof ApiError && e.code === "SOLD_OUT") {
        await query.refetch();
        notify.error(getErrorMessage(e.code));
        return;
      }
      if (e instanceof ApiError && e.code === "ALREADY_REGISTERED") {
        setExternalErrors({ email: getErrorMessage(e.code) });
        notify.error(getErrorMessage(e.code));
        return;
      }
      if (e instanceof ApiError && e.details.length) {
        const message = e.details.map((x) => x.message).join(" · ");
        setExternalError(message);
        setExternalErrors(
          Object.fromEntries(
            e.details.map((detail) => [
              detail.field.replace(/^answers\./, ""),
              detail.message,
            ]),
          ),
        );
        notify.error("Check the registration details and try again.");
      } else
        notify.error(getErrorMessage(e instanceof ApiError ? e.code : "INTERNAL_ERROR"));
    } finally {
      setBusy(false);
    }
  };
  const fields = data.formFields.map((field, index) => ({
    ...field,
    isSystem: ["fullName", "email", "phone"].includes(field.key),
    order: field.order ?? index,
  })) as FormField[];
  return (
    <div className="public-site" style={{ background: data.page.theme.backgroundColor }}>
      <nav className="public-nav public-event-nav">
        <div className="public-event-nav-inner">
          <div className="public-event-nav-start">
            <Link className="public-event-back" to="/events">
              <ArrowLeft size={15} /> All events
            </Link>
            <span className="public-event-title" title={data.event.title}>
              {data.event.title}
            </span>
          </div>
          <div className="public-event-host">
            {safeUrl(data.event.logoUrl) ? (
              <img
                src={safeUrl(data.event.logoUrl)}
                alt=""
                width="30"
                height="30"
                style={{ objectFit: "cover", borderRadius: 8 }}
              />
            ) : null}
            <span>{data.event.organizerName || "Event organizer"}</span>
          </div>
          <div className="public-event-actions">
            {data.event.contactEmail ? (
              <a className="public-nav-link" href={`mailto:${data.event.contactEmail}`}>
                Contact organizer
              </a>
            ) : null}
            <a className="button button-primary" href="#registration-card">
              Register
            </a>
          </div>
        </div>
      </nav>
      <EventLandingView event={data.event} page={data.page} withSections={false} />
      <div className="public-layout">
        <div>
          <EventSections page={data.page} template={data.page.template} />
          <section className="landing-section">
            <h2>Event details</h2>
            <p>{data.event.description}</p>
            <p>
              <strong>
                {data.event.mode === "online" ? (
                  <Globe2
                    size={13}
                    style={{ display: "inline", verticalAlign: "middle" }}
                  />
                ) : (
                  <MapPin
                    size={13}
                    style={{ display: "inline", verticalAlign: "middle" }}
                  />
                )}{" "}
              </strong>
              {data.event.mode === "online" ? "Online event" : data.event.venue}
            </p>
          </section>
        </div>
        <aside>
          <Card className="register-card" id="registration-card">
            <h2>Save your place</h2>
            <p>Choose a ticket and share a few details to join this gathering.</p>
            {data.registrationOpen ? (
              <>
                <div
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    fontSize: 10,
                    color: "#7b8379",
                    marginBottom: 8,
                  }}
                >
                  <span>Available places</span>
                  <strong>{data.totalRemaining}</strong>
                </div>
                {data.tickets.map((item) => (
                  <button
                    key={item.id}
                    className={`ticket-option ${ticket === item.id ? "selected" : ""}`}
                    disabled={!item.remaining}
                    onClick={() => {
                      setTicket(item.id);
                      setExternalError("");
                    }}
                  >
                    <span>
                      <strong>{item.name}</strong>
                      {item.description && (
                        <span style={{ display: "block", marginTop: 5 }}>
                          {item.description}
                        </span>
                      )}
                    </span>
                    <span>{item.remaining ? `${item.remaining} left` : "Sold out"}</span>
                  </button>
                ))}
                {fields.length > 0 && (
                  <DynamicForm
                    fields={fields}
                    onSubmit={submit}
                    busy={busy}
                    externalError={externalError}
                    externalErrors={externalErrors}
                  />
                )}
              </>
            ) : (
              <div className="closed-banner">
                {closedMessage[data.registrationClosedReason || ""] ||
                  "Registration is currently unavailable."}
              </div>
            )}
          </Card>
        </aside>
      </div>
    </div>
  );
}
