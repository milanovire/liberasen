import { useCallback, useEffect, useMemo, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { orderApiClient } from "../../../../entities/order/api/orderApi";
import type { Order, PaymentStatus } from "../../../../entities/order/model/types";
import { formatDateTime, formatPrice } from "../../../../shared/lib/format";
import { errorMessage } from "../../../../shared/lib/error";
import { Button } from "../../../../shared/ui/Button";
import { Modal } from "../../../../shared/ui/Modal";
import { Spinner } from "../../../../shared/ui/Spinner";
import {
  AdminError,
  AdminPageHeader,
  AdminTable,
  AdminToolbar,
  FilterSelect,
  PaymentStatusBadge,
  StatCard,
  type Column,
} from "../components/AdminUI";

const STATUSES: PaymentStatus[] = ["PENDING", "PROCESSING", "COMPLETED", "FAILED", "REFUNDED", "CANCELLED"];

export const AdminOrdersPage = () => {
  const [orders, setOrders] = useState<Order[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [searchParams] = useSearchParams();
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [methodFilter, setMethodFilter] = useState("ALL");
  const [detailTarget, setDetailTarget] = useState<Order | null>(null);

  useEffect(() => {
    const q = searchParams.get("q");
    if (q) setSearch(q);
  }, [searchParams]);

  const load = useCallback(async () => {
    try {
      setOrders(await orderApiClient.getAllOrders());
      setError(null);
    } catch (err) {
      setError(errorMessage(err));
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const methods = useMemo(() => {
    const set = new Set((orders ?? []).map((o) => o.paymentMethod).filter(Boolean) as string[]);
    return [...set].sort();
  }, [orders]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return (orders ?? []).filter((o) => {
      if (statusFilter !== "ALL" && o.paymentStatus !== statusFilter) return false;
      if (methodFilter !== "ALL" && o.paymentMethod !== methodFilter) return false;
      if (!q) return true;
      return (
        String(o.id).includes(q) ||
        String(o.bookingId ?? "").includes(q) ||
        String(o.userId).includes(q) ||
        (o.transactionId ?? "").toLowerCase().includes(q) ||
        (o.paymentReference ?? "").toLowerCase().includes(q) ||
        (o.paymentMethod ?? "").toLowerCase().includes(q)
      );
    });
  }, [orders, search, statusFilter, methodFilter]);

  const stats = useMemo(() => {
    const all = orders ?? [];
    return {
      total: all.length,
      pending: all.filter((o) => o.paymentStatus === "PENDING" || o.paymentStatus === "PROCESSING").length,
      completed: all.filter((o) => o.paymentStatus === "COMPLETED").length,
      failed: all.filter((o) => o.paymentStatus === "FAILED").length,
      refunded: all.filter((o) => o.paymentStatus === "REFUNDED").length,
      revenue: all
        .filter((o) => o.paymentStatus === "COMPLETED")
        .reduce((s, o) => s + Number(o.amount ?? 0), 0),
    };
  }, [orders]);

  const columns: Column<Order>[] = [
    { key: "id", header: "Order", render: (o) => <strong>#{o.id}</strong> },
    { key: "booking", header: "Booking", render: (o) => (o.bookingId != null ? `#${o.bookingId}` : "—") },
    { key: "user", header: "User", render: (o) => `#${o.userId}` },
    { key: "amount", header: "Amount", render: (o) => formatPrice(o.amount, o.currency ?? "USD") },
    { key: "method", header: "Method", render: (o) => o.paymentMethod ?? "—" },
    { key: "status", header: "Status", render: (o) => <PaymentStatusBadge status={o.paymentStatus} /> },
    { key: "date", header: "Payment date", render: (o) => formatDateTime(o.paymentDate ?? o.createdAt) },
    {
      key: "actions",
      header: "",
      className: "admin-table__actions",
      render: (o) => (
        <div className="admin-table__actions">
          <Button size="sm" variant="secondary" onClick={() => setDetailTarget(o)}>
            Details
          </Button>
        </div>
      ),
    },
  ];

  return (
    <>
      <AdminPageHeader
        title="Orders & Payments"
        description="Monitor all orders and payments, filter by status and payment method."
      />

      {error && <AdminError message={error} onRetry={() => void load()} />}
      {!error && orders === null && <Spinner label="Loading orders…" />}

      {orders !== null && (
        <>
          <div className="admin-grid admin-grid--stats">
            <StatCard label="Total orders" value={stats.total} />
            <StatCard label="Pending / processing" value={stats.pending} accent="amber" />
            <StatCard label="Completed" value={stats.completed} accent="green" />
            <StatCard label="Failed" value={stats.failed} accent="red" />
            <StatCard label="Refunded" value={stats.refunded} />
            <StatCard label="Revenue" value={formatPrice(stats.revenue)} accent="green" />
          </div>

          <AdminToolbar
            search={search}
            onSearch={setSearch}
            searchPlaceholder="Search by order, booking, user, transaction…"
          >
            <FilterSelect
              label="Payment status"
              value={statusFilter}
              onChange={setStatusFilter}
              options={[
                { value: "ALL", label: "All statuses" },
                ...STATUSES.map((s) => ({ value: s, label: s })),
              ]}
            />
            <FilterSelect
              label="Payment method"
              value={methodFilter}
              onChange={setMethodFilter}
              options={[
                { value: "ALL", label: "All methods" },
                ...methods.map((m) => ({ value: m, label: m })),
              ]}
            />
          </AdminToolbar>

          <AdminTable
            columns={columns}
            rows={filtered}
            rowKey={(o) => o.id}
            emptyTitle="No orders found"
            emptyDescription="Try adjusting your filters."
          />
          <p className="admin-muted" style={{ marginTop: 12 }}>
            {filtered.length} of {orders.length} orders
          </p>
        </>
      )}

      <Modal open={detailTarget !== null} onClose={() => setDetailTarget(null)} title={`Order #${detailTarget?.id ?? ""}`}>
        {detailTarget && (
          <div className="admin-detail">
            <div className="admin-detail__row"><span>Order ID</span><strong>#{detailTarget.id}</strong></div>
            <div className="admin-detail__row"><span>Booking ID</span><strong>{detailTarget.bookingId != null ? `#${detailTarget.bookingId}` : "—"}</strong></div>
            <div className="admin-detail__row"><span>User ID</span><strong>#{detailTarget.userId}</strong></div>
            <div className="admin-detail__row"><span>Amount</span><strong>{formatPrice(detailTarget.amount, detailTarget.currency ?? "USD")}</strong></div>
            <div className="admin-detail__row"><span>Payment status</span><PaymentStatusBadge status={detailTarget.paymentStatus} /></div>
            <div className="admin-detail__row"><span>Payment method</span><strong>{detailTarget.paymentMethod ?? "—"}</strong></div>
            <div className="admin-detail__row"><span>Transaction ID</span><strong>{detailTarget.transactionId ?? "—"}</strong></div>
            <div className="admin-detail__row"><span>Payment reference</span><strong>{detailTarget.paymentReference ?? "—"}</strong></div>
            <div className="admin-detail__row"><span>Payment date</span><strong>{formatDateTime(detailTarget.paymentDate)}</strong></div>
            <div className="admin-detail__row"><span>Created</span><strong>{formatDateTime(detailTarget.createdAt)}</strong></div>
            {detailTarget.failureReason && (
              <div className="admin-detail__row"><span>Failure reason</span><strong className="admin-error-text">{detailTarget.failureReason}</strong></div>
            )}
          </div>
        )}
      </Modal>
    </>
  );
};
