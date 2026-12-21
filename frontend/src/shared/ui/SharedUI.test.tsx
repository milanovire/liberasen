import { describe, expect, it, vi } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { Avatar } from "./Avatar";
import { Badge } from "./Badge";
import { Button } from "./Button";
import { EmptyState } from "./EmptyState";
import { Input, Textarea, Select } from "./Input";
import { Modal } from "./Modal";
import { RatingStars } from "./RatingStars";
import { SectionHeading } from "./SectionHeading";
import { Spinner } from "./Spinner";

describe("Avatar", () => {
  it("renders avatar url for userId", () => {
    const { container } = render(<Avatar userId={42} size={30} />);
    const img = container.querySelector("img")!;
    expect(img.getAttribute("src")).toContain("/api/users/avatar/42");
    expect(img).toHaveAttribute("width", "30");
  });

  it("falls back to default on error and for null userId", () => {
    const { container, rerender } = render(<Avatar userId={null} />);
    const img = container.querySelector("img")!;
    expect(img.getAttribute("src")).not.toContain("/api/users/avatar/");

    rerender(<Avatar userId={7} cacheKey={3} />);
    const img2 = container.querySelector("img")!;
    expect(img2.getAttribute("src")).toContain("?v=3");
    fireEvent.error(img2);
    expect(container.querySelector("img")!.getAttribute("src")).not.toContain("/api/users/avatar/");
  });
});

describe("Badge", () => {
  it("renders tone class and children", () => {
    const { container } = render(<Badge tone="amber">Pending</Badge>);
    expect(container.querySelector(".badge--amber")).toHaveTextContent("Pending");
  });
});

describe("Button", () => {
  it("renders variants and handles click", () => {
    const onClick = vi.fn();
    render(<Button variant="danger" size="sm" onClick={onClick}>Delete</Button>);
    const btn = screen.getByRole("button", { name: "Delete" });
    expect(btn.className).toContain("btn--danger");
    expect(btn.className).toContain("btn--sm");
    fireEvent.click(btn);
    expect(onClick).toHaveBeenCalled();
  });

  it("shows spinner and disables when loading", () => {
    render(<Button loading>Save</Button>);
    const btn = screen.getByRole("button", { name: "Save" });
    expect(btn).toBeDisabled();
    expect(btn.querySelector(".btn__spinner")).not.toBeNull();
  });
});

describe("EmptyState", () => {
  it("renders title, description, icon, action", () => {
    render(
      <EmptyState
        icon={<span data-testid="icon" />}
        title="Empty"
        description="Nothing here"
        action={<button>Act</button>}
      />,
    );
    expect(screen.getByTestId("icon")).toBeInTheDocument();
    expect(screen.getByText("Empty")).toBeInTheDocument();
    expect(screen.getByText("Nothing here")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Act" })).toBeInTheDocument();
  });
});

describe("Input / Textarea / Select", () => {
  it("Input renders label, hint, error and forwards props", () => {
    const { rerender, container } = render(
      <Input label="Name" hint="hint text" value="x" onChange={() => {}} />,
    );
    const input = screen.getByLabelText("Name");
    expect(input).toHaveValue("x");
    expect(screen.getByText("hint text")).toBeInTheDocument();

    rerender(<Input label="Name" error="bad" value="x" onChange={() => {}} />);
    expect(screen.getByText("bad")).toBeInTheDocument();
    expect(container.querySelector(".field--error")).not.toBeNull();
  });

  it("Textarea renders and forwards value", () => {
    render(<Textarea label="Bio" value="hello" onChange={() => {}} />);
    expect(screen.getByLabelText("Bio")).toHaveValue("hello");
  });

  it("Select renders options and calls onChange", () => {
    const onChange = vi.fn();
    render(
      <Select
        label="Pick"
        value="a"
        onChange={onChange}
        options={[
          { value: "a", label: "A" },
          { value: "b", label: "B" },
        ]}
      />,
    );
    const select = screen.getByLabelText("Pick");
    expect(screen.getByText("A")).toBeInTheDocument();
    fireEvent.change(select, { target: { value: "b" } });
    expect(onChange).toHaveBeenCalled();
  });
});

describe("Modal", () => {
  it("renders nothing when closed", () => {
    const { container } = render(
      <Modal open={false} onClose={() => {}}>
        <div>content</div>
      </Modal>,
    );
    expect(container.innerHTML).toBe("");
  });

  it("renders portal content, closes on backdrop/escape/close button", () => {
    const onClose = vi.fn();
    render(
      <Modal open onClose={onClose} title="Dialog" wide>
        <div>body</div>
      </Modal>,
    );
    const dialog = screen.getByRole("dialog");
    expect(dialog).toBeInTheDocument();
    expect(screen.getByText("Dialog")).toBeInTheDocument();
    expect(screen.getByText("body")).toBeInTheDocument();

    fireEvent.keyDown(document, { key: "Escape" });
    expect(onClose).toHaveBeenCalled();

    fireEvent.click(screen.getByRole("button", { name: "Close" }));
    expect(onClose).toHaveBeenCalledTimes(2);

    fireEvent.click(dialog);
    expect(onClose).toHaveBeenCalledTimes(3);
  });
});

describe("RatingStars", () => {
  it("renders rating value", () => {
    const { container } = render(<RatingStars value={4.5} />);
    expect(screen.getByText("4.5")).toBeInTheDocument();
    expect(container.querySelector(".rating--md")).not.toBeNull();
    expect(container.querySelectorAll(".rating__star")).toHaveLength(5);
  });

  it("shows 'New' for null/zero and custom max/size", () => {
    const { container, rerender } = render(<RatingStars value={null} max={3} size="sm" />);
    expect(screen.getByText("New")).toBeInTheDocument();
    expect(container.querySelector(".rating--sm")).not.toBeNull();
    expect(container.querySelectorAll(".rating__star")).toHaveLength(3);
    rerender(<RatingStars value={0} />);
    expect(screen.getByText("New")).toBeInTheDocument();
  });
});

describe("SectionHeading", () => {
  it("renders title, description and link", () => {
    render(
      <MemoryRouter>
        <SectionHeading title="Heading" description="Desc" linkTo="/x" linkLabel="See all" />
      </MemoryRouter>,
    );
    expect(screen.getByText("Heading")).toBeInTheDocument();
    expect(screen.getByText("Desc")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /See all/ })).toHaveAttribute("href", "/x");
  });

  it("renders without optional props", () => {
    render(<SectionHeading title="Only" />);
    expect(screen.queryByRole("link")).toBeNull();
  });
});

describe("Spinner", () => {
  it("renders with default and custom label", () => {
    const { rerender } = render(<Spinner />);
    expect(screen.getByLabelText("Loading…")).toBeInTheDocument();
    rerender(<Spinner label="Wait…" />);
    expect(screen.getByLabelText("Wait…")).toBeInTheDocument();
  });
});
