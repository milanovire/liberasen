import { BrowserRouter, Route, Routes } from "react-router-dom";
import { AuthProvider } from "../../features/auth/model/AuthContext";
import { RequireAuth, RequireAdmin, GuestOnly } from "./RequireAuth";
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
import { AdminLayout } from "../../pages/admin/ui/AdminLayout";
import { AdminDashboardPage } from "../../pages/admin/ui/pages/DashboardPage";
import { AdminUsersPage } from "../../pages/admin/ui/pages/UsersPage";
import { AdminHotelsPage } from "../../pages/admin/ui/pages/HotelsPage";
import { AdminOrdersPage } from "../../pages/admin/ui/pages/OrdersPage";
import { AdminTravelAgentsPage } from "../../pages/admin/ui/pages/TravelAgentsPage";
import { AdminNotificationsPage } from "../../pages/admin/ui/pages/NotificationsPage";
import { AdminAnalyticsPage } from "../../pages/admin/ui/pages/AnalyticsPage";
import { AdminSecurityLogsPage } from "../../pages/admin/ui/pages/SecurityLogsPage";
import { EmptyState } from "../../shared/ui/EmptyState";
import { Link } from "react-router-dom";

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

export const AppRouter = () => (
  <BrowserRouter>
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
        <Route path="*" element={<NotFoundPage />} />
      </Routes>
    </AuthProvider>
  </BrowserRouter>
);
