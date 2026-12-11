import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { ChevronLeft, ChevronRight, Plus, Search } from "lucide-react";
import { Link } from "react-router-dom";
import { eventsApi } from "../../api/events";
import type { EventStatus } from "../../api/types";
import {
  Badge,
  Card,
  EmptyState,
  ErrorState,
  Select,
  Spinner,
} from "../../components/ui";
import { formatDate, idOf } from "../../lib/utils";

export default function Events() {
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("");
  const [timeframe, setTimeframe] = useState("");
  const [page, setPage] = useState(1);
  const query = useQuery({
    queryKey: ["events", { search, status, timeframe, page }],
    queryFn: () =>
      eventsApi.list({
        q: search || undefined,
        status: status || undefined,
        timeframe: timeframe || undefined,
        page,
        limit: 10,
      }),
  });
  const rows = query.data?.items || [];
  return (
    <>
      <div className="page-heading">
        <div>
          <div className="eyebrow">Your studio</div>
          <h1 className="page-title">Events</h1>
          <p className="page-subtitle">
            Plan the details, share the page, welcome your guests.
          </p>
        </div>
        <Link className="button button-primary" to="/app/events/new">
          <Plus size={15} /> Create event
        </Link>
      </div>
      <div className="toolbar">
        <div className="search-box">
          <Search size={15} />
          <input
            className="field"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            placeholder="Search events by name"
            aria-label="Search events"
          />
        </div>
        <Select
          className="filter-select"
          value={status}
          onChange={(e) => {
            setStatus(e.target.value);
            setPage(1);
          }}
          aria-label="Filter by status"
        >
          <option value="">All statuses</option>
          <option value="draft">Draft</option>
          <option value="published">Published</option>
          <option value="cancelled">Cancelled</option>
        </Select>
        <Select
          className="filter-select"
          value={timeframe}
          onChange={(e) => {
            setTimeframe(e.target.value);
            setPage(1);
          }}
          aria-label="Filter by date"
        >
          <option value="">Any date</option>
          <option value="upcoming">Upcoming</option>
          <option value="past">Past</option>
        </Select>
      </div>
      {query.isPending ? (
        <Spinner />
      ) : query.isError ? (
        <ErrorState retry={() => void query.refetch()} />
      ) : rows.length === 0 ? (
        <Card>
          <EmptyState
            title={search || status ? "No matching events" : "Your event board is clear"}
            description={
              search || status
                ? "Try another search or remove a filter."
                : "Start with a date and a good reason to get together."
            }
            action={
              !search && !status ? (
                <Link className="button button-primary" to="/app/events/new">
                  <Plus size={14} /> Create an event
                </Link>
              ) : undefined
            }
          />
        </Card>
      ) : (
        <>
          <Card className="event-list">
            <div className="event-table-wrap">
              <table className="event-table">
                <thead>
                  <tr>
                    <th>Event</th>
                    <th>Date</th>
                    <th>Status</th>
                    <th>Guests</th>
                    <th></th>
                  </tr>
                </thead>
                <tbody>
                  {rows.map((event) => (
                    <tr key={idOf(event)}>
                      <td>
                        <Link
                          to={`/app/events/${idOf(event)}`}
                          className="event-title-cell"
                        >
                          {event.title}
                          <div className="event-meta">
                            {event.category || "Uncategorized"} ·{" "}
                            {event.mode === "online"
                              ? "Online"
                              : event.venue || "Venue pending"}
                          </div>
                        </Link>
                      </td>
                      <td>{formatDate(event.date)}</td>
                      <td>
                        <StatusBadge
                          status={event.status}
                          closed={event.registrationsClosed}
                        />
                      </td>
                      <td>
                        {event.totalRegistered || 0}
                        {event.maxRegistrations != null
                          ? ` / ${event.maxRegistrations}`
                          : ""}
                      </td>
                      <td>
                        <Link className="subtle-link" to={`/app/events/${idOf(event)}`}>
                          Open <ChevronRight size={13} />
                        </Link>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="mobile-event-cards">
              {rows.map((event) => (
                <Link
                  className="card mobile-event-card"
                  key={idOf(event)}
                  to={`/app/events/${idOf(event)}`}
                >
                  <div className="mobile-event-card-top">
                    <strong>{event.title}</strong>
                    <StatusBadge
                      status={event.status}
                      closed={event.registrationsClosed}
                    />
                  </div>
                  <div className="mobile-event-meta">
                    <span>{formatDate(event.date)}</span>
                    <span>{event.totalRegistered || 0} guests</span>
                  </div>
                </Link>
              ))}
            </div>
            <div className="pagination">
              <span>{query.data?.pagination.total || 0} events</span>
              <div className="pagination-controls">
                <button
                  aria-label="Previous page"
                  disabled={page <= 1}
                  onClick={() => setPage((p) => p - 1)}
                >
                  <ChevronLeft size={14} />
                </button>
                <button
                  aria-label="Next page"
                  disabled={page >= (query.data?.pagination.pages || 1)}
                  onClick={() => setPage((p) => p + 1)}
                >
                  <ChevronRight size={14} />
                </button>
              </div>
            </div>
          </Card>
        </>
      )}
    </>
  );
}
export function StatusBadge({
  status,
  closed,
}: {
  status: EventStatus;
  closed?: boolean;
}) {
  if (closed && status === "published")
    return <Badge tone="amber">Registrations closed</Badge>;
  const tone =
    status === "published" ? "green" : status === "cancelled" ? "red" : "neutral";
  return <Badge tone={tone}>{status[0].toUpperCase() + status.slice(1)}</Badge>;
}
