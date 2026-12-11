import { useState, type FormEvent } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Building2, CalendarDays, LogOut, ShieldCheck, UsersRound } from "lucide-react";
import { Link, useNavigate } from "react-router-dom";
import { adminApi } from "../../api/admin";
import { authApi } from "../../api/auth";
import type { AdminEvent, AdminOrganization } from "../../api/types";
import { ApiError, getErrorMessage } from "../../api/client";
import { Badge, Button, Card, Field, Input, Modal, Spinner } from "../../components/ui";
import { notify } from "../../lib/notify";
import { errorMessage, idOf, formatDate } from "../../lib/utils";

export default function AdminPages({
  mode,
}: {
  mode: "login" | "stats" | "organizations" | "events";
}) {
  if (mode === "login") return <AdminLogin />;
  return <AdminPanel mode={mode} />;
}
function AdminLogin() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const navigate = useNavigate();
  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true);
    try {
      await adminApi.login(email, password);
      notify.success("Admin session started.");
      navigate("/admin", { replace: true });
    } catch (error) {
      notify.error(
        getErrorMessage(error instanceof ApiError ? error.code : "INTERNAL_ERROR"),
      );
    } finally {
      setBusy(false);
    }
  };
  return (
    <div className="auth-page">
      <section className="auth-story">
        <Link className="brand-lockup" to="/">
          <span className="brand-mark">g</span> gather
        </Link>
        <div className="auth-story-copy">
          <div className="eyebrow">Platform operations</div>
          <h1>Keep the whole platform in view.</h1>
          <p>Review organizations, events and registration activity.</p>
        </div>
      </section>
      <section className="auth-card-wrap">
        <Card className="auth-card">
          <div className="success-mark" style={{ margin: "0 0 16px" }}>
            <ShieldCheck size={23} />
          </div>
          <h2>Admin sign in</h2>
          <p>Use your platform administrator credentials.</p>
          <form onSubmit={submit}>
            <Field label="Email address" htmlFor="admin-email">
              <Input
                id="admin-email"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
            </Field>
            <div style={{ marginTop: 14 }}>
              <Field label="Password" htmlFor="admin-password">
                <Input
                  id="admin-password"
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                />
              </Field>
            </div>
            <Button loading={busy} style={{ width: "100%", marginTop: 19 }}>
              Sign in
            </Button>
          </form>
          <div className="auth-foot">
            <Link to="/">Return to Gather</Link>
          </div>
        </Card>
      </section>
    </div>
  );
}
function AdminPanel({ mode }: { mode: "stats" | "organizations" | "events" }) {
  const navigate = useNavigate();
  const qc = useQueryClient();
  const stats = useQuery({
    queryKey: ["admin-stats"],
    queryFn: adminApi.stats,
    enabled: mode === "stats",
  });
  const orgs = useQuery({
    queryKey: ["admin-organizations"],
    queryFn: adminApi.organizations,
    enabled: mode === "organizations",
  });
  const events = useQuery({
    queryKey: ["admin-events"],
    queryFn: adminApi.events,
    enabled: mode === "events",
  });
  const [organization, setOrganization] = useState<AdminOrganization>();
  const [event, setEvent] = useState<AdminEvent>();
  const [reason, setReason] = useState("");
  const [logoutOpen, setLogoutOpen] = useState(false);
  const status = useMutation({
    mutationFn: () =>
      adminApi.setOrganization(idOf(organization!), !organization!.isActive),
    onSuccess: async () => {
      notify.success("Organization status updated.");
      setOrganization(undefined);
      await qc.invalidateQueries({ queryKey: ["admin-organizations"] });
    },
    onError: (e) => notify.error(errorMessage(e)),
  });
  const takeDown = useMutation({
    mutationFn: () => adminApi.takeDown(idOf(event!), reason),
    onSuccess: async () => {
      notify.success("Event taken down.");
      setEvent(undefined);
      setReason("");
      await qc.invalidateQueries({ queryKey: ["admin-events"] });
    },
    onError: (e) => notify.error(errorMessage(e)),
  });
  const signout = async () => {
    try {
      await authApi.logout();
      notify.success("Admin session ended.");
      navigate("/admin/login");
    } catch (e) {
      notify.error(errorMessage(e));
    }
  };
  const navs = [
    { to: "/admin", label: "Overview" },
    { to: "/admin/organizations", label: "Organizations" },
    { to: "/admin/events", label: "Events" },
  ];
  const loading =
    mode === "stats"
      ? stats.isPending
      : mode === "organizations"
        ? orgs.isPending
        : events.isPending;
  return (
    <div className="admin-shell">
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
        }}
      >
        <Link className="brand-lockup" to="/admin">
          <span className="brand-mark">g</span> gather <Badge tone="blue">ADMIN</Badge>
        </Link>
        <Button variant="secondary" onClick={() => setLogoutOpen(true)}>
          <LogOut size={14} /> Sign out
        </Button>
      </div>
      <nav className="admin-nav">
        {navs.map((n) => (
          <Link
            key={n.to}
            to={n.to}
            style={{
              color: location.pathname === n.to ? "#316c51" : undefined,
              fontWeight: location.pathname === n.to ? 700 : 500,
            }}
          >
            {n.label}
          </Link>
        ))}
      </nav>
      {loading ? (
        <Spinner />
      ) : mode === "stats" && stats.data ? (
        <>
          <div className="page-heading">
            <div>
              <div className="eyebrow">Platform overview</div>
              <h1 className="page-title">Operations</h1>
              <p className="page-subtitle">A snapshot across the Gather network.</p>
            </div>
          </div>
          <div className="stat-grid">
            <Card className="stat-card">
              <div className="stat-head">
                <span>Organizations</span>
                <span className="stat-icon">
                  <Building2 size={16} />
                </span>
              </div>
              <div className="stat-number">{stats.data.organizations}</div>
            </Card>
            <Card className="stat-card">
              <div className="stat-head">
                <span>Events</span>
                <span className="stat-icon">
                  <CalendarDays size={16} />
                </span>
              </div>
              <div className="stat-number">{stats.data.events}</div>
            </Card>
            <Card className="stat-card">
              <div className="stat-head">
                <span>Registrations</span>
                <span className="stat-icon">
                  <UsersRound size={16} />
                </span>
              </div>
              <div className="stat-number">{stats.data.registrations}</div>
            </Card>
          </div>
        </>
      ) : mode === "organizations" ? (
        <>
          <div className="page-heading">
            <div>
              <div className="eyebrow">Platform operations</div>
              <h1 className="page-title">Organizations</h1>
              <p className="page-subtitle">Review workspace access and account status.</p>
            </div>
          </div>
          <TableCard>
            <table className="event-table">
              <thead>
                <tr>
                  <th>Organization</th>
                  <th>Contact</th>
                  <th>Joined</th>
                  <th>Status</th>
                  <th></th>
                </tr>
              </thead>
              <tbody>
                {(orgs.data || []).map((org) => (
                  <tr key={idOf(org)}>
                    <td className="event-title-cell">{org.name}</td>
                    <td>{org.email}</td>
                    <td>{formatDate(org.createdAt)}</td>
                    <td>
                      <Badge tone={org.isActive ? "green" : "red"}>
                        {org.isActive ? "Active" : "Inactive"}
                      </Badge>
                    </td>
                    <td>
                      <Button variant="secondary" onClick={() => setOrganization(org)}>
                        {org.isActive ? "Deactivate" : "Activate"}
                      </Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </TableCard>
        </>
      ) : mode === "events" ? (
        <>
          <div className="page-heading">
            <div>
              <div className="eyebrow">Platform operations</div>
              <h1 className="page-title">All events</h1>
              <p className="page-subtitle">
                Review the events created across organizations.
              </p>
            </div>
          </div>
          <TableCard>
            <table className="event-table">
              <thead>
                <tr>
                  <th>Event</th>
                  <th>Organization</th>
                  <th>Date</th>
                  <th>Status</th>
                  <th></th>
                </tr>
              </thead>
              <tbody>
                {(events.data || []).map((item) => (
                  <tr key={idOf(item)}>
                    <td className="event-title-cell">
                      {item.title}
                      <div className="event-meta">{item.slug}</div>
                    </td>
                    <td>
                      {typeof item.orgId === "object" ? item.orgId.name : "Organization"}
                    </td>
                    <td>{formatDate(item.date)}</td>
                    <td>
                      <Badge>{item.status}</Badge>
                    </td>
                    <td>
                      <Button variant="danger" onClick={() => setEvent(item)}>
                        Take down
                      </Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </TableCard>
        </>
      ) : null}
      <Modal
        open={!!organization}
        close={() => setOrganization(undefined)}
        title={`${organization?.isActive ? "Deactivate" : "Activate"} organization?`}
      >
        <p className="modal-copy">
          This changes platform access for {organization?.name}.
        </p>
        <div className="modal-actions">
          <Button variant="secondary" onClick={() => setOrganization(undefined)}>
            Cancel
          </Button>
          <Button
            variant={organization?.isActive ? "danger" : "primary"}
            loading={status.isPending}
            onClick={() => status.mutate()}
          >
            {organization?.isActive ? "Deactivate" : "Activate"}
          </Button>
        </div>
      </Modal>
      <Modal
        open={!!event}
        close={() => {
          setEvent(undefined);
          setReason("");
        }}
        title="Take down event?"
      >
        <p className="modal-copy">
          The event “{event?.title}” will be marked cancelled. A reason is required.
        </p>
        <div style={{ marginTop: 14 }}>
          <Field label="Reason" htmlFor="takedown-reason">
            <Input
              id="takedown-reason"
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder="Policy or support reason"
            />
          </Field>
        </div>
        <div className="modal-actions">
          <Button variant="secondary" onClick={() => setEvent(undefined)}>
            Cancel
          </Button>
          <Button
            variant="danger"
            loading={takeDown.isPending}
            disabled={!reason.trim()}
            onClick={() => takeDown.mutate()}
          >
            Take down
          </Button>
        </div>
      </Modal>
      <Modal
        open={logoutOpen}
        close={() => setLogoutOpen(false)}
        title="End admin session?"
      >
        <p className="modal-copy">
          The admin and organization session use the same browser cookie. Signing out will
          clear the active session.
        </p>
        <div className="modal-actions">
          <Button variant="secondary" onClick={() => setLogoutOpen(false)}>
            Stay signed in
          </Button>
          <Button variant="danger" onClick={() => void signout()}>
            Sign out
          </Button>
        </div>
      </Modal>
    </div>
  );
}
function TableCard({ children }: { children: React.ReactNode }) {
  return <Card className="admin-table-wrap">{children}</Card>;
}
