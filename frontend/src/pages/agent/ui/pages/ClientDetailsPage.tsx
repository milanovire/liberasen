import { useCallback, useEffect, useMemo, useState, type FormEvent } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { userApiClient } from "../../../../entities/user/api/userApi";
import { bookingApiClient } from "../../../../entities/booking/api/bookingApi";
import type { AgentClientProfile } from "../../../../entities/user/model/types";
import type { Booking } from "../../../../entities/booking/model/types";
import { formatDate, formatPrice } from "../../../../shared/lib/format";
import { errorMessage } from "../../../../shared/lib/error";
import { isValidPhone, PHONE_HINT } from "../../../../shared/lib/phone";
import { Button } from "../../../../shared/ui/Button";
import { Input, Textarea } from "../../../../shared/ui/Input";
import { Modal } from "../../../../shared/ui/Modal";
import { Spinner } from "../../../../shared/ui/Spinner";
import { Avatar } from "../../../../shared/ui/Avatar";
import {
  AdminError,
  AdminTable,
  BookingStatusBadge,
  type Column,
} from "../../../admin/ui/components/AdminUI";
import { CreateBookingModal } from "../components/CreateBookingModal";

const isUpcoming = (b: Booking) => {
  if (b.status === "CANCELLED" || b.status === "COMPLETED") return false;
  const d = b.checkInDate ?? b.departureDate;
  if (!d) return false;
  return new Date(d).getTime() >= Date.now() - 86_400_000;
};

const bookingDates = (b: Booking) =>
  b.bookingType === "HOTEL"
    ? `${formatDate(b.checkInDate)} → ${formatDate(b.checkOutDate)}`
    : `${formatDate(b.departureDate)} → ${formatDate(b.arrivalDate)}`;

const bookingDestination = (b: Booking) =>
  b.bookingType === "HOTEL"
    ? (b.hotelName ?? `Hotel #${b.hotelId ?? "—"}`)
    : b.bookingType === "FLIGHT"
      ? [b.originCity, b.destinationCity].filter(Boolean).join(" → ") || "—"
      : (b.taxiDestinationAddress ?? "—");

export const AgentClientDetailsPage = () => {
  const { id } = useParams<{ id: string }>();
  const clientId = Number(id);
  const navigate = useNavigate();

  const [client, setClient] = useState<AgentClientProfile | null>(null);
  const [bookings, setBookings] = useState<Booking[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [editOpen, setEditOpen] = useState(false);
  const [bookingOpen, setBookingOpen] = useState(false);
  const [removing, setRemoving] = useState(false);
  const [removeError, setRemoveError] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      const [c, b] = await Promise.all([
        userApiClient.getAgentClientDetails(clientId),
        bookingApiClient.getTravelAgentBookings().catch(() => [] as Booking[]),
      ]);
      setClient(c);
      setBookings(b.filter((x) => x.userId === clientId));
      setError(null);
    } catch (err) {
      setError(errorMessage(err));
    }
  }, [clientId]);

  useEffect(() => {
    if (Number.isFinite(clientId)) void load();
    else setError("Invalid client id");
  }, [clientId, load]);

  const clientBookings = useMemo(() => bookings ?? [], [bookings]);
  const upcoming = useMemo(
    () =>
      clientBookings
        .filter(isUpcoming)
        .sort((a, b) =>
          (a.checkInDate ?? a.departureDate ?? "").localeCompare(b.checkInDate ?? b.departureDate ?? ""),
        ),
    [clientBookings],
  );
  const history = useMemo(
    () =>
      clientBookings
        .filter((b) => !isUpcoming(b))
        .sort((a, b) => (b.bookingDate ?? b.createdAt ?? "").localeCompare(a.bookingDate ?? a.createdAt ?? "")),
    [clientBookings],
  );

  const removeAssociation = async () => {
    if (!client) return;
    setRemoving(true);
    setRemoveError(null);
    try {
      await userApiClient.removeAgentClient(client.id);
      navigate("/agent/clients");
    } catch (err) {
      setRemoveError(errorMessage(err));
      setRemoving(false);
    }
  };

  const bookingColumns: Column<Booking>[] = [
    { key: "id", header: "Reference", render: (b) => <strong>#{b.id}</strong> },
    { key: "service", header: "Hotel / Service", render: bookingDestination },
    { key: "dates", header: "Dates", render: bookingDates },
    { key: "price", header: "Price", render: (b) => formatPrice(b.price, b.currency ?? "USD") },
    { key: "status", header: "Status", render: (b) => <BookingStatusBadge status={b.status} /> },
  ];

  if (error) {
    return <AdminError message={error} onRetry={() => void load()} />;
  }
  if (client === null || bookings === null) {
    return <Spinner label="Loading client…" />;
  }

  return (
    <>
      <div style={{ display: "flex", alignItems: "center", gap: 14, marginBottom: 18 }}>
        <Avatar userId={client.id} size={56} />
        <div style={{ flex: 1 }}>
          <h1 style={{ margin: 0, fontSize: 22 }}>
            {client.firstName} {client.lastName}
          </h1>
          <div className="admin-muted">
            Client since {formatDate(client.createdAt)}
            {client.linkStatus === "PENDING" && " · association pending"}
          </div>
        </div>
        <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
          <Button size="sm" onClick={() => setBookingOpen(true)}>
            Create booking
          </Button>
          <Link to="/agent/explore" className="btn btn--secondary btn--sm">
            Explore hotels
          </Link>
          <Link to="/agent/bookings" className="btn btn--secondary btn--sm">
            All bookings
          </Link>
          <Button size="sm" variant="secondary" onClick={() => setEditOpen(true)}>
            Edit details
          </Button>
          <Button
            size="sm"
            variant="danger"
            loading={removing}
            onClick={() => void removeAssociation()}
          >
            End association
          </Button>
        </div>
      </div>
      {removeError && <div className="admin-error-text" style={{ marginBottom: 12 }}>{removeError}</div>}

      <div className="admin-form-grid" style={{ marginBottom: 24 }}>
        <div className="admin-card" style={{ padding: 16 }}>
          <h3 style={{ marginTop: 0 }}>Personal information</h3>
          <div className="admin-detail__row"><span>Email</span><strong>{client.email}</strong></div>
          <div className="admin-detail__row"><span>Phone</span><strong>{client.phone ?? "—"}</strong></div>
          <div className="admin-detail__row"><span>Country</span><strong>{client.country ?? "—"}</strong></div>
          <div className="admin-detail__row">
            <span>Account status</span>
            <strong>{client.enabled ? "Active" : "Disabled"}</strong>
          </div>
          <div className="admin-detail__row">
            <span>Association</span>
            <strong>{client.linkStatus ?? "ACTIVE"}</strong>
          </div>
        </div>
        <div className="admin-card" style={{ padding: 16 }}>
          <h3 style={{ marginTop: 0 }}>Travel information</h3>
          <div className="admin-detail__row"><span>Preferred destinations</span><strong>{client.country ?? "—"}</strong></div>
          <div className="admin-detail__row" style={{ alignItems: "flex-start" }}>
            <span>Agent notes</span>
            <strong style={{ whiteSpace: "pre-wrap", textAlign: "right" }}>{client.notes || "—"}</strong>
          </div>
        </div>
      </div>

      <h3>Upcoming trips ({upcoming.length})</h3>
      {upcoming.length === 0 ? (
        <p className="admin-muted">No upcoming trips for this client.</p>
      ) : (
        <AdminTable columns={bookingColumns} rows={upcoming} rowKey={(b) => b.id} />
      )}

      <h3 style={{ marginTop: 24 }}>Booking history ({history.length})</h3>
      <AdminTable
        columns={bookingColumns}
        rows={history}
        rowKey={(b) => b.id}
        emptyTitle="No past bookings"
        emptyDescription="Completed, cancelled and past reservations will appear here."
      />

      <EditClientModal
        open={editOpen}
        client={client}
        onClose={() => setEditOpen(false)}
        onSaved={(updated) => {
          setClient(updated);
          setEditOpen(false);
        }}
      />

      <CreateBookingModal
        open={bookingOpen}
        onClose={() => setBookingOpen(false)}
        clients={[client]}
        initialClientId={client.id}
        onCreated={() => void load()}
      />
    </>
  );
};

interface EditClientModalProps {
  open: boolean;
  client: AgentClientProfile;
  onClose: () => void;
  onSaved: (client: AgentClientProfile) => void;
}

const EditClientModal = ({ open, client, onClose, onSaved }: EditClientModalProps) => {
  const [firstName, setFirstName] = useState(client.firstName);
  const [lastName, setLastName] = useState(client.lastName);
  const [phone, setPhone] = useState(client.phone ?? "");
  const [country, setCountry] = useState(client.country ?? "");
  const [notes, setNotes] = useState(client.notes ?? "");
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (open) {
      setFirstName(client.firstName);
      setLastName(client.lastName);
      setPhone(client.phone ?? "");
      setCountry(client.country ?? "");
      setNotes(client.notes ?? "");
      setError(null);
    }
  }, [open, client]);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    const trimmedPhone = phone.trim();
    if (trimmedPhone && !isValidPhone(trimmedPhone)) {
      setError(`Invalid phone number. ${PHONE_HINT}`);
      return;
    }
    setSaving(true);
    setError(null);
    try {
      const updated = await userApiClient.updateAgentClient(client.id, {
        firstName: firstName.trim(),
        lastName: lastName.trim(),
        phone: trimmedPhone,
        country: country.trim(),
        notes,
      });
      onSaved(updated);
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal open={open} onClose={onClose} title="Edit client details" wide>
      <form onSubmit={(e) => void submit(e)}>
        {error && <div className="admin-error-text" style={{ marginBottom: 12 }}>{error}</div>}
        <div className="admin-form-grid">
          <Input label="First name" value={firstName} onChange={(e) => setFirstName(e.target.value)} required />
          <Input label="Last name" value={lastName} onChange={(e) => setLastName(e.target.value)} required />
          <Input
            label="Phone"
            type="tel"
            placeholder="+15551234567"
            hint={PHONE_HINT}
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
          />
          <Input label="Country" value={country} onChange={(e) => setCountry(e.target.value)} />
        </div>
        <div style={{ marginTop: 14 }}>
          <Textarea
            label="Internal travel notes"
            placeholder="Preferences, special requirements, loyalty info…"
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
          />
        </div>
        <div style={{ display: "flex", gap: 10, justifyContent: "flex-end", marginTop: 18 }}>
          <Button type="button" variant="ghost" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" loading={saving}>
            Save changes
          </Button>
        </div>
      </form>
    </Modal>
  );
};
