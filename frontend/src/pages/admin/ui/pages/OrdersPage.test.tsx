import { render, screen, fireEvent, waitFor, within } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { describe, expect, it, vi, beforeEach } from "vitest";
import { AdminOrdersPage } from "./OrdersPage";
import { orderApiClient } from "../../../../entities/order/api/orderApi";
import type { Order } from "../../../../entities/order/model/types";

vi.mock("../../../../entities/order/api/orderApi", () => ({
  orderApiClient: {
    getAllOrders: vi.fn(),
    getAdminStats: vi.fn(),
  },
}));

const getAllOrdersMock = vi.mocked(orderApiClient.getAllOrders);

const mkOrder = (over: Partial<Order>): Order => ({
  id: 1,
  bookingId: 100,
  userId: 5,
  amount: 250,
  currency: "USD",
  paymentStatus: "COMPLETED",
  paymentMethod: "CARD",
  transactionId: "txn-1",
  paymentReference: "ref-1",
  paymentDate: "2024-05-01T10:00:00Z",
  failureReason: null,
  createdAt: "2024-05-01T09:00:00Z",
  updatedAt: null,
  ...over,
});

const orders: Order[] = [
  mkOrder({ id: 1, paymentStatus: "COMPLETED", paymentMethod: "CARD", amount: 100 }),
  mkOrder({ id: 2, bookingId: null, userId: 6, paymentStatus: "PENDING", paymentMethod: "BANK", amount: 50, transactionId: null, paymentReference: null, paymentDate: null }),
  mkOrder({ id: 3, userId: 7, paymentStatus: "FAILED", paymentMethod: "CARD", amount: 75, failureReason: "Card declined" }),
];

const renderPage = (initial = "/admin/orders") =>
  render(
    <MemoryRouter initialEntries={[initial]}>
      <AdminOrdersPage />
    </MemoryRouter>,
  );

describe("AdminOrdersPage", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    getAllOrdersMock.mockResolvedValue(orders);
  });

  it("loads orders, renders stats and table", async () => {
    renderPage();
    expect(screen.getByText("Loading orders…")).toBeInTheDocument();
    await waitFor(() => expect(screen.getByText("#1")).toBeInTheDocument());
    expect(screen.getByText("Total orders")).toBeInTheDocument();
    expect(screen.getByText("Revenue")).toBeInTheDocument();
    expect(screen.getByText("3 of 3 orders")).toBeInTheDocument();
  });

  it("shows error and retries", async () => {
    getAllOrdersMock.mockRejectedValueOnce(new Error("fail"));
    renderPage();
    await waitFor(() => expect(screen.getByText("Something went wrong")).toBeInTheDocument());
    fireEvent.click(screen.getByRole("button", { name: "Retry" }));
    await waitFor(() => expect(screen.getByText("#1")).toBeInTheDocument());
  });

  it("filters by payment status", async () => {
    renderPage();
    await waitFor(() => screen.getByText("#1"));
    fireEvent.change(screen.getByLabelText("Payment status"), { target: { value: "FAILED" } });
    expect(screen.queryByText("#1")).not.toBeInTheDocument();
    expect(screen.getByText("#3")).toBeInTheDocument();
    expect(screen.getByText("1 of 3 orders")).toBeInTheDocument();
  });

  it("filters by payment method and search", async () => {
    renderPage();
    await waitFor(() => screen.getByText("#1"));

    fireEvent.change(screen.getByLabelText("Payment method"), { target: { value: "BANK" } });
    expect(screen.queryByText("#1")).not.toBeInTheDocument();
    expect(screen.getByText("#2")).toBeInTheDocument();

    fireEvent.change(screen.getByLabelText("Payment method"), { target: { value: "ALL" } });
    fireEvent.change(screen.getByPlaceholderText("Search by order, booking, user, transaction…"), {
      target: { value: "txn-1" },
    });
    expect(screen.getByText("#1")).toBeInTheDocument();
    expect(screen.queryByText("#2")).not.toBeInTheDocument();
  });

  it("reads q search param", async () => {
    renderPage("/admin/orders?q=7");
    // userId 7 matches order #3 only via search text
    await waitFor(() => expect(screen.getByText("#3")).toBeInTheDocument());
    expect(screen.queryByText("#1")).not.toBeInTheDocument();
  });

  it("opens order details modal", async () => {
    renderPage();
    await waitFor(() => screen.getByText("#1"));
    const row = screen.getByText("#1").closest("tr")!;
    fireEvent.click(within(row).getByRole("button", { name: "Details" }));

    const dialog = await screen.findByRole("dialog");
    expect(within(dialog).getByText("Order #1")).toBeInTheDocument();
    expect(within(dialog).getByText("txn-1")).toBeInTheDocument();
    expect(within(dialog).getByText("ref-1")).toBeInTheDocument();
  });

  it("shows failure reason in details modal", async () => {
    renderPage();
    await waitFor(() => screen.getByText("#3"));
    const row = screen.getByText("#3").closest("tr")!;
    fireEvent.click(within(row).getByRole("button", { name: "Details" }));
    const dialog = await screen.findByRole("dialog");
    await waitFor(() => expect(within(dialog).getByText("Card declined")).toBeInTheDocument());
  });
});
