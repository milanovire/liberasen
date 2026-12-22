import { useEffect, useRef, useState, type FormEvent } from "react";
import { useAuth } from "../../auth/model/AuthContext";
import { userApiClient } from "../../../entities/user/api/userApi";
import { Avatar } from "../../../shared/ui/Avatar";
import { Button } from "../../../shared/ui/Button";
import { Input } from "../../../shared/ui/Input";
import { Spinner } from "../../../shared/ui/Spinner";
import { Badge } from "../../../shared/ui/Badge";
import { errorMessage } from "../../../shared/lib/error";
import { formatDate } from "../../../shared/lib/format";
import { isValidPhone, PHONE_HINT } from "../../../shared/lib/phone";
import "./ProfileForm.scss";

export const ProfileForm = () => {
  const { user, refreshProfile } = useAuth();
  const [form, setForm] = useState({ firstName: "", lastName: "", phone: "" });
  const [createdAt, setCreatedAt] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [phoneError, setPhoneError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);
  const [avatarVersion, setAvatarVersion] = useState(() => Date.now());
  const [avatarBusy, setAvatarBusy] = useState(false);
  const [avatarPreview, setAvatarPreview] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    let cancelled = false;
    userApiClient
      .getProfile()
      .then((profile) => {
        if (cancelled) return;
        setForm({
          firstName: profile.firstName ?? "",
          lastName: profile.lastName ?? "",
          phone: profile.phone ?? "",
        });
        setCreatedAt(profile.createdAt);
      })
      .catch((err) => !cancelled && setError(errorMessage(err)))
      .finally(() => !cancelled && setLoading(false));
    return () => {
      cancelled = true;
    };
  }, [user?.id]);

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError(null);
    setSaved(false);
    const phone = form.phone.trim();
    if (phone && !isValidPhone(phone)) {
      setPhoneError(`Invalid phone number. ${PHONE_HINT}`);
      setSaving(false);
      return;
    }
    setPhoneError(null);
    try {
      await userApiClient.updateProfile({
        firstName: form.firstName.trim(),
        lastName: form.lastName.trim(),
        phone,
      });
      await refreshProfile();
      setSaved(true);
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  const onAvatarFile = async (file: File | undefined) => {
    if (!file) return;
    const previewUrl = URL.createObjectURL(file);
    setAvatarPreview(previewUrl);
    setAvatarBusy(true);
    setError(null);
    try {
      await userApiClient.uploadAvatar(file);
      setAvatarVersion(Date.now());
      await refreshProfile();
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      URL.revokeObjectURL(previewUrl);
      setAvatarPreview(null);
      setAvatarBusy(false);
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  };

  const onAvatarRemove = async () => {
    setAvatarBusy(true);
    setError(null);
    try {
      await userApiClient.deleteAvatar();
      setAvatarVersion(Date.now());
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setAvatarBusy(false);
    }
  };

  if (loading) return <Spinner label="Loading profile…" />;

  return (
    <form className="profile-form" onSubmit={onSubmit}>
      {error && <div className="profile-form__error">{error}</div>}
      {saved && <div className="profile-form__success">Profile updated successfully.</div>}

      <div className="profile-form__avatar">
        <Avatar userId={user?.id} size={88} cacheKey={avatarVersion} src={avatarPreview} />
        <div className="profile-form__avatar-actions">
          <input
            ref={fileInputRef}
            type="file"
            accept="image/jpeg,image/png,image/webp,image/gif"
            hidden
            onChange={(e) => void onAvatarFile(e.target.files?.[0])}
          />
          <Button
            type="button"
            variant="secondary"
            size="sm"
            loading={avatarBusy}
            onClick={() => fileInputRef.current?.click()}
          >
            Change photo
          </Button>
          <Button
            type="button"
            variant="ghost"
            size="sm"
            loading={avatarBusy}
            onClick={() => void onAvatarRemove()}
          >
            Remove
          </Button>
          <span className="profile-form__avatar-hint">JPG, PNG, WEBP or GIF up to 2 MB</span>
        </div>
      </div>

      <div className="profile-form__grid">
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

      <Input label="Email" type="email" value={user?.email ?? ""} disabled />
      <Input
        label="Phone"
        type="tel"
        placeholder="+15551234567"
        hint={PHONE_HINT}
        value={form.phone}
        error={phoneError ?? undefined}
        onChange={(e) => {
          setPhoneError(null);
          setForm((p) => ({ ...p, phone: e.target.value }));
        }}
      />

      <div className="profile-form__meta">
        <span>
          Member since <strong>{createdAt ? formatDate(createdAt) : "—"}</strong>
        </span>
        <Badge tone="blue">{user?.role ?? "USER"}</Badge>
      </div>

      <div className="profile-form__actions">
        <Button type="submit" loading={saving} disabled={saving}>
          Save Changes
        </Button>
      </div>
    </form>
  );
};
