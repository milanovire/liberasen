import { describe, expect, it, vi, beforeEach } from "vitest";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { LoginForm } from "./LoginForm";
import { RegisterForm } from "./RegisterForm";
import { ForgotPasswordForm } from "./ForgotPasswordForm";
import { authApi } from "../../../entities/user/api/userApi";

const authMocks = vi.hoisted(() => ({
  login: vi.fn(),
  register: vi.fn(),
}));

vi.mock("../model/AuthContext", () => ({
  useAuth: () => ({
    login: authMocks.login,
    register: authMocks.register,
    isLoading: false,
  }),
}));

vi.mock("../../../entities/user/api/userApi", () => ({
  authApi: {
    forgotPassword: vi.fn(),
    resetPassword: vi.fn(),
  },
}));

const forgotMock = vi.mocked(authApi.forgotPassword);
const resetMock = vi.mocked(authApi.resetPassword);

const renderWithRouter = (ui: React.ReactElement) =>
  render(<MemoryRouter>{ui}</MemoryRouter>);

describe("LoginForm", () => {
  beforeEach(() => vi.clearAllMocks());

  it("shows validation errors on empty submit", async () => {
    renderWithRouter(<LoginForm />);
    fireEvent.click(screen.getByRole("button", { name: "Sign In" }));
    expect(await screen.findByText("Email is required")).toBeInTheDocument();
    expect(screen.getByText("Password is required")).toBeInTheDocument();
    expect(authMocks.login).not.toHaveBeenCalled();
  });

  it("validates email format", async () => {
    renderWithRouter(<LoginForm />);
    fireEvent.change(screen.getByLabelText("Email"), { target: { value: "bad" } });
    fireEvent.change(screen.getByLabelText("Password"), { target: { value: "x" } });
    fireEvent.click(screen.getByRole("button", { name: "Sign In" }));
    expect(await screen.findByText("Enter a valid email address")).toBeInTheDocument();
  });

  it("submits valid credentials", async () => {
    authMocks.login.mockResolvedValue(undefined);
    renderWithRouter(<LoginForm />);
    fireEvent.change(screen.getByLabelText("Email"), { target: { value: "a@b.com" } });
    fireEvent.change(screen.getByLabelText("Password"), { target: { value: "secret" } });
    fireEvent.click(screen.getByRole("button", { name: "Sign In" }));
    await waitFor(() =>
      expect(authMocks.login).toHaveBeenCalledWith({ email: "a@b.com", password: "secret" }),
    );
  });

  it("shows form error on login failure", async () => {
    authMocks.login.mockRejectedValue(new Error("nope"));
    renderWithRouter(<LoginForm />);
    fireEvent.change(screen.getByLabelText("Email"), { target: { value: "a@b.com" } });
    fireEvent.change(screen.getByLabelText("Password"), { target: { value: "secret" } });
    fireEvent.click(screen.getByRole("button", { name: "Sign In" }));
    expect(await screen.findByText("nope")).toBeInTheDocument();
  });
});

describe("RegisterForm", () => {
  beforeEach(() => vi.clearAllMocks());

  const fillValid = () => {
    fireEvent.change(screen.getByLabelText("First name"), { target: { value: "Jane" } });
    fireEvent.change(screen.getByLabelText("Last name"), { target: { value: "Doe" } });
    fireEvent.change(screen.getByLabelText("Email"), { target: { value: "j@d.com" } });
    fireEvent.change(screen.getByLabelText("Phone"), { target: { value: "+15551234567" } });
    fireEvent.change(screen.getByLabelText("Password"), { target: { value: "secret1" } });
  };

  it("shows all validation errors when empty", async () => {
    renderWithRouter(<RegisterForm />);
    fireEvent.click(screen.getByRole("button", { name: "Create Account" }));
    expect(await screen.findByText("First name is required")).toBeInTheDocument();
    expect(screen.getByText("Last name is required")).toBeInTheDocument();
    expect(screen.getByText("Phone number is required")).toBeInTheDocument();
  });

  it("validates phone and password", async () => {
    renderWithRouter(<RegisterForm />);
    fireEvent.change(screen.getByLabelText("First name"), { target: { value: "J" } });
    fireEvent.change(screen.getByLabelText("Last name"), { target: { value: "D" } });
    fireEvent.change(screen.getByLabelText("Email"), { target: { value: "j@d.com" } });
    fireEvent.change(screen.getByLabelText("Phone"), { target: { value: "123" } });
    fireEvent.change(screen.getByLabelText("Password"), { target: { value: "123" } });
    fireEvent.click(screen.getByRole("button", { name: "Create Account" }));
    expect(await screen.findByText(/Invalid phone number/)).toBeInTheDocument();
    expect(screen.getByText("Password must be at least 6 characters")).toBeInTheDocument();
  });

  it("submits valid registration", async () => {
    authMocks.register.mockResolvedValue(undefined);
    renderWithRouter(<RegisterForm />);
    fillValid();
    fireEvent.click(screen.getByRole("button", { name: "Create Account" }));
    await waitFor(() =>
      expect(authMocks.register).toHaveBeenCalledWith({
        firstName: "Jane",
        lastName: "Doe",
        email: "j@d.com",
        phone: "+15551234567",
        password: "secret1",
      }),
    );
  });

  it("shows error on register failure", async () => {
    authMocks.register.mockRejectedValue(new Error("taken"));
    renderWithRouter(<RegisterForm />);
    fillValid();
    fireEvent.click(screen.getByRole("button", { name: "Create Account" }));
    expect(await screen.findByText("taken")).toBeInTheDocument();
  });
});

describe("ForgotPasswordForm", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    forgotMock.mockResolvedValue(undefined as never);
    resetMock.mockResolvedValue(undefined as never);
  });

  it("validates email then sends code", async () => {
    renderWithRouter(<ForgotPasswordForm />);
    fireEvent.click(screen.getByRole("button", { name: "Send verification code" }));
    expect(await screen.findByText("Email is required")).toBeInTheDocument();

    fireEvent.change(screen.getByLabelText("Email"), { target: { value: "bad" } });
    fireEvent.click(screen.getByRole("button", { name: "Send verification code" }));
    expect(await screen.findByText("Enter a valid email address")).toBeInTheDocument();

    fireEvent.change(screen.getByLabelText("Email"), { target: { value: "a@b.com" } });
    fireEvent.click(screen.getByRole("button", { name: "Send verification code" }));
    await waitFor(() => expect(forgotMock).toHaveBeenCalledWith("a@b.com"));
    expect(await screen.findByText(/We sent a 6-digit verification code/)).toBeInTheDocument();
  });

  it("shows error when send fails", async () => {
    forgotMock.mockRejectedValueOnce(new Error("smtp down"));
    renderWithRouter(<ForgotPasswordForm />);
    fireEvent.change(screen.getByLabelText("Email"), { target: { value: "a@b.com" } });
    fireEvent.click(screen.getByRole("button", { name: "Send verification code" }));
    expect(await screen.findByText("smtp down")).toBeInTheDocument();
  });

  it("reset step validates code/passwords and completes", async () => {
    renderWithRouter(<ForgotPasswordForm />);
    fireEvent.change(screen.getByLabelText("Email"), { target: { value: "a@b.com" } });
    fireEvent.click(screen.getByRole("button", { name: "Send verification code" }));
    await screen.findByText(/We sent a 6-digit/);

    fireEvent.click(screen.getByRole("button", { name: "Reset Password" }));
    expect(await screen.findByText("Verification code is required")).toBeInTheDocument();
    expect(screen.getByText("New password is required")).toBeInTheDocument();

    fireEvent.change(screen.getByLabelText("Verification code"), { target: { value: "12ab34" } });
    fireEvent.change(screen.getByLabelText("New password"), { target: { value: "123" } });
    fireEvent.change(screen.getByLabelText("Confirm new password"), { target: { value: "456" } });
    fireEvent.click(screen.getByRole("button", { name: "Reset Password" }));
    expect(await screen.findByText("Password must be at least 6 characters")).toBeInTheDocument();
    expect(screen.getByText("Passwords do not match")).toBeInTheDocument();

    fireEvent.change(screen.getByLabelText("New password"), { target: { value: "newpass1" } });
    fireEvent.change(screen.getByLabelText("Confirm new password"), { target: { value: "newpass1" } });
    fireEvent.click(screen.getByRole("button", { name: "Reset Password" }));
    await waitFor(() =>
      expect(resetMock).toHaveBeenCalledWith({ email: "a@b.com", code: "1234", newPassword: "newpass1" }),
    );
    expect(await screen.findByText(/password has been reset/)).toBeInTheDocument();
  });

  it("reset failure shows error; resend returns to email step", async () => {
    renderWithRouter(<ForgotPasswordForm />);
    fireEvent.change(screen.getByLabelText("Email"), { target: { value: "a@b.com" } });
    fireEvent.click(screen.getByRole("button", { name: "Send verification code" }));
    await screen.findByText(/We sent a 6-digit/);

    resetMock.mockRejectedValueOnce(new Error("bad code"));
    fireEvent.change(screen.getByLabelText("Verification code"), { target: { value: "123456" } });
    fireEvent.change(screen.getByLabelText("New password"), { target: { value: "newpass1" } });
    fireEvent.change(screen.getByLabelText("Confirm new password"), { target: { value: "newpass1" } });
    fireEvent.click(screen.getByRole("button", { name: "Reset Password" }));
    expect(await screen.findByText("bad code")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Resend" }));
    expect(await screen.findByLabelText("Email")).toBeInTheDocument();
  });
});
