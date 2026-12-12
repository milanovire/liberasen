import { useCallback, useEffect, useMemo, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { userApiClient } from "../../../../entities/user/api/userApi";
import { useAuth } from "../../../../features/auth/model/AuthContext";
import type { AdminUser, StaffPayload, UserRole } from "../../../../entities/user/model/types";
import { formatDate } from "../../../../shared/lib/format";
import { errorMessage } from "../../../../shared/lib/error";
import { isValidPhone, PHONE_HINT } from "../../../../shared/lib/phone";
import { Button } from "../../../../shared/ui/Button";
import { Modal } from "../../../../shared/ui/Modal";
import { Input, Select } from "../../../../shared/ui/Input";
import { Spinner } from "../../../../shared/ui/Spinner";
import { Avatar } from "../../../../shared/ui/Avatar";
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
const STAFF_ROLES: StaffPayload["role"][] = ["MANAGER", "ADMIN"];
const SUPER_ADMIN_EMAIL = "admin@liberasen.com";
const STAFF_EMAIL_DOMAIN = "@liberasen.com";

const isStaffEmail = (email: string) => email.toLowerCase().endsWith(STAFF_EMAIL_DOMAIN);

const emptyStaffForm: StaffPayload = {
  firstName: "",
  lastName: "",
  email: "",
  phone: "",
  password: "",
  role: "MANAGER",
};

export const AdminUsersPage = () => {
  const { user: currentUser } = useAuth();
  const [users, setUsers] = useState<AdminUser[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [searchParams] = useSearchParams();
  const [search, setSearch] = useState(searchParams.get("q") ?? "");
  const [roleFilter, setRoleFilter] = useState("ALL");
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [deleteTarget, setDeleteTarget] = useState<AdminUser | null>(null);
  const [staffModalOpen, setStaffModalOpen] = useState(false);
  const [staffForm, setStaffForm] = useState<StaffPayload>(emptyStaffForm);
  const [staffError, setStaffError] = useState<string | null>(null);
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

  const isSuperAdmin = currentUser?.email?.toLowerCase() === SUPER_ADMIN_EMAIL;

  const canDelete = (u: AdminUser) =>
    u.id !== currentUser?.id &&
    isStaffEmail(u.email) &&
    (u.role !== "ADMIN" || isSuperAdmin);

  const createStaff = async () => {
    const phone = staffForm.phone?.trim() ?? "";
    if (phone && !isValidPhone(phone)) {
      setStaffError(`Invalid phone number. ${PHONE_HINT}`);
      return;
    }
    setBusyId(-1);
    setStaffError(null);
    try {
      await userApiClient.createStaffAccount(staffForm);
      setStaffModalOpen(false);
      setStaffForm(emptyStaffForm);
      await load();
    } catch (err) {
      setStaffError(errorMessage(err));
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
        <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
          <Avatar userId={u.id} size={34} />
          <div>
            <strong>
              {u.firstName} {u.lastName}
            </strong>
            <div className="admin-muted">#{u.id}</div>
          </div>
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
        description="View all system users. Staff accounts (@liberasen.com) can be added manually"
        actions={
          <Button onClick={() => { setStaffError(null); setStaffModalOpen(true); }}>
            + Add staff member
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
        open={staffModalOpen}
        onClose={() => setStaffModalOpen(false)}
        title="Add staff member"
      >
        <div className="admin-form-grid">
          <Input
            label="First name *"
            value={staffForm.firstName}
            onChange={(e) => setStaffForm({ ...staffForm, firstName: e.target.value })}
          />
          <Input
            label="Last name *"
            value={staffForm.lastName}
            onChange={(e) => setStaffForm({ ...staffForm, lastName: e.target.value })}
          />
          <Input
            label={`Email * (must end with ${STAFF_EMAIL_DOMAIN})`}
            type="email"
            value={staffForm.email}
            onChange={(e) => setStaffForm({ ...staffForm, email: e.target.value })}
          />
          <Input
            label="Phone"
            type="tel"
            placeholder="+15551234567"
            hint={PHONE_HINT}
            value={staffForm.phone ?? ""}
            onChange={(e) => setStaffForm({ ...staffForm, phone: e.target.value })}
          />
          <Input
            label="Password *"
            type="password"
            value={staffForm.password}
            onChange={(e) => setStaffForm({ ...staffForm, password: e.target.value })}
          />
          <Select
            label="Role"
            value={staffForm.role}
            onChange={(e) =>
              setStaffForm({ ...staffForm, role: e.target.value as StaffPayload["role"] })
            }
            options={STAFF_ROLES.map((r) => ({ value: r, label: r }))}
          />
        </div>
        {staffError && <p className="admin-error-text">{staffError}</p>}
        <div style={{ display: "flex", gap: 10, justifyContent: "flex-end", marginTop: 20 }}>
          <Button variant="ghost" onClick={() => setStaffModalOpen(false)}>Cancel</Button>
          <Button
            loading={busyId === -1}
            disabled={
              !staffForm.firstName.trim() ||
              !staffForm.lastName.trim() ||
              !staffForm.email.trim().toLowerCase().endsWith(STAFF_EMAIL_DOMAIN) ||
              staffForm.password.length < 6
            }
            onClick={() => void createStaff()}
          >
            Create staff account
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
    </>
  );
};
