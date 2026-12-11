import { useState, type FormEvent } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../model/AuthContext";
import { Button } from "../../../shared/ui/Button";
import { Input } from "../../../shared/ui/Input";
import { errorMessage } from "../../../shared/lib/error";
import { isValidPhone, PHONE_HINT } from "../../../shared/lib/phone";
import "./AuthForm.scss";

interface FieldErrors {
  firstName?: string;
  lastName?: string;
  email?: string;
  phone?: string;
  password?: string;
}

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export const RegisterForm = () => {
  const { register, isLoading } = useAuth();
  const navigate = useNavigate();

  const [form, setForm] = useState({
    firstName: "",
    lastName: "",
    email: "",
    phone: "",
    password: "",
  });
  const [errors, setErrors] = useState<FieldErrors>({});
  const [formError, setFormError] = useState<string | null>(null);

  const set = (key: keyof typeof form) => (e: { target: { value: string } }) =>
    setForm((prev) => ({ ...prev, [key]: e.target.value }));

  const validate = (): boolean => {
    const next: FieldErrors = {};
    if (!form.firstName.trim()) next.firstName = "First name is required";
    if (!form.lastName.trim()) next.lastName = "Last name is required";
    if (!form.email.trim()) next.email = "Email is required";
    else if (!EMAIL_RE.test(form.email)) next.email = "Enter a valid email address";
    if (!form.phone.trim()) next.phone = "Phone number is required";
    else if (!isValidPhone(form.phone)) next.phone = `Invalid phone number. ${PHONE_HINT}`;
    if (!form.password) next.password = "Password is required";
    else if (form.password.length < 6) next.password = "Password must be at least 6 characters";
    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setFormError(null);
    if (!validate()) return;
    try {
      await register({
        firstName: form.firstName.trim(),
        lastName: form.lastName.trim(),
        email: form.email.trim(),
        phone: form.phone.trim(),
        password: form.password,
      });
      navigate("/profile", { replace: true });
    } catch (err) {
      setFormError(errorMessage(err));
    }
  };

  return (
    <form className="auth-form" onSubmit={onSubmit} noValidate>
      {formError && <div className="auth-form__error">{formError}</div>}

      <div className="auth-form__grid">
        <Input
          label="First name"
          autoComplete="given-name"
          placeholder="Jane"
          value={form.firstName}
          error={errors.firstName}
          onChange={set("firstName")}
        />
        <Input
          label="Last name"
          autoComplete="family-name"
          placeholder="Doe"
          value={form.lastName}
          error={errors.lastName}
          onChange={set("lastName")}
        />
      </div>

      <Input
        label="Email"
        type="email"
        autoComplete="email"
        placeholder="you@example.com"
        value={form.email}
        error={errors.email}
        onChange={set("email")}
      />
      <Input
        label="Phone"
        type="tel"
        autoComplete="tel"
        placeholder="+15551234567"
        value={form.phone}
        error={errors.phone}
        hint={PHONE_HINT}
        onChange={set("phone")}
      />
      <Input
        label="Password"
        type="password"
        autoComplete="new-password"
        placeholder="At least 6 characters"
        value={form.password}
        error={errors.password}
        onChange={set("password")}
      />

      <Button type="submit" size="lg" loading={isLoading} disabled={isLoading}>
        Create Account
      </Button>

      <p className="auth-form__switch">
        Already have an account? <Link to="/login">Sign In</Link>
      </p>
    </form>
  );
};
