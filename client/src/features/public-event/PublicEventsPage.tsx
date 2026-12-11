import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import {
  ArrowRight,
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  Clock3,
  Globe2,
  MapPin,
  Search,
} from "lucide-react";
import { Link } from "react-router-dom";
import { publicApi } from "../../api/publicEvents";
import type { PublicEventSummary } from "../../api/types";
import { ErrorState, Input, Select, Spinner } from "../../components/ui";
import { MarketingHeader } from "../../components/layout/Shell";
import { formatDate, safeUrl } from "../../lib/utils";

export default function PublicEventsPage() {
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("");
  const [timeframe, setTimeframe] = useState("");
  const [mode, setMode] = useState("");
  const [page, setPage] = useState(1);
  const query = useQuery({
    queryKey: ["public-events", { search, category, timeframe, mode, page }],
    queryFn: () =>
      publicApi.listEvents({
        q: search.trim() || undefined,
        category: category || undefined,
        timeframe: timeframe || undefined,
        mode: mode || undefined,
        page,
        limit: 12,
      }),
  });
  const events = query.data?.items ?? [];

  return (
    <div className="marketing-page public-events-page">
      <MarketingHeader />
      <main className="public-events-main">
        <div className="public-events-heading">
          <div className="eyebrow">Open invitations</div>
          <h1>Find your next gathering.</h1>
          <p>Browse published events and find a room worth being in.</p>
        </div>

        <div className="public-events-filters" aria-label="Search and filter events">
          <label className="public-events-search">
            <Search size={17} aria-hidden="true" />
            <Input
              aria-label="Search public events"
              placeholder="Search by event, topic, or place"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
            />
          </label>
          <Select
            aria-label="Filter events by category"
            value={category}
            onChange={(e) => {
              setCategory(e.target.value);
              setPage(1);
            }}
          >
            <option value="">All categories</option>
            {(query.data?.categories ?? []).map((item) => (
              <option key={item} value={item}>
                {item}
              </option>
            ))}
          </Select>
          <Select
            aria-label="Filter events by date"
            value={timeframe}
            onChange={(e) => {
              setTimeframe(e.target.value);
              setPage(1);
            }}
          >
            <option value="">Any date</option>
            <option value="upcoming">Upcoming</option>
            <option value="past">Past events</option>
          </Select>
          <Select
            aria-label="Filter events by format"
            value={mode}
            onChange={(e) => {
              setMode(e.target.value);
              setPage(1);
            }}
          >
            <option value="">All formats</option>
            <option value="offline">In person</option>
            <option value="online">Online</option>
          </Select>
        </div>

        {query.isPending ? (
          <Spinner label="Loading public events" />
        ) : query.isError ? (
          <ErrorState retry={() => void query.refetch()} />
        ) : events.length === 0 ? (
          <div className="public-events-empty">
            <div className="eyebrow">Nothing on the board</div>
            <h2>No public events match those filters.</h2>
            <p>Try a different search or clear one of the filters.</p>
          </div>
        ) : (
          <>
            <div className="public-events-results">
              <span>
                {query.data?.pagination.total ?? 0} published{" "}
                {(query.data?.pagination.total ?? 0) === 1 ? "event" : "events"}
              </span>
              {(search || category || timeframe || mode) && (
                <button
                  type="button"
                  onClick={() => {
                    setSearch("");
                    setCategory("");
                    setTimeframe("");
                    setMode("");
                    setPage(1);
                  }}
                >
                  Clear filters
                </button>
              )}
            </div>
            <div className="public-event-grid">
              {events.map((event) => (
                <PublicEventCard key={event.slug} event={event} />
              ))}
            </div>
            <div className="public-events-pagination">
              <span>
                Page {query.data?.pagination.page ?? 1} of{" "}
                {query.data?.pagination.pages ?? 1}
              </span>
              <div>
                <button
                  type="button"
                  aria-label="Previous page"
                  disabled={page <= 1}
                  onClick={() => setPage((current) => current - 1)}
                >
                  <ChevronLeft size={16} />
                </button>
                <button
                  type="button"
                  aria-label="Next page"
                  disabled={page >= (query.data?.pagination.pages ?? 1)}
                  onClick={() => setPage((current) => current + 1)}
                >
                  <ChevronRight size={16} />
                </button>
              </div>
            </div>
          </>
        )}
      </main>
      <div className="marketing-footer">Gather the people. Make the moment.</div>
    </div>
  );
}

function PublicEventCard({ event }: { event: PublicEventSummary }) {
  const image = safeUrl(event.bannerUrl);
  return (
    <Link className="public-event-card" to={`/event/${event.slug}`}>
      <div
        className={`public-event-card-image ${image ? "has-image" : ""}`}
        style={image ? { backgroundImage: `url(${image})` } : undefined}
      >
        {event.category && <span>{event.category}</span>}
      </div>
      <div className="public-event-card-body">
        <div className="public-event-card-date">
          <CalendarDays size={14} /> {formatDate(event.date)}
          {event.startTime && (
            <>
              <Clock3 size={14} /> {event.startTime}
            </>
          )}
        </div>
        <h2>{event.title}</h2>
        <p>{event.description || "Join this upcoming gathering."}</p>
        <div className="public-event-card-footer">
          <span>
            {event.mode === "online" ? <Globe2 size={14} /> : <MapPin size={14} />}
            {event.mode === "online"
              ? "Online event"
              : event.venue || "Venue details soon"}
          </span>
          <span className="public-event-card-link">
            Event details <ArrowRight size={14} />
          </span>
        </div>
      </div>
    </Link>
  );
}
