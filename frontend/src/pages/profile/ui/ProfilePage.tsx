import { Header } from "../../../widgets/header/ui/Header";
import { Footer } from "../../../widgets/footer/ui/Footer";
import { ProfileForm } from "../../../features/profile/ui/ProfileForm";
import { AgentLinkRequests } from "../../../features/profile/ui/AgentLinkRequests";
import { useAuth } from "../../../features/auth/model/AuthContext";
import { SectionHeading } from "../../../shared/ui/SectionHeading";
import "./ProfilePage.scss";

export const ProfilePage = () => {
  const { user } = useAuth();

  return (
    <>
      <Header />
      <main className="page profile-page">
        <SectionHeading
          title={`Hello, ${user?.firstName ?? "Traveler"}`}
          description="Manage your personal information and account details."
        />
        <AgentLinkRequests />
        <ProfileForm />
      </main>
      <Footer />
    </>
  );
};
