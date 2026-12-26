import { useEffect, useState, type FormEvent } from "react";
import { userApiClient } from "../../../../entities/user/api/userApi";
import type { AdminUser, RegisterClientPayload } from "../../../../entities/user/model/types";
import { errorMessage } from "../../../../shared/lib/error";
import { isValidPhone, PHONE_HINT } from "../../../../shared/lib/phone";
import { Button } from "../../../../shared/ui/Button";
import { Input } from "../../../../shared/ui/Input";
import { Modal } from "../../../../shared/ui/Modal";

const emptyForm: RegisterClientPayload = {
  firstName: "",
  lastName: "",
  email: "",
  phone: "",
  country: "",
};

interface RegisterClientModalProps {
  open: boolean;
  onClose: () => void;
  onCreated?: (client: AdminUser) => void;
}

export const RegisterClientModal = ({ open, onClose, onCreated }: RegisterClientModalProps) => {
  const [form, setForm] = useState<RegisterClientPayload>(emptyForm);
  const [formError, setFormError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (open) {
      setForm(emptyForm);
      setFormError(null);
    }
  }, [open]);

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const phone = form.phone.trim();
    if (phone && !isValidPhone(phone)) {
      setFormError(`Invalid phone number. ${PHONE_HINT}`);
      return;
    }
    setSaving(true);
    setFormError(null);
    try {
      const created = await userApiClient.registerClientByAgent({
        ...form,
        firstName: form.firstName.trim(),
        lastName: form.lastName.trim(),
        email: form.email.trim(),
        phone,
      });
      onClose();
      onCreated?.(created);
    } catch (err) {
      setFormError(errorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal open={open} onClose={onClose} title="Register client">
      <form onSubmit={(e) => void onSubmit(e)}>
        {formError && (
          <div className="admin-error-text" style={{ marginBottom: 12 }}>
            {formError}
          </div>
        )}
        <div className="admin-form-grid">
          <Input
            label="First name"
            value={form.firstName}
            onChange={(e) => setForm((p) => ({ ...p, firstName: e.target.value }))}
            required
          />
          <Input
            label="Last name"
            value={form.lastName}
            onChange={(e) => setForm((p) => ({ ...p, lastName: e.target.value }))}
            required
          />
        </div>
        <Input
          label="Email"
          type="email"
          value={form.email}
          onChange={(e) => setForm((p) => ({ ...p, email: e.target.value }))}
          required
        />
        <Input
          label="Phone"
          type="tel"
          placeholder="+15551234567"
          hint={PHONE_HINT}
          value={form.phone}
          onChange={(e) => setForm((p) => ({ ...p, phone: e.target.value }))}
          required
        />
        <Input
          label="Country"
          placeholder="e.g. United States"
          value={form.country ?? ""}
          onChange={(e) => setForm((p) => ({ ...p, country: e.target.value }))}
        />
        <p className="admin-muted" style={{ marginTop: -6 }}>
          The client will receive an activation email with a code to set their own password.
        </p>
        <div style={{ display: "flex", gap: 10, justifyContent: "flex-end", marginTop: 18 }}>
          <Button type="button" variant="ghost" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" loading={saving}>
            Register
          </Button>
        </div>
      </form>
    </Modal>
  );
};
