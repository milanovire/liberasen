import { Header } from "../../../widgets/header/ui/Header";
import { Footer } from "../../../widgets/footer/ui/Footer";
import { ForgotPasswordForm } from "../../../features/auth/ui/ForgotPasswordForm";
import "./AuthPage.scss";

export const ForgotPasswordPage = () => (
  <>
    <Header />
    <main className="page auth-page">
      <div className="auth-page__card">
        <span className="auth-page__eyebrow">Account recovery</span>
        <h1 className="auth-page__title">Reset Password</h1>
        <p className="auth-page__subtitle">
          Verify your identity with a code sent to your email, then choose a new password.
        </p>
        <ForgotPasswordForm />
      </div>
    </main>
    <Footer />
  </>
);
