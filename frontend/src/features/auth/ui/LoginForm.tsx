import { useState, type FormEvent } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../model/AuthContext";
import { Button } from "../../../shared/ui/Button";
import { Input } from "../../../shared/ui/Input";
import { errorMessage } from "../../../shared/lib/error";
import { readStoredAuth } from "../../../shared/api/http";
import "./AuthForm.scss";

interface FieldErrors {
  email?: string;
  password?: string;
}

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export const LoginForm = () => {
  const { login, isLoading } = useAuth();
  const navigate = useNavigate();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [errors, setErrors] = useState<FieldErrors>({});
  const [formError, setFormError] = useState<string | null>(null);

  const validate = (): boolean => {
    const next: FieldErrors = {};
    if (!email.trim()) next.email = "Email is required";
    else if (!EMAIL_RE.test(email)) next.email = "Enter a valid email address";
    if (!password) next.password = "Password is required";
    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setFormError(null);
    if (!validate()) return;
    try {
      await login({ email: email.trim(), password });
      const role = readStoredAuth()?.user.role;
      const target =
        role === "ADMIN" ? "/admin" : role === "MANAGER"
            ? "/manager"
            : role === "TRAVEL_AGENT"
              ? "/agent"
              : "/profile";
      navigate(target, { replace: true });
    } catch (err) {
      setFormError(errorMessage(err));
    }
  };

  return (
    <form className="auth-form" onSubmit={onSubmit} noValidate>
      {formError && <div className="auth-form__error">{formError}</div>}

      <Input
        label="Email"
        type="email"
        autoComplete="email"
        placeholder="you@example.com"
        value={email}
        error={errors.email}
        onChange={(e) => setEmail(e.target.value)}
      />
      <Input
        label="Password"
        type="password"
        autoComplete="current-password"
        placeholder="••••••••"
        value={password}
        error={errors.password}
        onChange={(e) => setPassword(e.target.value)}
      />

      <Button type="submit" size="lg" loading={isLoading} disabled={isLoading}>
        Sign In
      </Button>

      <p className="auth-form__switch">
        <Link to="/forgot-password">Forgot password?</Link>
      </p>
      <p className="auth-form__switch">
        Don't have an account? <Link to="/register">Sign Up</Link>
      </p>
    </form>
  );
};
