import { Header } from "../../../widgets/header/ui/Header";
import { Footer } from "../../../widgets/footer/ui/Footer";
import { LoginForm } from "../../../features/auth/ui/LoginForm";
import "./AuthPage.scss";

export const LoginPage = () => (
  <>
    <Header />
    <main className="page auth-page">
      <div className="auth-page__card">
        <span className="auth-page__eyebrow">Welcome back</span>
        <h1 className="auth-page__title">Sign In</h1>
        <p className="auth-page__subtitle">
          Sign in to manage your bookings and plan your next trip.
        </p>
        <LoginForm />
      </div>
    </main>
    <Footer />
  </>
);
