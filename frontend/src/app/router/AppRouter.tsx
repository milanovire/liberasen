import { BrowserRouter, Route, Routes, useLocation } from "react-router-dom";
import { AuthProvider } from "../../features/auth/model/AuthContext";
import { RequireAuth, RequireAdmin, RequireManager, RequireAgent, GuestOnly } from "./RequireAuth";
import { HomePage } from "../../pages/home/ui/HomePage";
import { DestinationsPage } from "../../pages/destinations/ui/DestinationsPage";
import { HotelsPage } from "../../pages/hotels/ui/HotelsPage";
import { HotelDetailsPage } from "../../pages/hotel/ui/HotelDetailsPage";
import { AboutPage } from "../../pages/about/ui/AboutPage";
import { LoginPage } from "../../pages/login/ui/LoginPage";
import { RegisterPage } from "../../pages/register/ui/RegisterPage";
import { ForgotPasswordPage } from "../../pages/forgot-password/ui/ForgotPasswordPage";
import { ProfilePage } from "../../pages/profile/ui/ProfilePage";
import { BookingsPage } from "../../pages/bookings/ui/BookingsPage";
import { NotificationsPage } from "../../pages/notifications/ui/NotificationsPage";
import { AdminLayout } from "../../pages/admin/ui/AdminLayout";
import { AdminDashboardPage } from "../../pages/admin/ui/pages/DashboardPage";
import { AdminUsersPage } from "../../pages/admin/ui/pages/UsersPage";
import { AdminHotelsPage } from "../../pages/admin/ui/pages/HotelsPage";
import { AdminOrdersPage } from "../../pages/admin/ui/pages/OrdersPage";
import { AdminTravelAgentsPage } from "../../pages/admin/ui/pages/TravelAgentsPage";
import { AdminNotificationsPage } from "../../pages/admin/ui/pages/NotificationsPage";
import { AdminAnalyticsPage } from "../../pages/admin/ui/pages/AnalyticsPage";
import { AdminSecurityLogsPage } from "../../pages/admin/ui/pages/SecurityLogsPage";
import { ManagerLayout } from "../../pages/manager/ui/ManagerLayout";
import { ManagerDashboardPage } from "../../pages/manager/ui/pages/DashboardPage";
import { ManagerHotelsPage } from "../../pages/manager/ui/pages/HotelsPage";
import { ManagerRoomsPage } from "../../pages/manager/ui/pages/RoomsPage";
import { ManagerBookingsPage } from "../../pages/manager/ui/pages/BookingsPage";
import { ManagerGuestsPage } from "../../pages/manager/ui/pages/GuestsPage";
import { ManagerAnalyticsPage } from "../../pages/manager/ui/pages/AnalyticsPage";
import { ManagerSettingsPage } from "../../pages/manager/ui/pages/SettingsPage";
import { AgentLayout } from "../../pages/agent/ui/AgentLayout";
import { AgentDashboardPage } from "../../pages/agent/ui/pages/DashboardPage";
import { AgentClientsPage } from "../../pages/agent/ui/pages/ClientsPage";
import { AgentClientDetailsPage } from "../../pages/agent/ui/pages/ClientDetailsPage";
import { AgentBookingsPage } from "../../pages/agent/ui/pages/BookingsPage";
import { AgentExploreHotelsPage } from "../../pages/agent/ui/pages/ExploreHotelsPage";
import { AgentOrdersPage } from "../../pages/agent/ui/pages/OrdersPage";
import { AgentAnalyticsPage } from "../../pages/agent/ui/pages/AnalyticsPage";
import { AgentSettingsPage } from "../../pages/agent/ui/pages/SettingsPage";
import { EmptyState } from "../../shared/ui/EmptyState";
import { Link } from "react-router-dom";
import { useEffect } from "react";

const NotFoundPage = () => (
  <main className="page" style={{ padding: "120px 24px" }}>
    <EmptyState
      title="Page not found"
      description="The page you are looking for does not exist."
      action={
        <Link to="/" className="btn btn--primary btn--md">
          Back to Home
        </Link>
      }
    />
  </main>
);

const ScrollToTop = () => {
  const { pathname } = useLocation();

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);

  return null;
};

export const AppRouter = () => (
  <BrowserRouter>
    <ScrollToTop />
    <AuthProvider>
      <Routes>
        <Route path="/" element={<HomePage />} />
        <Route path="/destinations" element={<DestinationsPage />} />
        <Route path="/hotels" element={<HotelsPage />} />
        <Route path="/hotels/:id" element={<HotelDetailsPage />} />
        <Route path="/about" element={<AboutPage />} />
        <Route
          path="/login"
          element={
            <GuestOnly>
              <LoginPage />
            </GuestOnly>
          }
        />
        <Route
          path="/register"
          element={
            <GuestOnly>
              <RegisterPage />
            </GuestOnly>
          }
        />
        <Route
          path="/forgot-password"
          element={
            <GuestOnly>
              <ForgotPasswordPage />
            </GuestOnly>
          }
        />
        <Route
          path="/profile"
          element={
            <RequireAuth>
              <ProfilePage />
            </RequireAuth>
          }
        />
        <Route
          path="/bookings"
          element={
            <RequireAuth>
              <BookingsPage />
            </RequireAuth>
          }
        />
        <Route
          path="/notifications"
          element={
            <RequireAuth>
              <NotificationsPage />
            </RequireAuth>
          }
        />
        <Route
          path="/admin"
          element={
            <RequireAdmin>
              <AdminLayout />
            </RequireAdmin>
          }
        >
          <Route index element={<AdminDashboardPage />} />
          <Route path="users" element={<AdminUsersPage />} />
          <Route path="hotels" element={<AdminHotelsPage />} />
          <Route path="orders" element={<AdminOrdersPage />} />
          <Route path="travel-agents" element={<AdminTravelAgentsPage />} />
          <Route path="notifications" element={<AdminNotificationsPage />} />
          <Route path="analytics" element={<AdminAnalyticsPage />} />
          <Route path="security-logs" element={<AdminSecurityLogsPage />} />
        </Route>
        <Route
          path="/manager"
          element={
            <RequireManager>
              <ManagerLayout />
            </RequireManager>
          }
        >
          <Route index element={<ManagerDashboardPage />} />
          <Route path="hotels" element={<ManagerHotelsPage />} />
          <Route path="rooms" element={<ManagerRoomsPage />} />
          <Route path="bookings" element={<ManagerBookingsPage />} />
          <Route path="guests" element={<ManagerGuestsPage />} />
          <Route path="analytics" element={<ManagerAnalyticsPage />} />
          <Route path="settings" element={<ManagerSettingsPage />} />
        </Route>
        <Route
          path="/agent"
          element={
            <RequireAgent>
              <AgentLayout />
            </RequireAgent>
          }
        >
          <Route index element={<AgentDashboardPage />} />
          <Route path="clients" element={<AgentClientsPage />} />
          <Route path="clients/:id" element={<AgentClientDetailsPage />} />
          <Route path="bookings" element={<AgentBookingsPage />} />
          <Route path="explore" element={<AgentExploreHotelsPage />} />
          <Route path="orders" element={<AgentOrdersPage />} />
          <Route path="analytics" element={<AgentAnalyticsPage />} />
          <Route path="settings" element={<AgentSettingsPage />} />
        </Route>
        <Route path="*" element={<NotFoundPage />} />
      </Routes>
    </AuthProvider>
  </BrowserRouter>
);
