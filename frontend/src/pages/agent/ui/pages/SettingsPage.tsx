import { useAuth } from "../../../../features/auth/model/AuthContext";
import { ProfileForm } from "../../../../features/profile/ui/ProfileForm";
import { useQuickAccess } from "../../model/useQuickAccess";
import { Button } from "../../../../shared/ui/Button";
import { AdminCard, AdminPageHeader } from "../../../admin/ui/components/AdminUI";

export const AgentSettingsPage = () => {
  const { user } = useAuth();
  const nav = useQuickAccess(user?.id);

  return (
    <>
      <AdminPageHeader
        title="Profile & Settings"
        description="Manage your personal information and panel preferences."
      />

      <AdminCard>
        <ProfileForm />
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
