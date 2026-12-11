import { useEffect, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { Download, Search, UsersRound } from "lucide-react";
import { ticketsApi } from "../../api/tickets";
import type { Registration } from "../../api/types";
import { ApiError, getErrorMessage } from "../../api/client";
import {
  Badge,
  Button,
  Card,
  EmptyState,
  ErrorState,
  Input,
  Select,
  Spinner,
  StatCard,
} from "../../components/ui";
import { notify } from "../../lib/notify";
import { formatDate } from "../../lib/utils";

export default function Participants({ id }: { id: string }) {
  const [q, setQ] = useState("");
  const [debounced, setDebounced] = useState("");
  const [ticketId, setTicketId] = useState("");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [sort, setSort] = useState("newest");
  const [page, setPage] = useState(1);
  const [selected, setSelected] = useState<Registration>();
  const qc = useQueryClient();
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebounced(q);
      setPage(1);
    }, 300);
    return () => clearTimeout(timer);
  }, [q]);
  const params = {
    q: debounced || undefined,
    ticketId: ticketId || undefined,
    from: from ? `${from}T00:00:00.000Z` : undefined,
    to: to ? `${to}T23:59:59.999Z` : undefined,
    sort,
    page,
    limit: 10,
  };
  const query = useQuery({
    queryKey: ["participants", id, params],
    queryFn: () => ticketsApi.participants(id, params),
  });
  const stats = useQuery({
    queryKey: ["stats", id],
    queryFn: () => ticketsApi.stats(id),
  });
  const ticketQuery = useQuery({
    queryKey: ["tickets", id],
    queryFn: () => ticketsApi.list(id),
  });
  const detail = useQuery({
    queryKey: ["participant", id, selected?.registrationId],
    queryFn: () => ticketsApi.detail(id, selected!.registrationId),
    enabled: !!selected,
  });
  const resend = useMutation({
    mutationFn: () => ticketsApi.resend(id, selected!.registrationId),
    onSuccess: async () => {
      notify.success("Confirmation email queued.");
      await qc.invalidateQueries({
        queryKey: ["participant", id, selected?.registrationId],
      });
    },
    onError: (e) =>
      notify.error(getErrorMessage(e instanceof ApiError ? e.code : "INTERNAL_ERROR")),
  });
  const exportCsv = async () => {
    const promise = (async () => {
      const response = await ticketsApi.export(id, {
        ...params,
        page: undefined,
        limit: undefined,
      });
      const disposition = response.headers["content-disposition"] as string | undefined;
      const fileName =
        disposition?.match(/filename=([^;]+)/i)?.[1]?.replaceAll('"', "") ||
        "participants.csv";
      const link = document.createElement("a");
      link.href = URL.createObjectURL(response.data as Blob);
      link.download = fileName;
      link.click();
      URL.revokeObjectURL(link.href);
    })();
    notify.promise(
      promise,
      {
        loading: "Preparing your CSV…",
        success: "CSV export downloaded.",
        error: "Could not export participants.",
      },
      "participants-export",
    );
    try {
      await promise;
    } catch (e) {
      notify.error(getErrorMessage(e instanceof ApiError ? e.code : "INTERNAL_ERROR"));
    }
  };
  if (query.isPending) return <Spinner />;
  if (query.isError || !query.data)
    return <ErrorState retry={() => void query.refetch()} />;
  const registrations = query.data.items;
  return (
    <>
      <div className="stat-grid">
        <StatCard
          label="Registrations"
          value={stats.data?.totalRegistrations || 0}
          icon={<UsersRound size={16} />}
          note="Across the selected event"
        />
        <StatCard
          label="Seats remaining"
          value={stats.data?.seatsRemaining ?? "—"}
          icon={<UsersRound size={16} />}
          note="Available across ticket categories"
        />
        <Card className="stat-card">
          <div className="stat-head">
            <span>By ticket category</span>
            <span className="stat-icon">T</span>
          </div>
          <div style={{ display: "grid", gap: 6, marginTop: 12 }}>
            {stats.data?.perCategory.slice(0, 3).map((item) => (
              <div
                key={item.id}
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  fontSize: 10,
                }}
              >
                <span>{item.name}</span>
                <strong>
                  {item.sold} / {item.quantity}
                </strong>
              </div>
            )) || <span className="field-hint">No categories yet</span>}
          </div>
        </Card>
      </div>
      <Card className="chart-card" style={{ marginTop: 14 }}>
        <div className="panel-heading">
          <h2>Registrations over time</h2>
          <span className="field-hint">Daily totals</span>
        </div>
        {stats.data?.overTime.length ? (
          <ResponsiveContainer width="100%" height="82%">
            <BarChart data={stats.data.overTime}>
              <CartesianGrid vertical={false} stroke="#edf0eb" />
              <XAxis
                dataKey="_id"
                tick={{ fontSize: 9, fill: "#828980" }}
                tickFormatter={(v) =>
                  new Date(v).toLocaleDateString("en", {
                    month: "short",
                    day: "numeric",
                  })
                }
              />
              <YAxis allowDecimals={false} tick={{ fontSize: 9, fill: "#828980" }} />
              <Tooltip />
              <Bar dataKey="count" fill="#67966d" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        ) : (
          <EmptyState
            title="Your activity chart will appear here"
            description="The chart fills in as registrations come through."
          />
        )}
      </Card>
      <div className="toolbar" style={{ marginTop: 17 }}>
        <div className="search-box">
          <Search size={15} />
          <Input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Search name, email or phone"
            aria-label="Search participants"
          />
        </div>
        <Select
          className="filter-select"
          value={ticketId}
          onChange={(e) => setTicketId(e.target.value)}
          aria-label="Filter by ticket"
        >
          <option value="">All tickets</option>
          {ticketQuery.data?.map((ticket) => (
            <option key={ticket._id || ticket.id} value={ticket._id || ticket.id}>
              {ticket.name}
            </option>
          ))}
        </Select>
        <Input
          aria-label="From date"
          type="date"
          style={{ width: 135 }}
          value={from}
          onChange={(e) => setFrom(e.target.value)}
        />
        <Input
          aria-label="To date"
          type="date"
          style={{ width: 135 }}
          value={to}
          onChange={(e) => setTo(e.target.value)}
        />
        <Select
          className="filter-select"
          value={sort}
          onChange={(e) => setSort(e.target.value)}
          aria-label="Sort registrations"
        >
          <option value="newest">Newest first</option>
          <option value="oldest">Oldest first</option>
        </Select>
        <Button variant="secondary" onClick={() => void exportCsv()}>
          <Download size={14} /> Export CSV
        </Button>
      </div>
      {registrations.length ? (
        <Card className="event-list">
          <div className="event-table-wrap">
            <table className="event-table">
              <thead>
                <tr>
                  <th>Guest</th>
                  <th>Ticket</th>
                  <th>Registered</th>
                  <th>Email status</th>
                </tr>
              </thead>
              <tbody>
                {registrations.map((item, i) => (
                  <tr
                    key={item.registrationId || item._id || i}
                    onClick={() => setSelected(item)}
                    style={{ cursor: "pointer" }}
                  >
                    <td className="event-title-cell">
                      {item.name}
                      <div className="event-meta">{item.email}</div>
                    </td>
                    <td>
                      {typeof item.ticketCategoryId === "object"
                        ? item.ticketCategoryId.name
                        : "Ticket"}
                    </td>
                    <td>{formatDate(item.createdAt)}</td>
                    <td>
                      <Badge
                        tone={
                          item.emailStatus === "sent"
                            ? "green"
                            : item.emailStatus === "failed"
                              ? "red"
                              : "amber"
                        }
                      >
                        {item.emailStatus || "pending"}
                      </Badge>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="mobile-event-cards">
            {registrations.map((item) => (
              <button
                key={item.registrationId}
                className="card mobile-event-card"
                onClick={() => setSelected(item)}
                style={{ textAlign: "left" }}
              >
                <div className="mobile-event-card-top">
                  <strong>{item.name}</strong>
                  <Badge>{item.emailStatus || "pending"}</Badge>
                </div>
                <div className="mobile-event-meta">
                  <span>{item.email}</span>
                  <span>{formatDate(item.createdAt)}</span>
                </div>
              </button>
            ))}
          </div>
          <div className="pagination">
            <span>{query.data.pagination.total} guests</span>
            <div className="pagination-controls">
              <button disabled={page <= 1} onClick={() => setPage((p) => p - 1)}>
                Previous
              </button>
              <button
                disabled={page >= query.data.pagination.pages}
                onClick={() => setPage((p) => p + 1)}
              >
                Next
              </button>
            </div>
          </div>
        </Card>
      ) : (
        <Card>
          <EmptyState
            title="No registrations match"
            description="Adjust your filters, or share your event page to welcome the first guest."
          />
        </Card>
      )}
      {selected && (
        <>
          <button
            className="drawer-backdrop"
            aria-label="Close participant detail"
            onClick={() => setSelected(undefined)}
          />
          <aside className="drawer">
            <div className="drawer-head">
              <h2>Guest details</h2>
              <Button variant="quiet" onClick={() => setSelected(undefined)}>
                Close
              </Button>
            </div>
            {detail.isPending ? (
              <Spinner />
            ) : detail.isError || !detail.data ? (
              <div className="error-state">
                <h3>Couldn’t load this registration</h3>
                <Button variant="secondary" onClick={() => void detail.refetch()}>
                  Try again
                </Button>
              </div>
            ) : (
              <>
                <div className="eyebrow">REGISTRATION · {detail.data.registrationId}</div>
                <h3 style={{ font: "700 20px Manrope", margin: "5px 0" }}>
                  {detail.data.name}
                </h3>
                <p className="page-subtitle">
                  {detail.data.email}
                  {detail.data.phone ? ` · ${detail.data.phone}` : ""}
                </p>
                <div className="answer-row">
                  <span>Email status</span>
                  <strong>{detail.data.emailStatus}</strong>
                </div>
                <div className="answer-row">
                  <span>Registered</span>
                  <strong>{formatDate(detail.data.createdAt)}</strong>
                </div>
                <div className="answer-row">
                  <span>Ticket</span>
                  <strong>
                    {typeof detail.data.ticketCategoryId === "object"
                      ? detail.data.ticketCategoryId.name
                      : "Ticket"}
                  </strong>
                </div>
                <div
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                    marginTop: 20,
                  }}
                >
                  <strong style={{ fontSize: 12 }}>Registration answers</strong>
                  <Button
                    variant="secondary"
                    loading={resend.isPending}
                    onClick={() => resend.mutate()}
                  >
                    Resend email
                  </Button>
                </div>
                {detail.data.answers?.map((answer) => (
                  <div className="answer-row" key={answer.key}>
                    <span>{answer.label}</span>
                    <strong>
                      {Array.isArray(answer.value)
                        ? answer.value.join(", ")
                        : String(answer.value ?? "—")}
                    </strong>
                  </div>
                ))}
              </>
            )}
          </aside>
        </>
      )}
    </>
  );
}
