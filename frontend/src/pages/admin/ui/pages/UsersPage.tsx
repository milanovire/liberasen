import { useCallback, useEffect, useMemo, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { userApiClient } from "../../../../entities/user/api/userApi";
import type { AdminUser, UserRole } from "../../../../entities/user/model/types";
import { formatDate } from "../../../../shared/lib/format";
import { errorMessage } from "../../../../shared/lib/error";
import { Button } from "../../../../shared/ui/Button";
import { Modal } from "../../../../shared/ui/Modal";
import { Select } from "../../../../shared/ui/Input";
import { Spinner } from "../../../../shared/ui/Spinner";
import {
  ActiveBadge,
  AdminError,
  AdminPageHeader,
  AdminTable,
  AdminToolbar,
  FilterSelect,
  RoleBadge,
  type Column,
} from "../components/AdminUI";

const ROLES: UserRole[] = ["USER", "MANAGER", "TRAVEL_AGENT", "ADMIN"];

export const AdminUsersPage = () => {
  const [users, setUsers] = useState<AdminUser[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [searchParams] = useSearchParams();
  const [search, setSearch] = useState(searchParams.get("q") ?? "");
  const [roleFilter, setRoleFilter] = useState("ALL");
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [roleTarget, setRoleTarget] = useState<{ user: AdminUser; role: UserRole } | null>(null);
  const [statusTarget, setStatusTarget] = useState<AdminUser | null>(null);
  const [busyId, setBusyId] = useState<number | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      setUsers(await userApiClient.getAllUsers());
      setError(null);
    } catch (err) {
      setError(errorMessage(err));
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return (users ?? []).filter((u) => {
      if (roleFilter !== "ALL" && u.role !== roleFilter) return false;
      if (statusFilter === "ACTIVE" && !u.enabled) return false;
      if (statusFilter === "DISABLED" && u.enabled) return false;
      if (!q) return true;
      return (
        u.email.toLowerCase().includes(q) ||
        `${u.firstName} ${u.lastName}`.toLowerCase().includes(q) ||
        (u.phone ?? "").toLowerCase().includes(q)
      );
    });
  }, [users, search, roleFilter, statusFilter]);

  const applyRole = async () => {
    if (!roleTarget) return;
    setBusyId(roleTarget.user.id);
    setActionError(null);
    try {
      await userApiClient.updateUserRole(roleTarget.user.id, roleTarget.role);
      setRoleTarget(null);
      await load();
    } catch (err) {
      setActionError(errorMessage(err));
    } finally {
      setBusyId(null);
    }
  };

  const applyStatus = async () => {
    if (!statusTarget) return;
    setBusyId(statusTarget.id);
    setActionError(null);
    try {
      await userApiClient.updateUserStatus(statusTarget.id, !statusTarget.enabled);
      setStatusTarget(null);
      await load();
    } catch (err) {
      setActionError(errorMessage(err));
    } finally {
      setBusyId(null);
    }
  };

  const columns: Column<AdminUser>[] = [
    {
      key: "user",
      header: "User",
      render: (u) => (
        <div>
          <strong>
            {u.firstName} {u.lastName}
          </strong>
          <div className="admin-muted">#{u.id}</div>
        </div>
      ),
    },
    { key: "email", header: "Email", render: (u) => u.email },
    { key: "phone", header: "Phone", render: (u) => u.phone ?? "—" },
    { key: "role", header: "Role", render: (u) => <RoleBadge role={u.role} /> },
    {
      key: "agent",
      header: "Travel Agent ID",
      render: (u) => (u.travelAgentId != null ? `#${u.travelAgentId}` : "—"),
    },
    {
      key: "status",
      header: "Status",
      render: (u) => <ActiveBadge active={u.enabled} />,
    },
    { key: "created", header: "Registered", render: (u) => formatDate(u.createdAt) },
    {
      key: "actions",
      header: "",
      className: "admin-table__actions",
      render: (u) => (
        <div className="admin-table__actions">
          <Select
            aria-label={`Change role for ${u.email}`}
            value={u.role}
            options={ROLES.map((r) => ({ value: r, label: r }))}
            onChange={(e) => {
              const role = e.target.value as UserRole;
              if (role !== u.role) setRoleTarget({ user: u, role });
            }}
          />
          <Button
            variant={u.enabled ? "danger" : "secondary"}
            size="sm"
            loading={busyId === u.id}
            onClick={(e) => {
              e.stopPropagation();
              setStatusTarget(u);
            }}
          >
            {u.enabled ? "Disable" : "Enable"}
          </Button>
        </div>
      ),
    },
  ];

  return (
    <>
      <AdminPageHeader
        title="User Management"
        description="View all system users, change roles and activate or deactivate accounts."
      />

      {error && <AdminError message={error} onRetry={() => void load()} />}
      {!error && users === null && <Spinner label="Loading users…" />}

      {users !== null && (
        <>
          <AdminToolbar
            search={search}
            onSearch={setSearch}
            searchPlaceholder="Search by name, email or phone…"
          >
            <FilterSelect
              label="Role"
              value={roleFilter}
              onChange={setRoleFilter}
              options={[
                { value: "ALL", label: "All roles" },
                ...ROLES.map((r) => ({ value: r, label: r })),
              ]}
            />
            <FilterSelect
              label="Status"
              value={statusFilter}
              onChange={setStatusFilter}
              options={[
                { value: "ALL", label: "All statuses" },
                { value: "ACTIVE", label: "Active" },
                { value: "DISABLED", label: "Disabled" },
              ]}
            />
          </AdminToolbar>

          <AdminTable
            columns={columns}
            rows={filtered}
            rowKey={(u) => u.id}
            emptyTitle="No users found"
            emptyDescription="Try adjusting your search or filters."
          />
          <p className="admin-muted" style={{ marginTop: 12 }}>
            {filtered.length} of {users.length} users
          </p>
        </>
      )}

      <Modal
        open={roleTarget !== null}
        onClose={() => setRoleTarget(null)}
        title="Change user role"
      >
        {roleTarget && (
          <div>
            <p>
              Change role of <strong>{roleTarget.user.firstName} {roleTarget.user.lastName}</strong> ({roleTarget.user.email}) from{" "}
              <strong>{roleTarget.user.role}</strong> to <strong>{roleTarget.role}</strong>?
            </p>
            {actionError && <p className="admin-error-text">{actionError}</p>}
            <div style={{ display: "flex", gap: 10, justifyContent: "flex-end", marginTop: 20 }}>
              <Button variant="ghost" onClick={() => setRoleTarget(null)}>Cancel</Button>
              <Button loading={busyId === roleTarget.user.id} onClick={() => void applyRole()}>
                Update role
              </Button>
            </div>
          </div>
        )}
      </Modal>

      <Modal
        open={statusTarget !== null}
        onClose={() => setStatusTarget(null)}
        title={statusTarget?.enabled ? "Disable account" : "Enable account"}
      >
        {statusTarget && (
          <div>
            <p>
              {statusTarget.enabled ? "Disable" : "Enable"} account of{" "}
              <strong>{statusTarget.firstName} {statusTarget.lastName}</strong> ({statusTarget.email})?
              {statusTarget.enabled && " They will no longer be able to sign in."}
            </p>
            {actionError && <p className="admin-error-text">{actionError}</p>}
            <div style={{ display: "flex", gap: 10, justifyContent: "flex-end", marginTop: 20 }}>
              <Button variant="ghost" onClick={() => setStatusTarget(null)}>Cancel</Button>
              <Button
                variant={statusTarget.enabled ? "danger" : "primary"}
                loading={busyId === statusTarget.id}
                onClick={() => void applyStatus()}
              >
                {statusTarget.enabled ? "Yes, disable" : "Yes, enable"}
              </Button>
            </div>
          </div>
        )}
      </Modal>
    </>
  );
};
