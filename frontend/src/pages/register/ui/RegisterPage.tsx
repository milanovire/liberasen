import { Header } from "../../../widgets/header/ui/Header";
import { Footer } from "../../../widgets/footer/ui/Footer";
import { RegisterForm } from "../../../features/auth/ui/RegisterForm";
import "./AuthPage.scss";

export const RegisterPage = () => (
  <>
    <Header />
    <main className="page auth-page">
      <div className="auth-page__card auth-page__card--wide">
        <span className="auth-page__eyebrow">Join Liberasen</span>
        <h1 className="auth-page__title">Create your account</h1>
        <p className="auth-page__subtitle">
          Sign up to book hotels and manage all your trips in one place.
        </p>
        <RegisterForm />
      </div>
    </main>
    <Footer />
  </>
);
