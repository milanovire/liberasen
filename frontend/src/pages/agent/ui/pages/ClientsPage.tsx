import { useCallback, useEffect, useMemo, useState, type FormEvent } from "react";
import { useAuth } from "../../../../features/auth/model/AuthContext";
import { userApiClient } from "../../../../entities/user/api/userApi";
import type { AdminUser, RegisterClientPayload } from "../../../../entities/user/model/types";
import { formatDate } from "../../../../shared/lib/format";
import { errorMessage } from "../../../../shared/lib/error";
import { isValidPhone, PHONE_HINT } from "../../../../shared/lib/phone";
import { ActiveBadge } from "../../../admin/ui/components/AdminUI";
import { Button } from "../../../../shared/ui/Button";
import { Input } from "../../../../shared/ui/Input";
import { Modal } from "../../../../shared/ui/Modal";
import { Spinner } from "../../../../shared/ui/Spinner";
import {
  AdminError,
  AdminPageHeader,
  AdminTable,
  AdminToolbar,
  type Column,
} from "../../../admin/ui/components/AdminUI";

const emptyForm: RegisterClientPayload = {
  firstName: "",
  lastName: "",
  email: "",
  phone: "",
  password: "",
};

export const AgentClientsPage = () => {
  const { user } = useAuth();
  const agentKey = user?.travelAgentId ?? user?.id ?? null;

  const [clients, setClients] = useState<AdminUser[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState<RegisterClientPayload>(emptyForm);
  const [formError, setFormError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    if (agentKey == null) return;
    try {
      setClients(await userApiClient.getClientsByTravelAgent(agentKey));
      setError(null);
    } catch (err) {
      setError(errorMessage(err));
    }
  }, [agentKey]);

  useEffect(() => {
    void load();
  }, [load]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return (clients ?? []).filter(
      (c) =>
        !q ||
        c.email.toLowerCase().includes(q) ||
        `${c.firstName} ${c.lastName}`.toLowerCase().includes(q),
    );
  }, [clients, search]);

  const openModal = () => {
    setForm(emptyForm);
    setFormError(null);
    setModalOpen(true);
  };

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const phone = form.phone.trim();
    if (phone && !isValidPhone(phone)) {
      setFormError(`Invalid phone number. ${PHONE_HINT}`);
      return;
    }
    setSaving(true);
    setFormError(null);
    try {
      await userApiClient.registerClientByAgent({
        ...form,
        firstName: form.firstName.trim(),
        lastName: form.lastName.trim(),
        email: form.email.trim(),
        phone,
      });
      setModalOpen(false);
      await load();
    } catch (err) {
      setFormError(errorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  const columns: Column<AdminUser>[] = [
    {
      key: "client",
      header: "Client",
      render: (c) => (
        <div>
          <strong>
            {c.firstName} {c.lastName}
          </strong>
          <div className="admin-muted">#{c.id}</div>
        </div>
      ),
    },
    { key: "email", header: "Email", render: (c) => c.email },
    { key: "phone", header: "Phone", render: (c) => c.phone ?? "—" },
    {
      key: "status",
      header: "Status",
      render: (c) => <ActiveBadge active={c.enabled} />,
    },
    { key: "joined", header: "Client since", render: (c) => formatDate(c.createdAt) },
  ];

  return (
    <>
      <AdminPageHeader
        title="My Clients"
        description="Clients registered under your agency."
        actions={
          <Button size="sm" onClick={openModal}>
            + Register client
          </Button>
        }
      />

      {error && <AdminError message={error} onRetry={() => void load()} />}
      {!error && clients === null && <Spinner label="Loading clients…" />}

      {clients !== null && (
        <>
          <AdminToolbar search={search} onSearch={setSearch} searchPlaceholder="Search clients…" />
          <AdminTable
            columns={columns}
            rows={filtered}
            rowKey={(c) => c.id}
            emptyTitle="No clients yet"
            emptyDescription="Register your first client to start managing their bookings."
          />
          <p className="admin-muted" style={{ marginTop: 12 }}>
            {filtered.length} client{filtered.length === 1 ? "" : "s"}
          </p>
        </>
      )}

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title="Register client">
        <form onSubmit={(e) => void onSubmit(e)}>
          {formError && <div className="admin-error-text" style={{ marginBottom: 12 }}>{formError}</div>}
          <div className="admin-form-grid">
            <Input
              label="First name"
              value={form.firstName}
              onChange={(e) => setForm((p) => ({ ...p, firstName: e.target.value }))}
              required
            />
            <Input
              label="Last name"
              value={form.lastName}
              onChange={(e) => setForm((p) => ({ ...p, lastName: e.target.value }))}
              required
            />
          </div>
          <Input
            label="Email"
            type="email"
            value={form.email}
            onChange={(e) => setForm((p) => ({ ...p, email: e.target.value }))}
            required
          />
          <Input
            label="Phone"
            type="tel"
            placeholder="+15551234567"
            hint={PHONE_HINT}
            value={form.phone}
            onChange={(e) => setForm((p) => ({ ...p, phone: e.target.value }))}
            required
          />
          <Input
            label="Temporary password"
            type="password"
            value={form.password}
            onChange={(e) => setForm((p) => ({ ...p, password: e.target.value }))}
            required
            hint="The client can sign in with this password."
          />
          <div style={{ display: "flex", gap: 10, justifyContent: "flex-end", marginTop: 18 }}>
            <Button type="button" variant="ghost" onClick={() => setModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" loading={saving}>
              Register
            </Button>
          </div>
        </form>
      </Modal>
    </>
  );
};
