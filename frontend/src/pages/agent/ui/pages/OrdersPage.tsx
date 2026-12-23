import { useCallback, useEffect, useMemo, useState } from "react";
import { orderApiClient } from "../../../../entities/order/api/orderApi";
import { bookingApiClient } from "../../../../entities/booking/api/bookingApi";
import type { Order, PaymentStatus } from "../../../../entities/order/model/types";
import type { Booking } from "../../../../entities/booking/model/types";
import { formatDateTime, formatPrice } from "../../../../shared/lib/format";
import { errorMessage } from "../../../../shared/lib/error";
import { Spinner } from "../../../../shared/ui/Spinner";
import {
  AdminError,
  AdminPageHeader,
  AdminTable,
  AdminToolbar,
  FilterSelect,
  PaymentStatusBadge,
  type Column,
} from "../../../admin/ui/components/AdminUI";

const STATUSES: PaymentStatus[] = ["PENDING", "PROCESSING", "COMPLETED", "FAILED", "REFUNDED", "CANCELLED"];

export const AgentOrdersPage = () => {
  const [orders, setOrders] = useState<Order[] | null>(null);
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("ALL");

  const load = useCallback(async () => {
    try {
      const [o, b] = await Promise.all([
        orderApiClient.getMyOrders(),
        bookingApiClient.getTravelAgentBookings().catch(() => [] as Booking[]),
      ]);
      setOrders(o);
      setBookings(b);
      setError(null);
    } catch (err) {
      setError(errorMessage(err));
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const bookingById = useMemo(
    () => new Map(bookings.map((b) => [b.id, b])),
    [bookings],
  );

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return (orders ?? []).filter((o) => {
      if (statusFilter !== "ALL" && o.paymentStatus !== statusFilter) return false;
      if (!q) return true;
      const b = o.bookingId != null ? bookingById.get(o.bookingId) : undefined;
      return (
        String(o.id).includes(q) ||
        (o.transactionId ?? "").toLowerCase().includes(q) ||
        (o.paymentReference ?? "").toLowerCase().includes(q) ||
        (b?.hotelName ?? "").toLowerCase().includes(q) ||
        String(o.bookingId ?? "").includes(q)
      );
    });
  }, [orders, search, statusFilter, bookingById]);

  const columns: Column<Order>[] = [
    { key: "id", header: "Order", render: (o) => <strong>#{o.id}</strong> },
    {
      key: "booking",
      header: "Booking",
      render: (o) => {
        if (o.bookingId == null) return "—";
        const b = bookingById.get(o.bookingId);
        return (
          <span>
            #{o.bookingId}
            {b?.hotelName ? <span className="admin-muted"> · {b.hotelName}</span> : null}
          </span>
        );
      },
    },
    { key: "amount", header: "Amount", render: (o) => formatPrice(o.amount, o.currency ?? "USD") },
    { key: "method", header: "Method", render: (o) => o.paymentMethod ?? "—" },
    { key: "status", header: "Status", render: (o) => <PaymentStatusBadge status={o.paymentStatus} /> },
    { key: "date", header: "Date", render: (o) => formatDateTime(o.paymentDate ?? o.createdAt) },
  ];

  const revenue = useMemo(
    () =>
      (orders ?? [])
        .filter((o) => o.paymentStatus === "COMPLETED")
        .reduce((s, o) => s + Number(o.amount ?? 0), 0),
    [orders],
  );

  return (
    <>
      <AdminPageHeader
        title="Orders"
        description="Payments and orders created under your agency."
      />

      {error && <AdminError message={error} onRetry={() => void load()} />}
      {!error && orders === null && <Spinner label="Loading orders…" />}

      {orders !== null && (
        <>
          <AdminToolbar search={search} onSearch={setSearch} searchPlaceholder="Search orders, transactions…">
            <FilterSelect
              label="Status"
              value={statusFilter}
              onChange={setStatusFilter}
              options={[{ value: "ALL", label: "All statuses" }, ...STATUSES.map((s) => ({ value: s, label: s }))]}
            />
          </AdminToolbar>
          <AdminTable
            columns={columns}
            rows={filtered}
            rowKey={(o) => o.id}
            emptyTitle="No orders"
            emptyDescription="Payments for your bookings will appear here."
          />
          <p className="admin-muted" style={{ marginTop: 12 }}>
            {filtered.length} order{filtered.length === 1 ? "" : "s"} · Completed revenue:{" "}
            {formatPrice(revenue)}
          </p>
        </>
      )}
    </>
  );
};
