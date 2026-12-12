import { render, screen, fireEvent } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import {
  ActiveBadge,
  AdminCard,
  AdminError,
  AdminPageHeader,
  AdminTable,
  AdminToolbar,
  BarChart,
  BookingStatusBadge,
  DonutChart,
  FilterSelect,
  LineChart,
  NotificationStatusBadge,
  PaymentStatusBadge,
  RoleBadge,
  StatCard,
} from "./AdminUI";

describe("AdminPageHeader", () => {
  it("renders title, description and actions", () => {
    render(
      <AdminPageHeader
        title="Page Title"
        description="Some description"
        actions={<button>Do thing</button>}
      />,
    );
    expect(screen.getByRole("heading", { name: "Page Title" })).toBeInTheDocument();
    expect(screen.getByText("Some description")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Do thing" })).toBeInTheDocument();
  });

  it("omits description and actions when not provided", () => {
    const { container } = render(<AdminPageHeader title="Only title" />);
    expect(container.querySelector(".admin-page-header__description")).toBeNull();
    expect(container.querySelector(".admin-page-header__actions")).toBeNull();
  });
});

describe("AdminCard", () => {
  it("renders children with className", () => {
    const { container } = render(<AdminCard className="extra">content</AdminCard>);
    expect(container.querySelector("section.admin-card.extra")).toHaveTextContent("content");
  });
});

describe("StatCard", () => {
  it("renders label, value, hint and accent", () => {
    const { container } = render(
      <StatCard label="Users" value={42} hint="total" accent="green" />,
    );
    expect(screen.getByText("Users")).toBeInTheDocument();
    expect(screen.getByText("42")).toBeInTheDocument();
    expect(screen.getByText("total")).toBeInTheDocument();
    expect(container.querySelector(".admin-stat--green")).not.toBeNull();
  });

  it("renders without optional props", () => {
    const { container } = render(<StatCard label="X" value="1" />);
    expect(container.querySelector(".admin-stat__hint")).toBeNull();
    expect(container.querySelector(".admin-stat")).not.toBeNull();
  });
});

describe("status badges", () => {
  it.each([
    ["CONFIRMED", "green"],
    ["COMPLETED", "green"],
    ["PAID", "green"],
    ["CANCELLED", "red"],
    ["RESERVED", "amber"],
  ] as const)("BookingStatusBadge %s -> %s", (status, tone) => {
    const { container } = render(<BookingStatusBadge status={status} />);
    expect(container.querySelector(`.badge--${tone}`)).not.toBeNull();
    expect(screen.getByText(status)).toBeInTheDocument();
  });

  it.each([
    ["COMPLETED", "green"],
    ["FAILED", "red"],
    ["CANCELLED", "red"],
    ["REFUNDED", "gray"],
    ["PENDING", "amber"],
  ] as const)("PaymentStatusBadge %s -> %s", (status, tone) => {
    const { container } = render(<PaymentStatusBadge status={status} />);
    expect(container.querySelector(`.badge--${tone}`)).not.toBeNull();
  });

  it.each([
    ["SENT", "green"],
    ["FAILED", "red"],
    ["RETRYING", "amber"],
    ["PENDING", "blue"],
  ] as const)("NotificationStatusBadge %s -> %s", (status, tone) => {
    const { container } = render(<NotificationStatusBadge status={status} />);
    expect(container.querySelector(`.badge--${tone}`)).not.toBeNull();
  });

  it.each([
    ["ADMIN", "red"],
    ["MANAGER", "blue"],
    ["TRAVEL_AGENT", "amber"],
    ["USER", "gray"],
  ] as const)("RoleBadge %s -> %s", (role, tone) => {
    const { container } = render(<RoleBadge role={role} />);
    expect(container.querySelector(`.badge--${tone}`)).not.toBeNull();
    expect(screen.getByText(role)).toBeInTheDocument();
  });

  it("renders ActiveBadge states", () => {
    const { rerender, container } = render(<ActiveBadge active={true} />);
    expect(screen.getByText("Active")).toBeInTheDocument();
    expect(container.querySelector(".badge--green")).not.toBeNull();
    rerender(<ActiveBadge active={false} />);
    expect(screen.getByText("Disabled")).toBeInTheDocument();
    expect(container.querySelector(".badge--red")).not.toBeNull();
  });
});

describe("AdminTable", () => {
  interface Row {
    id: number;
    name: string;
  }
  const columns = [
    { key: "id", header: "ID", render: (r: Row) => `#${r.id}` },
    { key: "name", header: "Name", render: (r: Row) => r.name },
  ];
  const rows: Row[] = [
    { id: 1, name: "Alice" },
    { id: 2, name: "Bob" },
  ];

  it("renders empty state when no rows", () => {
    render(
      <AdminTable
        columns={columns}
        rows={[]}
        rowKey={(r) => r.id}
        emptyTitle="Nothing here"
        emptyDescription="Try later"
      />,
    );
    expect(screen.getByText("Nothing here")).toBeInTheDocument();
    expect(screen.getByText("Try later")).toBeInTheDocument();
  });

  it("renders rows and headers", () => {
    render(<AdminTable columns={columns} rows={rows} rowKey={(r) => r.id} />);
    expect(screen.getByText("ID")).toBeInTheDocument();
    expect(screen.getByText("#1")).toBeInTheDocument();
    expect(screen.getByText("Alice")).toBeInTheDocument();
    expect(screen.getByText("#2")).toBeInTheDocument();
  });

  it("calls onRowClick with the row", () => {
    const onRowClick = vi.fn();
    render(<AdminTable columns={columns} rows={rows} rowKey={(r) => r.id} onRowClick={onRowClick} />);
    fireEvent.click(screen.getByText("Alice"));
    expect(onRowClick).toHaveBeenCalledWith(rows[0]);
  });
});

describe("AdminToolbar", () => {
  it("renders search input and calls onSearch", () => {
    const onSearch = vi.fn();
    render(<AdminToolbar search="abc" onSearch={onSearch} searchPlaceholder="Find…" />);
    const input = screen.getByPlaceholderText("Find…");
    expect(input).toHaveValue("abc");
    fireEvent.change(input, { target: { value: "xyz" } });
    expect(onSearch).toHaveBeenCalledWith("xyz");
  });

  it("renders children and no search without onSearch", () => {
    render(
      <AdminToolbar>
        <span>extra</span>
      </AdminToolbar>,
    );
    expect(screen.getByText("extra")).toBeInTheDocument();
    expect(document.querySelector(".admin-toolbar__search")).toBeNull();
  });
});

describe("FilterSelect", () => {
  it("renders options and calls onChange", () => {
    const onChange = vi.fn();
    render(
      <FilterSelect
        label="Role"
        value="ALL"
        onChange={onChange}
        options={[
          { value: "ALL", label: "All" },
          { value: "ADMIN", label: "Admin" },
        ]}
      />,
    );
    const select = screen.getByLabelText("Role");
    fireEvent.change(select, { target: { value: "ADMIN" } });
    expect(onChange).toHaveBeenCalledWith("ADMIN");
  });
});

describe("BarChart", () => {
  it("renders bars with values", () => {
    const { container } = render(
      <BarChart data={[{ label: "Jan", value: 5 }, { label: "Feb", value: 10 }]} />,
    );
    expect(container.querySelectorAll(".admin-chart__bar")).toHaveLength(2);
    expect(screen.getByText("5")).toBeInTheDocument();
    expect(screen.getByText("Feb")).toBeInTheDocument();
  });
});

describe("LineChart", () => {
  it("renders svg points and labels", () => {
    const { container } = render(
      <LineChart data={[{ label: "Jan", value: 1 }, { label: "Feb", value: 3 }]} height={100} />,
    );
    expect(container.querySelector("svg")).not.toBeNull();
    expect(container.querySelectorAll(".admin-chart__dot")).toHaveLength(2);
    expect(container.querySelector(".admin-chart__labels")).toHaveTextContent("Jan");
  });
});

describe("DonutChart", () => {
  it("renders segments, legend and total", () => {
    render(
      <DonutChart
        segments={[
          { label: "A", value: 3, color: "#111" },
          { label: "B", value: 1, color: "#222" },
        ]}
      />,
    );
    expect(screen.getByText("A")).toBeInTheDocument();
    expect(screen.getByText("B")).toBeInTheDocument();
    expect(screen.getByText("4")).toBeInTheDocument();
    expect(screen.getByText("total")).toBeInTheDocument();
  });

  it("handles empty segments without NaN", () => {
    const { container } = render(<DonutChart segments={[]} />);
    expect(container.querySelector("svg")).not.toBeNull();
    expect(screen.getByText("0")).toBeInTheDocument();
  });
});

describe("AdminError", () => {
  it("renders message and retry button", () => {
    const onRetry = vi.fn();
    render(<AdminError message="boom" onRetry={onRetry} />);
    expect(screen.getByText("Something went wrong")).toBeInTheDocument();
    expect(screen.getByText("boom")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Retry" }));
    expect(onRetry).toHaveBeenCalled();
  });

  it("renders without retry", () => {
    render(<AdminError message="boom" />);
    expect(screen.queryByRole("button", { name: "Retry" })).toBeNull();
  });
});
