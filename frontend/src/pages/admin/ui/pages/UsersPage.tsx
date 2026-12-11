import { useCallback, useEffect, useMemo, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { userApiClient } from "../../../../entities/user/api/userApi";
import { useAuth } from "../../../../features/auth/model/AuthContext";
import type { AdminUser, ManagerPayload, UserRole } from "../../../../entities/user/model/types";
import { formatDate } from "../../../../shared/lib/format";
import { errorMessage } from "../../../../shared/lib/error";
import { Button } from "../../../../shared/ui/Button";
import { Modal } from "../../../../shared/ui/Modal";
import { Input, Select } from "../../../../shared/ui/Input";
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
const SUPER_ADMIN_EMAIL = "admin@liberasen.com";
const MANAGER_EMAIL_DOMAIN = "@liberasen.com";

const emptyManagerForm: ManagerPayload = {
  firstName: "",
  lastName: "",
  email: "",
  phone: "",
  password: "",
};

export const AdminUsersPage = () => {
  const { user: currentUser } = useAuth();
  const [users, setUsers] = useState<AdminUser[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [searchParams] = useSearchParams();
  const [search, setSearch] = useState(searchParams.get("q") ?? "");
  const [roleFilter, setRoleFilter] = useState("ALL");
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [roleTarget, setRoleTarget] = useState<{ user: AdminUser; role: UserRole } | null>(null);
  const [statusTarget, setStatusTarget] = useState<AdminUser | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<AdminUser | null>(null);
  const [managerModalOpen, setManagerModalOpen] = useState(false);
  const [managerForm, setManagerForm] = useState<ManagerPayload>(emptyManagerForm);
  const [managerError, setManagerError] = useState<string | null>(null);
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

  const isSuperAdmin = currentUser?.email?.toLowerCase() === SUPER_ADMIN_EMAIL;

  const canDelete = (u: AdminUser) =>
    u.id !== currentUser?.id && (u.role !== "ADMIN" || isSuperAdmin);

  const createManager = async () => {
    setBusyId(-1);
    setManagerError(null);
    try {
      await userApiClient.createManager(managerForm);
      setManagerModalOpen(false);
      setManagerForm(emptyManagerForm);
      await load();
    } catch (err) {
      setManagerError(errorMessage(err));
    } finally {
      setBusyId(null);
    }
  };

  const doDelete = async () => {
    if (!deleteTarget) return;
    setBusyId(deleteTarget.id);
    setActionError(null);
    try {
      await userApiClient.deleteUser(deleteTarget.id);
      setDeleteTarget(null);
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
          {canDelete(u) && (
            <Button
              variant="danger"
              size="sm"
              onClick={(e) => {
                e.stopPropagation();
                setDeleteTarget(u);
              }}
            >
              Remove
            </Button>
          )}
        </div>
      ),
    },
  ];

  return (
    <>
      <AdminPageHeader
        title="User Management"
        description="View all system users, change roles, activate or deactivate accounts, and manage managers."
        actions={
          <Button onClick={() => { setManagerError(null); setManagerModalOpen(true); }}>
            + Add manager
          </Button>
        }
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
        open={managerModalOpen}
        onClose={() => setManagerModalOpen(false)}
        title="Add manager"
      >
        <div className="admin-form-grid">
          <Input
            label="First name *"
            value={managerForm.firstName}
            onChange={(e) => setManagerForm({ ...managerForm, firstName: e.target.value })}
          />
          <Input
            label="Last name *"
            value={managerForm.lastName}
            onChange={(e) => setManagerForm({ ...managerForm, lastName: e.target.value })}
          />
          <Input
            label={`Email * (must end with ${MANAGER_EMAIL_DOMAIN})`}
            type="email"
            value={managerForm.email}
            onChange={(e) => setManagerForm({ ...managerForm, email: e.target.value })}
          />
          <Input
            label="Phone"
            value={managerForm.phone ?? ""}
            onChange={(e) => setManagerForm({ ...managerForm, phone: e.target.value })}
          />
          <Input
            label="Password *"
            type="password"
            value={managerForm.password}
            onChange={(e) => setManagerForm({ ...managerForm, password: e.target.value })}
          />
        </div>
        {managerError && <p className="admin-error-text">{managerError}</p>}
        <div style={{ display: "flex", gap: 10, justifyContent: "flex-end", marginTop: 20 }}>
          <Button variant="ghost" onClick={() => setManagerModalOpen(false)}>Cancel</Button>
          <Button
            loading={busyId === -1}
            disabled={
              !managerForm.firstName.trim() ||
              !managerForm.lastName.trim() ||
              !managerForm.email.trim().toLowerCase().endsWith(MANAGER_EMAIL_DOMAIN) ||
              managerForm.password.length < 6
            }
            onClick={() => void createManager()}
          >
            Create manager
          </Button>
        </div>
      </Modal>

      <Modal
        open={deleteTarget !== null}
        onClose={() => setDeleteTarget(null)}
        title="Remove user"
      >
        {deleteTarget && (
          <div>
            <p>
              Permanently remove <strong>{deleteTarget.firstName} {deleteTarget.lastName}</strong> ({deleteTarget.email},{" "}
              {deleteTarget.role})? This action cannot be undone.
            </p>
            {actionError && <p className="admin-error-text">{actionError}</p>}
            <div style={{ display: "flex", gap: 10, justifyContent: "flex-end", marginTop: 20 }}>
              <Button variant="ghost" onClick={() => setDeleteTarget(null)}>Cancel</Button>
              <Button variant="danger" loading={busyId === deleteTarget.id} onClick={() => void doDelete()}>
                Yes, remove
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
