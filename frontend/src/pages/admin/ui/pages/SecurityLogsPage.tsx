import { useCallback, useEffect, useMemo, useState } from "react";
import { userApiClient } from "../../../../entities/user/api/userApi";
import type { AuditLog, AuditLogPage } from "../../../../entities/user/model/types";
import { formatDateTime } from "../../../../shared/lib/format";
import { errorMessage } from "../../../../shared/lib/error";
import { Button } from "../../../../shared/ui/Button";
import { Badge } from "../../../../shared/ui/Badge";
import { Spinner } from "../../../../shared/ui/Spinner";
import {
  AdminError,
  AdminPageHeader,
  AdminTable,
  AdminToolbar,
  FilterSelect,
  RoleBadge,
  type Column,
} from "../components/AdminUI";

const PAGE_SIZE = 50;

const ACTIONS = [
  "USER_REGISTERED",
  "LOGIN_SUCCESS",
  "LOGIN_FAILED",
  "ROLE_CHANGED",
  "STATUS_CHANGED",
  "USER_DELETED",
  "STAFF_CREATED",
  "CLIENT_REGISTERED",
  "PROFILE_UPDATED",
  "PASSWORD_RESET_REQUESTED",
  "PASSWORD_RESET_COMPLETED",
];

const actionTone = (action: string) => {
  if (action.endsWith("FAILED") || action === "USER_DELETED") return "red" as const;
  if (action.endsWith("SUCCESS") || action.endsWith("COMPLETED") || action.endsWith("REGISTERED") || action.endsWith("CREATED"))
    return "green" as const;
  if (action.includes("RESET")) return "amber" as const;
  return "blue" as const;
};

const actorRole = (role: string | null) =>
  role === "ADMIN" || role === "MANAGER" || role === "TRAVEL_AGENT" || role === "USER"
    ? role
    : null;

export const AdminSecurityLogsPage = () => {
  const [data, setData] = useState<AuditLogPage | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [actionFilter, setActionFilter] = useState("ALL");
  const [page, setPage] = useState(0);

  useEffect(() => {
    const t = setTimeout(() => setDebouncedSearch(search.trim()), 400);
    return () => clearTimeout(t);
  }, [search]);

  const load = useCallback(async () => {
    try {
      const res = await userApiClient.getAuditLogs({
        action: actionFilter === "ALL" ? undefined : actionFilter,
        actorEmail: debouncedSearch || undefined,
        page,
        size: PAGE_SIZE,
      });
      setData(res);
      setError(null);
    } catch (err) {
      setError(errorMessage(err));
    }
  }, [actionFilter, debouncedSearch, page]);

  useEffect(() => {
    void load();
  }, [load]);

  useEffect(() => {
    setPage(0);
  }, [actionFilter, debouncedSearch]);

  const rows = useMemo(() => data?.content ?? [], [data]);

  const columns: Column<AuditLog>[] = [
    {
      key: "time",
      header: "Time",
      render: (l) => <span className="admin-muted">{formatDateTime(l.createdAt)}</span>,
    },
    {
      key: "actor",
      header: "Actor",
      render: (l) => (
        <div>
          <strong>{l.actorEmail ?? "—"}</strong>
          <div className="admin-muted">#{l.actorId ?? "—"}</div>
        </div>
      ),
    },
    {
      key: "role",
      header: "Role",
      render: (l) => {
        const role = actorRole(l.actorRole);
        return role ? <RoleBadge role={role} /> : <span className="admin-muted">—</span>;
      },
    },
    {
      key: "action",
      header: "Action",
      render: (l) => <Badge tone={actionTone(l.action)}>{l.action}</Badge>,
    },
    {
      key: "target",
      header: "Target",
      render: (l) =>
        l.targetType || l.targetId ? (
          <span>
            {l.targetType ?? ""}
            {l.targetId ? ` #${l.targetId}` : ""}
          </span>
        ) : (
          <span className="admin-muted">—</span>
        ),
    },
    {
      key: "details",
      header: "Details",
      render: (l) => l.details ?? <span className="admin-muted">—</span>,
    },
  ];

  return (
    <>
      <AdminPageHeader
        title="Security Logs"
        description="Audit trail of actions performed by users and administrators: who did what, and when."
      />

      {error && <AdminError message={error} onRetry={() => void load()} />}
      {!error && data === null && <Spinner label="Loading audit logs…" />}

      {data !== null && (
        <>
          <AdminToolbar
            search={search}
            onSearch={setSearch}
            searchPlaceholder="Filter by actor email…"
          >
            <FilterSelect
              label="Action"
              value={actionFilter}
              onChange={setActionFilter}
              options={[
                { value: "ALL", label: "All actions" },
                ...ACTIONS.map((a) => ({ value: a, label: a })),
              ]}
            />
          </AdminToolbar>

          <AdminTable
            columns={columns}
            rows={rows}
            rowKey={(l) => l.id}
            emptyTitle="No audit entries"
            emptyDescription="Actions will appear here as users and admins perform them."
          />

          <div
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              marginTop: 14,
              gap: 12,
              flexWrap: "wrap",
            }}
          >
            <p className="admin-muted">
              {data.totalElements} entries — page {data.number + 1} of {Math.max(1, data.totalPages)}
            </p>
            <div style={{ display: "flex", gap: 8 }}>
              <Button
                variant="secondary"
                size="sm"
                disabled={data.number <= 0}
                onClick={() => setPage((p) => Math.max(0, p - 1))}
              >
                ← Previous
              </Button>
              <Button
                variant="secondary"
                size="sm"
                disabled={data.number >= data.totalPages - 1}
                onClick={() => setPage((p) => p + 1)}
              >
                Next →
              </Button>
            </div>
          </div>
        </>
      )}
    </>
  );
};
