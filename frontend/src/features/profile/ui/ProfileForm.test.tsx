import { describe, expect, it, vi, beforeEach } from "vitest";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import { ProfileForm } from "./ProfileForm";
import { userApiClient } from "../../../entities/user/api/userApi";

const authState = vi.hoisted(() => ({
  user: { id: 5, email: "u@x.com", firstName: "U", lastName: "Ser", role: "USER", travelAgentId: null },
  refreshProfile: vi.fn(),
}));

vi.mock("../../auth/model/AuthContext", () => ({
  useAuth: () => authState,
}));

vi.mock("../../../entities/user/api/userApi", () => ({
  userApiClient: {
    getProfile: vi.fn(),
    updateProfile: vi.fn(),
    uploadAvatar: vi.fn(),
    deleteAvatar: vi.fn(),
  },
}));

const getProfileMock = vi.mocked(userApiClient.getProfile);
const updateMock = vi.mocked(userApiClient.updateProfile);
const uploadMock = vi.mocked(userApiClient.uploadAvatar);
const deleteAvatarMock = vi.mocked(userApiClient.deleteAvatar);

const profile = {
  id: 5,
  email: "u@x.com",
  firstName: "Old",
  lastName: "Name",
  phone: "+15551234567",
  role: "USER" as const,
  travelAgentId: null,
  createdAt: "2024-01-15T00:00:00Z",
};

describe("ProfileForm", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    getProfileMock.mockResolvedValue(profile as never);
    updateMock.mockResolvedValue(profile as never);
    uploadMock.mockResolvedValue(undefined as never);
    deleteAvatarMock.mockResolvedValue(undefined as never);
  });

  it("loads profile into form", async () => {
    render(<ProfileForm />);
    expect(screen.getByText("Loading profile…")).toBeInTheDocument();
    await waitFor(() => expect(screen.getByLabelText("First name")).toHaveValue("Old"));
    expect(screen.getByLabelText("Email")).toHaveValue("u@x.com");
    expect(screen.getByLabelText("Email")).toBeDisabled();
    expect(screen.getByText(/Member since/)).toBeInTheDocument();
  });

  it("shows error when profile load fails", async () => {
    getProfileMock.mockRejectedValue(new Error("load fail"));
    render(<ProfileForm />);
    expect(await screen.findByText("load fail")).toBeInTheDocument();
  });

  it("saves profile and shows success", async () => {
    render(<ProfileForm />);
    await waitFor(() => screen.getByLabelText("First name"));
    fireEvent.change(screen.getByLabelText("First name"), { target: { value: "New" } });
    fireEvent.click(screen.getByRole("button", { name: "Save Changes" }));
    await waitFor(() =>
      expect(updateMock).toHaveBeenCalledWith({ firstName: "New", lastName: "Name", phone: "+15551234567" }),
    );
    expect(authState.refreshProfile).toHaveBeenCalled();
    expect(await screen.findByText("Profile updated successfully.")).toBeInTheDocument();
  });

  it("rejects invalid phone", async () => {
    render(<ProfileForm />);
    await waitFor(() => screen.getByLabelText("Phone"));
    fireEvent.change(screen.getByLabelText("Phone"), { target: { value: "abc" } });
    fireEvent.click(screen.getByRole("button", { name: "Save Changes" }));
    expect(await screen.findByText(/Invalid phone number/)).toBeInTheDocument();
    expect(updateMock).not.toHaveBeenCalled();
  });

  it("shows error when update fails", async () => {
    updateMock.mockRejectedValue(new Error("save fail"));
    render(<ProfileForm />);
    await waitFor(() => screen.getByLabelText("First name"));
    fireEvent.click(screen.getByRole("button", { name: "Save Changes" }));
    expect(await screen.findByText("save fail")).toBeInTheDocument();
  });

  it("uploads and removes avatar", async () => {
    render(<ProfileForm />);
    await waitFor(() => screen.getByLabelText("First name"));

    const fileInput = document.querySelector('input[type="file"]') as HTMLInputElement;
    const file = new File(["img"], "a.png", { type: "image/png" });
    fireEvent.change(fileInput, { target: { files: [file] } });
    await waitFor(() => expect(uploadMock).toHaveBeenCalledWith(file));

    fireEvent.click(screen.getByRole("button", { name: "Remove" }));
    await waitFor(() => expect(deleteAvatarMock).toHaveBeenCalled());
  });

  it("shows avatar upload error", async () => {
    uploadMock.mockRejectedValue(new Error("upload fail"));
    render(<ProfileForm />);
    await waitFor(() => screen.getByLabelText("First name"));
    const fileInput = document.querySelector('input[type="file"]') as HTMLInputElement;
    fireEvent.change(fileInput, { target: { files: [new File(["x"], "a.png")] } });
    expect(await screen.findByText("upload fail")).toBeInTheDocument();
  });
});
