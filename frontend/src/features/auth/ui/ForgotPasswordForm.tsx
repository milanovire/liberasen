import { useState, type FormEvent } from "react";
import { Link } from "react-router-dom";
import { authApi } from "../../../entities/user/api/userApi";
import { Button } from "../../../shared/ui/Button";
import { Input } from "../../../shared/ui/Input";
import { errorMessage } from "../../../shared/lib/error";
import "./AuthForm.scss";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

type Step = "email" | "reset" | "done";

export const ForgotPasswordForm = () => {
  const [step, setStep] = useState<Step>("email");
  const [email, setEmail] = useState("");
  const [code, setCode] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  const onSendCode = async (e: FormEvent) => {
    e.preventDefault();
    setFormError(null);
    const trimmed = email.trim();
    if (!trimmed) {
      setErrors({ email: "Email is required" });
      return;
    }
    if (!EMAIL_RE.test(trimmed)) {
      setErrors({ email: "Enter a valid email address" });
      return;
    }
    setErrors({});
    setIsLoading(true);
    try {
      await authApi.forgotPassword(trimmed);
      setEmail(trimmed);
      setStep("reset");
    } catch (err) {
      setFormError(errorMessage(err));
    } finally {
      setIsLoading(false);
    }
  };

  const onReset = async (e: FormEvent) => {
    e.preventDefault();
    setFormError(null);
    const next: Record<string, string> = {};
    if (!code.trim()) next.code = "Verification code is required";
    if (!newPassword) next.newPassword = "New password is required";
    else if (newPassword.length < 6) next.newPassword = "Password must be at least 6 characters";
    if (newPassword !== confirmPassword) next.confirmPassword = "Passwords do not match";
    setErrors(next);
    if (Object.keys(next).length > 0) return;

    setIsLoading(true);
    try {
      await authApi.resetPassword({ email, code: code.trim(), newPassword });
      setStep("done");
    } catch (err) {
      setFormError(errorMessage(err));
    } finally {
      setIsLoading(false);
    }
  };

  if (step === "done") {
    return (
      <div className="auth-form">
        <div className="auth-form__success">
          Your password has been reset. You can now sign in with your new password.
        </div>
        <Link to="/login" className="btn btn--primary btn--lg" style={{ width: "100%", textAlign: "center" }}>
          Back to Sign In
        </Link>
      </div>
    );
  }

  if (step === "reset") {
    return (
      <form className="auth-form" onSubmit={onReset} noValidate>
        {formError && <div className="auth-form__error">{formError}</div>}
        <p className="auth-form__hint">
          We sent a 6-digit verification code to <strong>{email}</strong>. Enter it below to set a new
          password. Your email address cannot be changed.
        </p>
        <Input
          label="Verification code"
          inputMode="numeric"
          placeholder="123456"
          value={code}
          error={errors.code}
          onChange={(e) => setCode(e.target.value.replace(/\D/g, "").slice(0, 6))}
        />
        <Input
          label="New password"
          type="password"
          autoComplete="new-password"
          placeholder="At least 6 characters"
          value={newPassword}
          error={errors.newPassword}
          onChange={(e) => setNewPassword(e.target.value)}
        />
        <Input
          label="Confirm new password"
          type="password"
          autoComplete="new-password"
          placeholder="Repeat new password"
          value={confirmPassword}
          error={errors.confirmPassword}
          onChange={(e) => setConfirmPassword(e.target.value)}
        />
        <Button type="submit" size="lg" loading={isLoading} disabled={isLoading}>
          Reset Password
        </Button>
        <p className="auth-form__switch">
          Didn't get the code?{" "}
          <button type="button" className="auth-form__link" onClick={() => setStep("email")}>
            Resend
          </button>
        </p>
      </form>
    );
  }

  return (
    <form className="auth-form" onSubmit={onSendCode} noValidate>
      {formError && <div className="auth-form__error">{formError}</div>}
      <p className="auth-form__hint">
        Enter your account email and we'll send you a verification code to reset your password.
      </p>
      <Input
        label="Email"
        type="email"
        autoComplete="email"
        placeholder="you@example.com"
        value={email}
        error={errors.email}
        onChange={(e) => setEmail(e.target.value)}
      />
      <Button type="submit" size="lg" loading={isLoading} disabled={isLoading}>
        Send verification code
      </Button>
      <p className="auth-form__switch">
        Remembered your password? <Link to="/login">Sign In</Link>
      </p>
    </form>
  );
};
