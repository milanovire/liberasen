import { ProfileForm } from "../../../../features/profile/ui/ProfileForm";
import {
  AdminCard,
  AdminPageHeader,
} from "../../../admin/ui/components/AdminUI";

export const ManagerSettingsPage = () => (
  <>
    <AdminPageHeader
      title="Profile & Settings"
      description="Manage your personal information, contact details and profile photo."
    />
    <AdminCard>
      <ProfileForm />
    </AdminCard>
  </>
);
