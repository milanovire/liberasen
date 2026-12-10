import { useCallback, useEffect, useMemo, useState } from "react";
import { notificationApiClient } from "../../../../entities/notification/api/notificationApi";
import type { AppNotification, NotificationStatus } from "../../../../entities/notification/model/types";
import { formatDateTime } from "../../../../shared/lib/format";
import { errorMessage } from "../../../../shared/lib/error";
import { Button } from "../../../../shared/ui/Button";
import { Spinner } from "../../../../shared/ui/Spinner";
import {
  AdminError,
  AdminPageHeader,
  AdminTable,
  AdminToolbar,
  FilterSelect,
  NotificationStatusBadge,
  StatCard,
  type Column,
} from "../components/AdminUI";

const STATUSES: NotificationStatus[] = ["PENDING", "SENT", "FAILED", "RETRYING"];

export const AdminNotificationsPage = () => {
  const [notifications, setNotifications] = useState<AppNotification[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [typeFilter, setTypeFilter] = useState("ALL");
  const [retrying, setRetrying] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      setNotifications(await notificationApiClient.getAll());
      setError(null);
    } catch (err) {
      setError(errorMessage(err));
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const types = useMemo(() => {
    const set = new Set((notifications ?? []).map((n) => n.type).filter(Boolean) as string[]);
    return [...set].sort();
  }, [notifications]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return (notifications ?? []).filter((n) => {
      if (statusFilter !== "ALL" && n.status !== statusFilter) return false;
      if (typeFilter !== "ALL" && n.type !== typeFilter) return false;
      if (!q) return true;
      return (
        (n.subject ?? "").toLowerCase().includes(q) ||
        (n.userEmail ?? "").toLowerCase().includes(q) ||
        `${n.userFirstName ?? ""} ${n.userLastName ?? ""}`.toLowerCase().includes(q) ||
        (n.bookingId ?? "").includes(q)
      );
    });
  }, [notifications, search, statusFilter, typeFilter]);

  const stats = useMemo(() => {
    const all = notifications ?? [];
    return {
      total: all.length,
      sent: all.filter((n) => n.status === "SENT").length,
      pending: all.filter((n) => n.status === "PENDING").length,
      retrying: all.filter((n) => n.status === "RETRYING").length,
      failed: all.filter((n) => n.status === "FAILED").length,
    };
  }, [notifications]);

  const retryFailed = async () => {
    setRetrying(true);
    setActionError(null);
    try {
      await notificationApiClient.retryFailed();
      await load();
    } catch (err) {
      setActionError(errorMessage(err));
    } finally {
      setRetrying(false);
    }
  };

  const markSent = async (n: AppNotification) => {
    setBusyId(n.id);
    setActionError(null);
    try {
      await notificationApiClient.markSent(n.id);
      await load();
    } catch (err) {
      setActionError(errorMessage(err));
    } finally {
      setBusyId(null);
    }
  };

  const columns: Column<AppNotification>[] = [
    {
      key: "subject",
      header: "Notification",
      render: (n) => (
        <div>
          <strong>{n.subject ?? n.type ?? "—"}</strong>
          <div className="admin-muted">{n.type ?? ""}</div>
        </div>
      ),
    },
    {
      key: "recipient",
      header: "Recipient",
      render: (n) => (
        <div>
          <div>{[n.userFirstName, n.userLastName].filter(Boolean).join(" ") || "—"}</div>
          <div className="admin-muted">{n.userEmail ?? `#${n.userId ?? ""}`}</div>
        </div>
      ),
    },
    { key: "booking", header: "Booking", render: (n) => (n.bookingId ? `#${n.bookingId}` : "—") },
    {
      key: "status",
      header: "Status",
      render: (n) => (
        <div>
          <NotificationStatusBadge status={n.status} />
          {n.status === "FAILED" && n.errorMessage && (
            <div className="admin-error-text" title={n.errorMessage}>
              {n.errorMessage.length > 40 ? `${n.errorMessage.slice(0, 40)}…` : n.errorMessage}
            </div>
          )}
        </div>
      ),
    },
    {
      key: "retries",
      header: "Retries",
      render: (n) =>
        n.maxRetries != null ? `${n.retryCount ?? 0}/${n.maxRetries}` : (n.retryCount ?? 0),
    },
    { key: "created", header: "Created", render: (n) => formatDateTime(n.createdAt) },
    { key: "sent", header: "Sent", render: (n) => formatDateTime(n.sentAt) },
    {
      key: "actions",
      header: "",
      className: "admin-table__actions",
      render: (n) => (
        <div className="admin-table__actions">
          {(n.status === "PENDING" || n.status === "FAILED") && (
            <Button
              size="sm"
              variant="secondary"
              loading={busyId === n.id}
              onClick={() => void markSent(n)}
            >
              Mark sent
            </Button>
          )}
        </div>
      ),
    },
  ];

  return (
    <>
      <AdminPageHeader
        title="Notifications"
        description="Monitor system notification delivery, inspect failures and retry them."
        actions={
          <Button variant="secondary" loading={retrying} onClick={() => void retryFailed()}>
            Retry all failed
          </Button>
        }
      />

      {error && <AdminError message={error} onRetry={() => void load()} />}
      {actionError && <p className="admin-error-text" style={{ marginBottom: 16 }}>{actionError}</p>}
      {!error && notifications === null && <Spinner label="Loading notifications…" />}

      {notifications !== null && (
        <>
          <div className="admin-grid admin-grid--stats">
            <StatCard label="Total" value={stats.total} />
            <StatCard label="Sent" value={stats.sent} accent="green" />
            <StatCard label="Pending" value={stats.pending} accent="blue" />
            <StatCard label="Retrying" value={stats.retrying} accent="amber" />
            <StatCard label="Failed" value={stats.failed} accent="red" />
          </div>

          <AdminToolbar
            search={search}
            onSearch={setSearch}
            searchPlaceholder="Search by subject, recipient, booking…"
          >
            <FilterSelect
              label="Status"
              value={statusFilter}
              onChange={setStatusFilter}
              options={[
                { value: "ALL", label: "All statuses" },
                ...STATUSES.map((s) => ({ value: s, label: s })),
              ]}
            />
            <FilterSelect
              label="Type"
              value={typeFilter}
              onChange={setTypeFilter}
              options={[
                { value: "ALL", label: "All types" },
                ...types.map((t) => ({ value: t, label: t })),
              ]}
            />
          </AdminToolbar>

          <AdminTable
            columns={columns}
            rows={filtered}
            rowKey={(n) => n.id}
            emptyTitle="No notifications"
            emptyDescription="No notifications match the current filters."
          />
          <p className="admin-muted" style={{ marginTop: 12 }}>
            {filtered.length} of {notifications.length} notifications
          </p>
        </>
      )}
    </>
  );
};
