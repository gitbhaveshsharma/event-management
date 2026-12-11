import { useQuery } from "@tanstack/react-query";
import { Check, Copy, Download, Printer } from "lucide-react";
import { Link, useParams } from "react-router-dom";
import { publicApi, qrUrl } from "../../api/publicEvents";
import { copyTextToClipboard, formatDate } from "../../lib/utils";
import { notify } from "../../lib/notify";
import { Button, Card, Spinner } from "../../components/ui";

export default function ConfirmationPage() {
  const { registrationId = "" } = useParams();
  const query = useQuery({
    queryKey: ["confirmation", registrationId],
    queryFn: () => publicApi.confirmation(registrationId),
  });
  if (query.isPending)
    return (
      <div className="public-site">
        <Spinner />
      </div>
    );
  if (query.isError || !query.data)
    return (
      <div className="marketing-page">
        <div className="empty-state" style={{ paddingTop: 100 }}>
          <div className="eyebrow">Registration unavailable</div>
          <h3>We couldn’t find that ticket.</h3>
          <p>Check the registration ID and try again.</p>
          <Link className="button button-secondary" to="/">
            Return home
          </Link>
        </div>
      </div>
    );
  const item = query.data;
  const copy = async () => {
    try {
      await copyTextToClipboard(item.id);
      notify.success("Registration ID copied.");
    } catch {
      notify.error("Could not copy the registration ID.");
    }
  };
  const calendar = () => {
    const start = item.eventDate ? new Date(item.eventDate) : new Date();
    const end = new Date(start.getTime() + 2 * 60 * 60 * 1000);
    const stamp = (date: Date) =>
      date
        .toISOString()
        .replace(/[-:]/g, "")
        .replace(/\.\d{3}/, "");
    const ics = [
      "BEGIN:VCALENDAR",
      "VERSION:2.0",
      "BEGIN:VEVENT",
      `UID:${item.id}@gather.app`,
      `DTSTAMP:${stamp(new Date())}`,
      `DTSTART:${stamp(start)}`,
      `DTEND:${stamp(end)}`,
      `SUMMARY:${item.eventTitle}`,
      `LOCATION:${item.venue || ""}`,
      "END:VEVENT",
      "END:VCALENDAR",
    ].join("\r\n");
    const link = document.createElement("a");
    link.href = URL.createObjectURL(new Blob([ics], { type: "text/calendar" }));
    link.download = "gather-event.ics";
    link.click();
    URL.revokeObjectURL(link.href);
  };
  return (
    <div className="public-site">
      <nav className="public-nav">
        <Link className="brand-lockup" to="/">
          <span className="brand-mark">g</span> gather
        </Link>
        <span className="public-nav-link">Your event ticket</span>
      </nav>
      <Card className="registration-success">
        <div className="success-mark">
          <Check size={26} />
        </div>
        <div className="eyebrow">You’re on the guest list</div>
        <h1 className="page-title" style={{ fontSize: 27 }}>
          {item.eventTitle}
        </h1>
        <p className="page-subtitle">We’ve saved a place for {item.name}.</p>
        <div className="confirm-id">
          {item.id}
          <button
            className="icon-button"
            aria-label="Copy registration ID"
            onClick={() => void copy()}
          >
            <Copy size={16} />
          </button>
        </div>
        <img
          className="qr-image"
          src={qrUrl(item.id)}
          alt={`QR ticket for registration ${item.id}`}
          width="160"
          height="160"
        />
        <div className="answer-row" style={{ textAlign: "left", marginTop: 18 }}>
          <span>Event date</span>
          <strong>{formatDate(item.eventDate)}</strong>
        </div>
        <div className="answer-row" style={{ textAlign: "left" }}>
          <span>{item.venue?.startsWith("http") ? "Online event" : "Location"}</span>
          <strong>{item.venue || "Details from the organizer"}</strong>
        </div>
        <div className="answer-row" style={{ textAlign: "left" }}>
          <span>Ticket</span>
          <strong>{item.ticket}</strong>
        </div>
        <div className="confirm-actions">
          <Button variant="secondary" onClick={() => window.print()}>
            <Printer size={14} /> Print ticket
          </Button>
          <Button variant="secondary" onClick={calendar}>
            <Download size={14} /> Add to calendar
          </Button>
        </div>
        <p className="confirmation-note">
          A confirmation email is on its way. If you don’t see it, check your spam folder.
        </p>
        <div className="no-print" style={{ marginTop: 18 }}>
          <Link className="subtle-link" to="/">
            Back to Gather
          </Link>
        </div>
      </Card>
    </div>
  );
}
