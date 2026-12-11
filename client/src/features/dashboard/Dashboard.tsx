import { useQuery } from "@tanstack/react-query";
import {
  ArrowRight,
  CalendarDays,
  ChartNoAxesColumnIncreasing,
  Clock3,
  Plus,
  UsersRound,
} from "lucide-react";
import { Link } from "react-router-dom";
import { dashboardApi } from "../../api/dashboard";
import { Card, EmptyState, ErrorState, Spinner, StatCard } from "../../components/ui";
import { formatDate, idOf } from "../../lib/utils";

export default function Dashboard() {
  const query = useQuery({
    queryKey: ["dashboard"],
    queryFn: dashboardApi.get,
  });
  const data = query.data;
  if (query.isPending)
    return (
      <>
        <div className="page-heading">
          <div>
            <div className="eyebrow">Your studio</div>
            <h1 className="page-title">Overview</h1>
          </div>
        </div>
        <Spinner />
      </>
    );
  if (query.isError || !data) return <ErrorState retry={() => void query.refetch()} />;
  return (
    <>
      <div className="page-heading">
        <div>
          <div className="eyebrow">Your studio</div>
          <h1 className="page-title">Overview</h1>
          <p className="page-subtitle">A clear view of what’s coming together.</p>
        </div>
        <Link className="button button-primary" to="/app/events/new">
          <Plus size={16} /> Create event
        </Link>
      </div>
      <div className="stat-grid">
        <StatCard
          label="Total events"
          value={data.totalEvents}
          icon={<CalendarDays size={16} />}
          note="Across your workspace"
        />
        <StatCard
          label="Open for registration"
          value={data.activeEvents}
          icon={<ChartNoAxesColumnIncreasing size={16} />}
          note="Published and accepting guests"
        />
        <StatCard
          label="Guest registrations"
          value={data.totalRegistrations}
          icon={<UsersRound size={16} />}
          note="All events combined"
        />
      </div>
      <div className="dashboard-grid">
        <Card className="panel">
          <div className="panel-heading">
            <h2>Coming up</h2>
            <Link className="subtle-link" to="/app/events">
              All events <ArrowRight size={13} />
            </Link>
          </div>
          {data.upcomingEvents.length ? (
            data.upcomingEvents.slice(0, 5).map((event) => (
              <Link
                className="event-row"
                key={idOf(event)}
                to={`/app/events/${idOf(event)}`}
              >
                <div className="date-chip">
                  <strong>{event.date ? new Date(event.date).getDate() : "—"}</strong>
                  <span>
                    {event.date
                      ? new Date(event.date).toLocaleDateString("en", {
                          month: "short",
                        })
                      : "TBD"}
                  </span>
                </div>
                <div className="event-row-copy">
                  <strong>{event.title}</strong>
                  <span>
                    {formatDate(event.date)}
                    {event.startTime ? ` · ${event.startTime}` : ""} ·{" "}
                    {event.mode === "online"
                      ? "Online"
                      : event.venue || "Venue to be added"}
                  </span>
                </div>
                <span
                  className={`badge ${event.status === "published" ? "badge-green" : event.status === "cancelled" ? "badge-red" : "badge-neutral"}`}
                >
                  {event.status}
                </span>
              </Link>
            ))
          ) : (
            <EmptyState
              title="Nothing on the calendar yet"
              description="Create your first event and it will show up here."
              action={
                <Link className="button button-secondary" to="/app/events/new">
                  Create an event
                </Link>
              }
            />
          )}
        </Card>
        <Card className="panel">
          <div className="panel-heading">
            <h2>Recent registrations</h2>
            <span className="badge badge-neutral">Latest</span>
          </div>
          {data.recentRegistrations.length ? (
            data.recentRegistrations.slice(0, 7).map((item, i) => (
              <div className="activity-row" key={`${item.registrationId}-${i}`}>
                <div className="activity-avatar">
                  {item.name.slice(0, 1).toUpperCase()}
                </div>
                <div className="activity-copy">
                  <strong>{item.name}</strong>
                  <span>
                    {item.eventTitle} · {formatDate(item.createdAt)}
                  </span>
                </div>
              </div>
            ))
          ) : (
            <EmptyState
              title="The guest list starts here"
              description="Once someone registers, their details will appear here."
            />
          )}
        </Card>
      </div>
      {data.pastEvents.length > 0 && (
        <Card className="panel" style={{ marginTop: 16 }}>
          <div className="panel-heading">
            <h2>Recently wrapped</h2>
            <span style={{ fontSize: 10, color: "#858c83" }}>
              {data.pastEvents.length} past events
            </span>
          </div>
          {data.pastEvents.slice(0, 3).map((event) => (
            <Link
              className="event-row"
              key={idOf(event)}
              to={`/app/events/${idOf(event)}`}
            >
              <div className="date-chip">
                <Clock3 size={16} />
              </div>
              <div className="event-row-copy">
                <strong>{event.title}</strong>
                <span>{formatDate(event.date)}</span>
              </div>
              <span className="badge badge-neutral">Past</span>
            </Link>
          ))}
        </Card>
      )}
    </>
  );
}
