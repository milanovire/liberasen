import { useCallback, useEffect, useMemo, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { userApiClient } from "../../../../entities/user/api/userApi";
import { bookingApiClient } from "../../../../entities/booking/api/bookingApi";
import type {
  AgentClientProfile,
  ClientSearchResult,
} from "../../../../entities/user/model/types";
import type { Booking } from "../../../../entities/booking/model/types";
import { formatDate } from "../../../../shared/lib/format";
import { errorMessage } from "../../../../shared/lib/error";
import { Button } from "../../../../shared/ui/Button";
import { Input, Select } from "../../../../shared/ui/Input";
import { Modal } from "../../../../shared/ui/Modal";
import { Spinner } from "../../../../shared/ui/Spinner";
import { Badge } from "../../../../shared/ui/Badge";
import { Avatar } from "../../../../shared/ui/Avatar";
import {
  AdminError,
  AdminPageHeader,
  AdminTable,
  AdminToolbar,
  ActiveBadge,
  BookingStatusBadge,
  type Column,
} from "../../../admin/ui/components/AdminUI";
import { RegisterClientModal } from "../components/RegisterClientModal";

type SortKey = "name" | "registered" | "activity";
type StatusFilter = "ALL" | "ACTIVE" | "DISABLED" | "UPCOMING" | "NO_TRIPS";

const isUpcoming = (b: Booking) => {
  if (b.status === "CANCELLED" || b.status === "COMPLETED") return false;
  const d = b.checkInDate ?? b.departureDate;
  if (!d) return false;
  return new Date(d).getTime() >= Date.now() - 86_400_000;
};

const lastActivityOf = (list: Booking[]) => {
  const sorted = list
    .map((b) => b.bookingDate ?? b.createdAt)
    .filter((d): d is string => Boolean(d))
    .sort();
  return sorted.length ? sorted[sorted.length - 1] : null;
};

export const AgentClientsPage = () => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();

  const [clients, setClients] = useState<AgentClientProfile[] | null>(null);
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState(searchParams.get("q") ?? "");
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("ALL");
  const [sortBy, setSortBy] = useState<SortKey>("name");
  const [registerOpen, setRegisterOpen] = useState(false);
  const [findOpen, setFindOpen] = useState(false);

  const load = useCallback(async () => {
    try {
      const [c, b] = await Promise.all([
        userApiClient.getMyAgentClients(),
        bookingApiClient.getTravelAgentBookings().catch(() => [] as Booking[]),
      ]);
      setClients(c);
      setBookings(b);
      setError(null);
    } catch (err) {
      setError(errorMessage(err));
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const bookingsByClient = useMemo(() => {
    const map = new Map<number, Booking[]>();
    for (const b of bookings) {
      const list = map.get(b.userId) ?? [];
      list.push(b);
      map.set(b.userId, list);
    }
    return map;
  }, [bookings]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = (clients ?? []).filter((c) => {
      if (q && !`${c.firstName} ${c.lastName}`.toLowerCase().includes(q) && !c.email.toLowerCase().includes(q) && !(c.phone ?? "").includes(q)) {
        return false;
      }
      const clientBookings = bookingsByClient.get(c.id) ?? [];
      const hasUpcoming = clientBookings.some(isUpcoming);
      switch (statusFilter) {
        case "ACTIVE":
          return c.enabled;
        case "DISABLED":
          return !c.enabled;
        case "UPCOMING":
          return hasUpcoming;
        case "NO_TRIPS":
          return clientBookings.length === 0;
        default:
          return true;
      }
    });

    const name = (c: AgentClientProfile) => `${c.firstName} ${c.lastName}`.toLowerCase();
    return [...list].sort((a, b) => {
      if (sortBy === "registered") {
        return (b.createdAt ?? "").localeCompare(a.createdAt ?? "");
      }
      if (sortBy === "activity") {
        const la = lastActivityOf(bookingsByClient.get(a.id) ?? []) ?? "";
        const lb = lastActivityOf(bookingsByClient.get(b.id) ?? []) ?? "";
        return lb.localeCompare(la);
      }
      return name(a).localeCompare(name(b));
    });
  }, [clients, bookingsByClient, search, statusFilter, sortBy]);

  const columns: Column<AgentClientProfile>[] = [
    {
      key: "client",
      header: "Client",
      render: (c) => (
        <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
          <Avatar userId={c.id} size={34} />
          <div>
            <strong>
              {c.firstName} {c.lastName}
            </strong>
            <div className="admin-muted">#{c.id}</div>
          </div>
        </div>
      ),
    },
    { key: "email", header: "Email", render: (c) => c.email },
    { key: "phone", header: "Phone", render: (c) => c.phone ?? "—" },
    { key: "country", header: "Country", render: (c) => c.country ?? "—" },
    {
      key: "status",
      header: "Status",
      render: (c) => (
        <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
          <ActiveBadge active={c.enabled} />
          {c.linkStatus === "PENDING" && <Badge tone="amber">Pending</Badge>}
        </div>
      ),
    },
    {
      key: "upcoming",
      header: "Upcoming trips",
      render: (c) => {
        const n = (bookingsByClient.get(c.id) ?? []).filter(isUpcoming).length;
        return n > 0 ? <strong>{n}</strong> : <span className="admin-muted">—</span>;
      },
    },
    {
      key: "activity",
      header: "Booking activity",
      render: (c) => {
        const list = bookingsByClient.get(c.id) ?? [];
        if (list.length === 0) return <span className="admin-muted">No bookings</span>;
        const next = list.filter(isUpcoming).sort((a, b) =>
          (a.checkInDate ?? a.departureDate ?? "").localeCompare(b.checkInDate ?? b.departureDate ?? ""),
        )[0];
        return next ? (
          <span>
            Next: <BookingStatusBadge status={next.status} /> {formatDate(next.checkInDate ?? next.departureDate)}
          </span>
        ) : (
          <span className="admin-muted">{list.length} booking{list.length === 1 ? "" : "s"}</span>
        );
      },
    },
    {
      key: "lastActivity",
      header: "Last activity",
      render: (c) => formatDate(lastActivityOf(bookingsByClient.get(c.id) ?? [])),
    },
    {
      key: "joined",
      header: "Registered",
      render: (c) => formatDate(c.createdAt),
    },
    {
      key: "actions",
      header: "",
      className: "admin-table__actions",
      render: (c) => (
        <Button
          size="sm"
          variant="secondary"
          onClick={(e) => {
            e.stopPropagation();
            navigate(`/agent/clients/${c.id}`);
          }}
        >
          Details
        </Button>
      ),
    },
  ];

  return (
    <>
      <AdminPageHeader
        title="My Clients"
        description="Customers associated with your agency."
        actions={
          <div style={{ display: "flex", gap: 10 }}>
            <Button size="sm" variant="secondary" onClick={() => setFindOpen(true)}>
              Find existing client
            </Button>
            <Button size="sm" onClick={() => setRegisterOpen(true)}>
              + Add new client
            </Button>
          </div>
        }
      />

      {error && <AdminError message={error} onRetry={() => void load()} />}
      {!error && clients === null && <Spinner label="Loading clients…" />}

      {clients !== null && (
        <>
          <AdminToolbar search={search} onSearch={setSearch} searchPlaceholder="Search by name, email or phone…">
            <Select
              label="Status"
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value as StatusFilter)}
              options={[
                { value: "ALL", label: "All clients" },
                { value: "ACTIVE", label: "Active accounts" },
                { value: "DISABLED", label: "Disabled accounts" },
                { value: "UPCOMING", label: "Has upcoming trips" },
                { value: "NO_TRIPS", label: "No bookings yet" },
              ]}
            />
            <Select
              label="Sort by"
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as SortKey)}
              options={[
                { value: "name", label: "Name (A–Z)" },
                { value: "registered", label: "Recently registered" },
                { value: "activity", label: "Recent activity" },
              ]}
            />
          </AdminToolbar>
          <AdminTable
            columns={columns}
            rows={filtered}
            rowKey={(c) => c.id}
            emptyTitle="No clients found"
            emptyDescription="Try adjusting your search or filters, or add a new client."
          />
          <p className="admin-muted" style={{ marginTop: 12 }}>
            {filtered.length} client{filtered.length === 1 ? "" : "s"}
          </p>
        </>
      )}

      <RegisterClientModal
        open={registerOpen}
        onClose={() => setRegisterOpen(false)}
        onCreated={() => void load()}
      />

      <FindClientModal
        open={findOpen}
        onClose={() => setFindOpen(false)}
        onLinked={() => void load()}
      />
    </>
  );
};

interface FindClientModalProps {
  open: boolean;
  onClose: () => void;
  onLinked?: () => void;
}

const FindClientModal = ({ open, onClose, onLinked }: FindClientModalProps) => {
  const [email, setEmail] = useState("");
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [phone, setPhone] = useState("");
  const [results, setResults] = useState<ClientSearchResult[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<number | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  useEffect(() => {
    if (open) {
      setEmail("");
      setFirstName("");
      setLastName("");
      setPhone("");
      setResults(null);
      setError(null);
      setNotice(null);
    }
  }, [open]);

  const canSearch = [email, firstName, lastName, phone].some((v) => v.trim().length > 0);

  const search = async () => {
    setError(null);
    setNotice(null);
    try {
      setResults(
        await userApiClient.searchClients({
          email: email.trim() || undefined,
          firstName: firstName.trim() || undefined,
          lastName: lastName.trim() || undefined,
          phone: phone.trim() || undefined,
        }),
      );
    } catch (err) {
      setError(errorMessage(err));
    }
  };

  const requestLink = async (clientId: number) => {
    setBusyId(clientId);
    setError(null);
    setNotice(null);
    try {
      await userApiClient.requestClientLink(clientId);
      setNotice("Association request sent. The client will confirm it from their account.");
      setResults((prev) =>
        prev?.map((r) => (r.id === clientId ? { ...r, linked: false, linkStatus: "PENDING" } : r)) ?? prev,
      );
      onLinked?.();
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusyId(null);
    }
  };

  return (
    <Modal open={open} onClose={onClose} title="Find existing client" wide>
      <div className="admin-form-grid">
        <Input label="Email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} />
        <Input label="Phone" type="tel" value={phone} onChange={(e) => setPhone(e.target.value)} />
        <Input label="First name" value={firstName} onChange={(e) => setFirstName(e.target.value)} />
        <Input label="Last name" value={lastName} onChange={(e) => setLastName(e.target.value)} />
      </div>
      <div style={{ display: "flex", gap: 10, justifyContent: "flex-end", marginTop: 14 }}>
        <Button variant="ghost" onClick={onClose}>
          Close
        </Button>
        <Button onClick={() => void search()} disabled={!canSearch}>
          Search
        </Button>
      </div>

      {error && <div className="admin-error-text" style={{ marginTop: 14 }}>{error}</div>}
      {notice && <p className="admin-muted" style={{ marginTop: 14 }}>{notice}</p>}

      {results !== null && (
        <div style={{ marginTop: 18 }}>
          {results.length === 0 ? (
            <p className="admin-muted">No matching accounts found.</p>
          ) : (
            results.map((r) => (
              <div
                key={r.id}
                style={{
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "space-between",
                  gap: 12,
                  padding: "10px 0",
                  borderTop: "1px solid var(--color-border)",
                }}
              >
                <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                  <Avatar userId={r.id} size={34} />
                  <div>
                    <strong>
                      {r.firstName} {r.lastName}
                    </strong>
                    <div className="admin-muted">
                      {r.email}
                      {r.phone ? ` · ${r.phone}` : ""}
                    </div>
                  </div>
                </div>
                <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                  {r.linked ? (
                    <Badge tone="green">Your client</Badge>
                  ) : r.linkStatus === "PENDING" ? (
                    <Badge tone="amber">Request pending</Badge>
                  ) : (
                    <Button
                      size="sm"
                      variant="secondary"
                      loading={busyId === r.id}
                      onClick={() => void requestLink(r.id)}
                    >
                      Request association
                    </Button>
                  )}
                </div>
              </div>
            ))
          )}
        </div>
      )}
    </Modal>
  );
};
