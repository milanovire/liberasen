import { useState, type FormEvent } from "react";
import { useAuth } from "../../../../features/auth/model/AuthContext";
import { ProfileForm } from "../../../../features/profile/ui/ProfileForm";
import { userApiClient } from "../../../../entities/user/api/userApi";
import { useQuickAccess } from "../../model/useQuickAccess";
import { errorMessage } from "../../../../shared/lib/error";
import { Button } from "../../../../shared/ui/Button";
import { Input } from "../../../../shared/ui/Input";
import { AdminCard, AdminPageHeader } from "../../../admin/ui/components/AdminUI";

const PasswordSettings = () => {
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setSaved(false);
    if (newPassword.length < 8) {
      setError("New password must be at least 8 characters.");
      return;
    }
    if (newPassword !== confirmPassword) {
      setError("New passwords do not match.");
      return;
    }
    setSaving(true);
    try {
      await userApiClient.changePassword(currentPassword, newPassword);
      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
      setSaved(true);
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={(e) => void onSubmit(e)}>
      {error && <div className="admin-error-text" style={{ marginBottom: 12 }}>{error}</div>}
      {saved && <div className="profile-form__success">Password updated successfully.</div>}
      <div className="admin-form-grid">
        <Input label="Current password" type="password" value={currentPassword} onChange={(e) => setCurrentPassword(e.target.value)} required />
        <Input label="New password" type="password" value={newPassword} onChange={(e) => setNewPassword(e.target.value)} required />
        <Input label="Confirm new password" type="password" value={confirmPassword} onChange={(e) => setConfirmPassword(e.target.value)} required />
      </div>
      <div style={{ display: "flex", justifyContent: "flex-end", marginTop: 14 }}>
        <Button type="submit" loading={saving} disabled={saving}>Update password</Button>
      </div>
    </form>
  );
};

export const AgentSettingsPage = () => {
  const { user, logout } = useAuth();
  const nav = useQuickAccess(user?.id);

  return (
    <>
      <AdminPageHeader
        title="Profile & Settings"
        description="Manage your personal information, security and panel preferences."
      />

      <AdminCard>
        <ProfileForm />
      </AdminCard>

      <AdminCard>
        <h3 className="admin-card__title">Security</h3>
        <PasswordSettings />
      </AdminCard>

      <AdminCard>
        <h3 className="admin-card__title">Session</h3>
        <p className="admin-muted" style={{ marginBottom: 14 }}>
          Sign out of the Travel Agent panel on this device.
        </p>
        <Button variant="secondary" onClick={logout}>Log out</Button>
      </AdminCard>

      <AdminCard>
        <h3 className="admin-card__title">Navigation preferences</h3>
        <p className="admin-muted" style={{ marginBottom: 14 }}>
          Quick Access currently shows:{" "}
          {nav.quickSections.map((s) => s.label).join(", ") || "none"}.
        </p>
        <Button variant="secondary" size="sm" onClick={nav.resetToDefault}>
          Reset Quick Access to recommended
        </Button>
      </AdminCard>
    </>
  );
};
