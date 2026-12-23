import { useCallback, useEffect, useMemo, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { useAuth } from "../../../../features/auth/model/AuthContext";
import { userApiClient } from "../../../../entities/user/api/userApi";
import type { AdminUser } from "../../../../entities/user/model/types";
import { formatDate } from "../../../../shared/lib/format";
import { errorMessage } from "../../../../shared/lib/error";
import { Button } from "../../../../shared/ui/Button";
import { Spinner } from "../../../../shared/ui/Spinner";
import { ActiveBadge } from "../../../admin/ui/components/AdminUI";
import {
  AdminError,
  AdminPageHeader,
  AdminTable,
  AdminToolbar,
  type Column,
} from "../../../admin/ui/components/AdminUI";
import { RegisterClientModal } from "../components/RegisterClientModal";

export const AgentClientsPage = () => {
  const { user } = useAuth();
  const agentKey = user?.travelAgentId ?? user?.id ?? null;

  const [clients, setClients] = useState<AdminUser[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [searchParams] = useSearchParams();
  const [search, setSearch] = useState(searchParams.get("q") ?? "");
  const [modalOpen, setModalOpen] = useState(false);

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
          <Button size="sm" onClick={() => setModalOpen(true)}>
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

      <RegisterClientModal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        onCreated={() => void load()}
      />
    </>
  );
};
