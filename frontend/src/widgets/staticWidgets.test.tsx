import { describe, expect, it } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { Footer } from "./footer/ui/Footer";
import { AdventureCta } from "./cta/ui/AdventureCta";
import { Motivation } from "./motivation/ui/Motivation";
import { WhyChoose } from "./why-choose/ui/WhyChoose";
import { Hero } from "./hero/ui/Hero";

const withRouter = (ui: React.ReactElement) =>
  render(<MemoryRouter>{ui}</MemoryRouter>);

describe("Footer", () => {
  it("renders brand, columns and links", () => {
    withRouter(<Footer />);
    expect(screen.getAllByText("Liberasen").length).toBeGreaterThan(0);
    expect(screen.getByText("Explore")).toBeInTheDocument();
    expect(screen.getByText("Account")).toBeInTheDocument();
    expect(screen.getByText("Company")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "My Bookings" })).toHaveAttribute("href", "/bookings");
    expect(screen.getByText(/All rights reserved/)).toBeInTheDocument();
  });
});

describe("AdventureCta", () => {
  it("renders title and links", () => {
    withRouter(<AdventureCta />);
    expect(screen.getByText(/Ready to/)).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /Start Exploring/ })).toHaveAttribute("href", "/destinations");
    expect(screen.getByRole("link", { name: "Browse Hotels" })).toHaveAttribute("href", "/hotels");
  });
});

describe("Motivation", () => {
  it("renders text and highlight", () => {
    const { container } = render(<Motivation text="Find your perfect stay" highlight="perfect stay" />);
    expect(screen.getByLabelText("Find your perfect stay")).toBeInTheDocument();
    expect(container.querySelector(".motivation__accent")).toHaveTextContent("perfect stay");
    fireEvent.scroll(window);
    expect(container.querySelector(".motivation__fill")).toBeInTheDocument();
  });

  it("renders without highlight", () => {
    const { container } = render(<Motivation text="Plain text" />);
    expect(container.querySelector(".motivation__accent")).toHaveTextContent("");
    expect(container.querySelector(".motivation__fill")).toHaveTextContent("Plain text");
    fireEvent.scroll(window);
  });
});

describe("WhyChoose", () => {
  it("renders all features", () => {
    render(<WhyChoose />);
    expect(screen.getByText(/Why Choose/)).toBeInTheDocument();
    for (const t of ["Best Price Guarantee", "Secure Booking", "Verified Reviews", "24/7 Support", "Global Coverage", "Instant Confirmation"]) {
      expect(screen.getByText(t)).toBeInTheDocument();
    }
  });
});

describe("Hero", () => {
  it("renders title, actions and ring icons", () => {
    withRouter(<Hero />);
    expect(screen.getByText("YOUR JOURNEY STARTS HERE")).toBeInTheDocument();
    expect(screen.getByText(/Discover the World/)).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /Start Exploring/ })).toHaveAttribute("href", "/destinations");
    expect(screen.getByRole("link", { name: "Browse Hotels" })).toHaveAttribute("href", "/hotels");
    expect(screen.getByRole("link", { name: "Get Started" })).toHaveAttribute("href", "/register");
    expect(screen.getByRole("link", { name: "My Bookings" })).toHaveAttribute("href", "/bookings");
    expect(document.querySelectorAll(".hero__icon")).toHaveLength(8);
    expect(document.querySelectorAll(".hero__particle")).toHaveLength(12);
  });
});
