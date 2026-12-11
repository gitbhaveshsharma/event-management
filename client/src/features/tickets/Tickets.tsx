import { useState, type FormEvent } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Plus, Ticket as TicketIcon, Trash2, UsersRound } from "lucide-react";
import { ticketsApi } from "../../api/tickets";
import type { Event, Ticket } from "../../api/types";
import {
  Badge,
  Button,
  Card,
  EmptyState,
  Field,
  Input,
  Modal,
  Textarea,
  Spinner,
} from "../../components/ui";
import { notify } from "../../lib/notify";
import { errorMessage, idOf } from "../../lib/utils";

export default function Tickets({ id, event }: { id: string; event: Event }) {
  const query = useQuery({
    queryKey: ["tickets", id],
    queryFn: () => ticketsApi.list(id),
  });
  const stats = useQuery({
    queryKey: ["stats", id],
    queryFn: () => ticketsApi.stats(id),
  });
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<Ticket>();
  const [deleting, setDeleting] = useState<Ticket>();
  const [form, setForm] = useState({ name: "", description: "", quantity: "" });
  const [capacityForm, setCapacityForm] = useState({
    maximum: event.maxRegistrations?.toString() || "",
    opens: event.registrationStart?.slice(0, 16) || "",
    closes: event.registrationEnd?.slice(0, 16) || "",
  });
  const qc = useQueryClient();
  const saveCapacity = useMutation({
    mutationFn: () =>
      ticketsApi.updateCapacity(id, {
        maxRegistrations: capacityForm.maximum ? Number(capacityForm.maximum) : null,
        registrationStart: capacityForm.opens
          ? new Date(capacityForm.opens).toISOString()
          : null,
        registrationEnd: capacityForm.closes
          ? new Date(capacityForm.closes).toISOString()
          : null,
      }),
    onSuccess: async () => {
      notify.success("Registration settings saved.");
      await qc.invalidateQueries({ queryKey: ["event", id] });
    },
    onError: (error) => notify.error(errorMessage(error)),
  });
  const save = useMutation({
    mutationFn: () =>
      editing
        ? ticketsApi.update(id, idOf(editing), {
            ...form,
            quantity: Number(form.quantity),
          })
        : ticketsApi.create(id, { ...form, quantity: Number(form.quantity) }),
    onSuccess: async () => {
      notify.success(editing ? "Ticket category updated." : "Ticket category created.");
      setOpen(false);
      await qc.invalidateQueries({ queryKey: ["tickets", id] });
      await qc.invalidateQueries({ queryKey: ["event", id] });
    },
    onError: (e) => notify.error(errorMessage(e)),
  });
  const remove = useMutation({
    mutationFn: () => ticketsApi.remove(id, idOf(deleting!)),
    onSuccess: async () => {
      notify.success("Ticket category deleted.");
      setDeleting(undefined);
      await qc.invalidateQueries({ queryKey: ["tickets", id] });
    },
    onError: (e) => {
      notify.error(errorMessage(e));
      setDeleting(undefined);
    },
  });
  const capacity = query.data?.reduce((sum, t) => sum + t.quantity, 0) || 0;
  const sold = query.data?.reduce((sum, t) => sum + t.soldCount, 0) || 0;
  const max = event.maxRegistrations;
  const openCreate = () => {
    setEditing(undefined);
    setForm({ name: "", description: "", quantity: "" });
    setOpen(true);
  };
  const openEdit = (t: Ticket) => {
    setEditing(t);
    setForm({
      name: t.name,
      description: t.description || "",
      quantity: String(t.quantity),
    });
    setOpen(true);
  };
  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (!form.name.trim() || Number(form.quantity) < 0) {
      notify.error("Enter a ticket name and a non-negative quantity.");
      return;
    }
    save.mutate();
  };
  if (query.isPending) return <Spinner />;
  if (query.isError)
    return (
      <Card>
        <EmptyState
          title="Ticket categories unavailable"
          description="Try loading them again from this event."
          action={
            <Button variant="secondary" onClick={() => void query.refetch()}>
              Try again
            </Button>
          }
        />
      </Card>
    );
  return (
    <>
      <div className="section-grid" style={{ marginBottom: 15 }}>
        <Card className="stat-card">
          <div className="stat-head">
            <span>Total ticket capacity</span>
            <span className="stat-icon">
              <TicketIcon size={16} />
            </span>
          </div>
          <div className="stat-number">
            {capacity}
            {max != null ? ` / ${max}` : ""}
          </div>
          <div className="stat-note">
            {max == null
              ? "No event-wide limit"
              : "Total ticket inventory against event limit"}
          </div>
        </Card>
        <Card className="stat-card">
          <div className="stat-head">
            <span>Reserved</span>
            <span className="stat-icon">
              <UsersRound size={16} />
            </span>
          </div>
          <div className="stat-number">{sold}</div>
          <div className="stat-note">
            {stats.data?.seatsRemaining ?? Math.max(0, capacity - sold)} available places
            remain
          </div>
        </Card>
      </div>
      <Card className="form-card" style={{ marginBottom: 20 }}>
        <div className="section-head">
          <div>
            <h2>Registration capacity and timing</h2>
            <p>Keep the event cap, ticket inventory and registration window aligned.</p>
          </div>
          <Button
            variant="secondary"
            loading={saveCapacity.isPending}
            onClick={() => saveCapacity.mutate()}
          >
            Save settings
          </Button>
        </div>
        <div className="form-grid">
          <Field
            label="Maximum registrations"
            htmlFor="event-capacity"
            hint={`${capacity} ticket places are configured; the cap cannot be lower than sold places or ticket inventory.`}
          >
            <Input
              id="event-capacity"
              type="number"
              min={Math.max(sold, capacity)}
              value={capacityForm.maximum}
              onChange={(e) =>
                setCapacityForm((v) => ({ ...v, maximum: e.target.value }))
              }
              placeholder="No event-wide limit"
            />
          </Field>
          <Field label="Registration opens" htmlFor="ticket-opens">
            <Input
              id="ticket-opens"
              type="datetime-local"
              value={capacityForm.opens}
              onChange={(e) => setCapacityForm((v) => ({ ...v, opens: e.target.value }))}
            />
          </Field>
          <Field label="Registration closes" htmlFor="ticket-closes">
            <Input
              id="ticket-closes"
              type="datetime-local"
              value={capacityForm.closes}
              onChange={(e) => setCapacityForm((v) => ({ ...v, closes: e.target.value }))}
            />
          </Field>
        </div>
      </Card>
      <div className="section-head">
        <div>
          <h2 style={{ fontFamily: "Manrope", fontSize: 14, margin: 0 }}>
            Ticket categories
          </h2>
          <p className="page-subtitle" style={{ marginTop: 5 }}>
            Manage availability and ticket names.
          </p>
        </div>
        <Button onClick={openCreate}>
          <Plus size={14} /> Add category
        </Button>
      </div>
      {query.data.length ? (
        <div style={{ display: "grid", gap: 9 }}>
          {query.data.map((ticket) => {
            const ratio = ticket.quantity
              ? Math.min(100, (ticket.soldCount / ticket.quantity) * 100)
              : 0;
            return (
              <Card className="ticket-card" key={idOf(ticket)}>
                <div className="ticket-glyph">
                  <TicketIcon size={17} />
                </div>
                <div className="ticket-card-copy">
                  <strong>{ticket.name}</strong>
                  <span>
                    {ticket.description || "General admission"} · {ticket.soldCount} of{" "}
                    {ticket.quantity} reserved
                  </span>
                  <div className="progress">
                    <span style={{ width: `${ratio}%` }} />
                  </div>
                </div>
                <Badge tone={ticket.quantity === ticket.soldCount ? "amber" : "green"}>
                  {Math.max(0, ticket.quantity - ticket.soldCount)} left
                </Badge>
                <Button variant="quiet" onClick={() => openEdit(ticket)}>
                  Edit
                </Button>
                <button
                  className="icon-surface"
                  aria-label={`Delete ${ticket.name}`}
                  onClick={() => setDeleting(ticket)}
                >
                  <Trash2 size={14} />
                </button>
              </Card>
            );
          })}
        </div>
      ) : (
        <Card>
          <EmptyState
            title="Create your first ticket"
            description="Ticket categories give guests a clear way to reserve a place."
            action={
              <Button onClick={openCreate}>
                <Plus size={14} /> Add category
              </Button>
            }
          />
        </Card>
      )}
      <Modal
        open={open}
        close={() => setOpen(false)}
        title={editing ? "Edit ticket category" : "New ticket category"}
      >
        <form onSubmit={submit}>
          <Field label="Name" htmlFor="ticket-name">
            <Input
              id="ticket-name"
              required
              value={form.name}
              onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
              placeholder="General admission"
            />
          </Field>
          <div style={{ marginTop: 14 }}>
            <Field label="Description" htmlFor="ticket-description">
              <Textarea
                id="ticket-description"
                value={form.description}
                onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
                placeholder="What does this ticket include?"
              />
            </Field>
          </div>
          <div style={{ marginTop: 14 }}>
            <Field
              label="Quantity"
              htmlFor="ticket-quantity"
              hint={
                editing
                  ? `At least ${editing.soldCount} places have already been reserved.`
                  : max != null
                    ? `${Math.max(0, max - capacity)} additional places fit the event cap.`
                    : "Set available inventory."
              }
            >
              <Input
                id="ticket-quantity"
                type="number"
                min={editing?.soldCount || 0}
                required
                value={form.quantity}
                onChange={(e) => setForm((f) => ({ ...f, quantity: e.target.value }))}
              />
            </Field>
          </div>
          <div className="modal-actions">
            <Button type="button" variant="secondary" onClick={() => setOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" loading={save.isPending}>
              Save category
            </Button>
          </div>
        </form>
      </Modal>
      <Modal
        open={!!deleting}
        close={() => setDeleting(undefined)}
        title="Delete ticket category?"
      >
        <p className="modal-copy">
          Delete “{deleting?.name}”? Categories with registrations cannot be removed.
        </p>
        <div className="modal-actions">
          <Button variant="secondary" onClick={() => setDeleting(undefined)}>
            Keep category
          </Button>
          <Button
            variant="danger"
            loading={remove.isPending}
            onClick={() => remove.mutate()}
          >
            Delete category
          </Button>
        </div>
      </Modal>
    </>
  );
}
