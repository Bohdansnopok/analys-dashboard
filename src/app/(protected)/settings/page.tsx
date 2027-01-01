/* eslint-disable @next/next/no-img-element */
"use client";

import { startTransition, useEffect, useState, type FormEvent } from "react";
import {
  useDashboardSettings,
  type DashboardSettings,
} from "@/components/dashboard-settings/dashboard-settings";
import { useAccountProfile } from "@/components/account-profile/account-profile";
import { changeAccountPassword, updateAccountProfile } from "@/app/admin/actions";
import { resizeAvatar } from "@/lib/avatar";
import "./settings.css";

type ToggleKey = "orderUpdates" | "lowInventoryAlerts" | "weeklySummary";

function SettingSwitch({
  label,
  enabled,
  onClick,
}: {
  label: string;
  enabled: boolean;
  onClick: () => void;
}) {
  return (
    <button
      className={`settings__switch${enabled ? " is-on" : ""}`}
      type="button"
      role="switch"
      aria-checked={enabled}
      aria-label={label}
      onClick={onClick}
    >
      <span />
    </button>
  );
}

export default function SettingsPage() {
  const { settings, updateSettings, persistence } = useDashboardSettings();
  const account = useAccountProfile();
  const [accountUsername, setAccountUsername] = useState(account.profile.username);
  const [accountEmail, setAccountEmail] = useState(account.profile.email ?? "");
  const [accountError, setAccountError] = useState("");
  const [draft, setDraft] = useState<DashboardSettings>({
    ...settings,
    profileName: settings.profileName || account.profile.profileName || "",
    profileAvatarDataUrl: settings.profileAvatarDataUrl || account.profile.avatarDataUrl || "",
  });
  const [saved, setSaved] = useState(false);
  const [passwordDialogOpen, setPasswordDialogOpen] = useState(false);
  const [passwordNotice, setPasswordNotice] = useState("");
  const [passwordError, setPasswordError] = useState("");
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [passwordPending, setPasswordPending] = useState(false);
  const [avatarError, setAvatarError] = useState("");

  useEffect(() => {
    startTransition(() =>
      setDraft({
        ...settings,
        profileName: settings.profileName || account.profile.profileName || "",
        profileAvatarDataUrl: settings.profileAvatarDataUrl || account.profile.avatarDataUrl || "",
      }),
    );
  }, [settings, account.profile.profileName, account.profile.avatarDataUrl]);

  function updateDraft<Key extends keyof DashboardSettings>(
    key: Key,
    value: DashboardSettings[Key],
  ) {
    setDraft((current) => ({ ...current, [key]: value }));
    setSaved(false);
  }

  async function saveSettings() {
    setAccountError("");
    if (!Number.isInteger(draft.lowInventoryThreshold) || draft.lowInventoryThreshold < 0 || draft.lowInventoryThreshold > 10000) {
      setAccountError("The low stock threshold must be a whole number from 0 to 10,000.");
      setSaved(false);
      return;
    }
    const result = await updateAccountProfile({
      username: accountUsername,
      email: accountEmail,
      profileName: draft.profileName,
      avatarDataUrl: draft.profileAvatarDataUrl,
    });
    if (!result.profile) {
      setAccountError(result.error ?? "Could not update your account profile.");
      setSaved(false);
      return;
    }
    account.setProfile(result.profile);
    const savedSuccessfully = await updateSettings({
      ...draft,
      profileEmail: result.profile.email ?? "",
      profileName: draft.profileName.trim() || result.profile.username,
    });
    setSaved(savedSuccessfully);
  }

  function toggleNotification(key: ToggleKey) {
    updateDraft(key, !draft[key]);
  }

  async function savePassword(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setPasswordError("");
    setPasswordNotice("");
    if (newPassword !== confirmPassword) {
      setPasswordError("The new passwords do not match.");
      return;
    }
    setPasswordPending(true);
    try {
      const result = await changeAccountPassword({ currentPassword, newPassword });
      if (!result.success) {
        setPasswordError(result.error ?? "Could not update your password.");
        return;
      }
      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
      setPasswordNotice("Password updated.");
    } finally {
      setPasswordPending(false);
    }
  }

  function closePasswordDialog() {
    setPasswordDialogOpen(false);
    setPasswordError("");
    setPasswordNotice("");
    setCurrentPassword("");
    setNewPassword("");
    setConfirmPassword("");
  }

  return (
    <div className="settings container">
      <section className="panel settings__profile" aria-labelledby="settings-profile-title">
        <div className="section-heading">
          <div>
            <h2 id="settings-profile-title">Profile information</h2>
            <p>Personal details associated with your account</p>
          </div>
          <label className="settings__avatar-picker">
            {draft.profileAvatarDataUrl ? (
              <img className="settings__avatar" src={draft.profileAvatarDataUrl} alt="Profile avatar" />
            ) : (
              <span className="settings__avatar" aria-hidden="true">
                {accountUsername.slice(0, 2).toUpperCase()}
              </span>
            )}
            <span>Change photo</span>
            <input
              type="file"
              accept="image/png,image/jpeg,image/webp"
              onChange={async (event) => {
                const file = event.target.files?.[0];
                if (!file) return;
                setAvatarError("");
                try {
                  const avatarDataUrl = await resizeAvatar(file);
                  updateDraft("profileAvatarDataUrl", avatarDataUrl);
                } catch (error) {
                  setAvatarError(error instanceof Error ? error.message : "Could not process this image.");
                } finally {
                  event.target.value = "";
                }
              }}
            />
          </label>
        </div>
        {avatarError && <p className="settings__error" role="alert">{avatarError}</p>}
        <div className="settings__form-grid">
          <label className="settings__field">
            <span>Full name</span>
            <input className="field" value={draft.profileName} onChange={(event) => updateDraft("profileName", event.target.value)} />
          </label>
          <label className="settings__field">
            <span>Username</span>
            <input className="field" value={accountUsername} minLength={3} maxLength={32} pattern="[A-Za-z0-9._-]{3,32}" required onChange={(event) => { setAccountUsername(event.target.value); setSaved(false); }} />
          </label>
          <label className="settings__field">
            <span>Email address</span>
            <input className="field" type="email" value={accountEmail} maxLength={254} onChange={(event) => { setAccountEmail(event.target.value); setSaved(false); }} />
          </label>
          <label className="settings__field">
            <span>Phone number</span>
            <input className="field" type="tel" value={draft.profilePhone} onChange={(event) => updateDraft("profilePhone", event.target.value)} />
          </label>
          <label className="settings__field">
            <span>Role</span>
            <input className="field" value={draft.profileRole} onChange={(event) => updateDraft("profileRole", event.target.value)} />
          </label>
        </div>
      </section>

      <section className="panel" aria-labelledby="settings-workspace-title">
        <div className="section-heading">
          <div>
            <h2 id="settings-workspace-title">Workspace</h2>
            <p>Business details and regional preferences</p>
          </div>
        </div>
        <div className="settings__form-grid">
          <label className="settings__field">
            <span>Workspace name</span>
            <input className="field" value={draft.workspaceName} onChange={(event) => updateDraft("workspaceName", event.target.value)} />
          </label>
          <label className="settings__field">
            <span>Business email</span>
            <input className="field" type="email" value={draft.workspaceEmail} onChange={(event) => updateDraft("workspaceEmail", event.target.value)} />
          </label>
          <label className="settings__field">
            <span>Currency</span>
            <select className="field" value={draft.currency} onChange={(event) => updateDraft("currency", event.target.value)}>
              <option value="USD">USD — US Dollar</option>
              <option value="EUR">EUR — Euro</option>
              <option value="GBP">GBP — British Pound</option>
              <option value="UAH">UAH — Ukrainian Hryvnia</option>
            </select>
          </label>
          <label className="settings__field">
            <span>Time zone</span>
            <select className="field" value={draft.timeZone} onChange={(event) => updateDraft("timeZone", event.target.value)}>
              <option value="America/New_York">Eastern Time (ET)</option>
              <option value="Europe/London">London (GMT)</option>
              <option value="Europe/Kyiv">Kyiv (EET)</option>
            </select>
          </label>
        </div>
      </section>

      <section className="panel" aria-labelledby="settings-notifications-title">
        <div className="section-heading">
          <div>
            <h2 id="settings-notifications-title">Notifications</h2>
            <p>Choose which updates appear in your workspace</p>
          </div>
        </div>
        <div className="settings__option-list">
          <div className="settings__option">
            <div><strong>Order updates</strong><p>Get notified when an order is placed or changed</p></div>
            <SettingSwitch label="Order updates" enabled={draft.orderUpdates} onClick={() => toggleNotification("orderUpdates")} />
          </div>
          <div className="settings__option">
            <div><strong>Low inventory alerts</strong><p>Receive an alert when a product is running low</p></div>
            <SettingSwitch label="Low inventory alerts" enabled={draft.lowInventoryAlerts} onClick={() => toggleNotification("lowInventoryAlerts")} />
          </div>
          {draft.lowInventoryAlerts && <label className="settings__field settings__inventory-threshold"><span>Low stock threshold (units)</span><input className="field" type="number" min="0" max="10000" step="1" value={draft.lowInventoryThreshold} onChange={(event) => updateDraft("lowInventoryThreshold", Number(event.target.value))} /></label>}
          <div className="settings__option">
            <div><strong>Weekly performance summary</strong><p>A quick overview of sales and store activity</p></div>
            <SettingSwitch label="Weekly performance summary" enabled={draft.weeklySummary} onClick={() => toggleNotification("weeklySummary")} />
          </div>
        </div>
      </section>

      <section className="panel" aria-labelledby="settings-security-title">
        <div className="section-heading">
          <div>
            <h2 id="settings-security-title">Security</h2>
            <p>Keep your account access up to date</p>
          </div>
        </div>
        <div className="settings__security-row">
          <div><strong>Password</strong><p>Change the password used to sign in</p></div>
          <button className="button" type="button" onClick={() => { setPasswordNotice(""); setPasswordError(""); setPasswordDialogOpen(true); }}>Change password</button>
        </div>
      </section>

      <div className="settings__actions">
        {accountError && <span className="settings__error" role="alert">{accountError}</span>}
        {(saved || persistence === "saving" || persistence === "error") && <span className={persistence === "error" ? "settings__error" : "settings__saved"} role="status">{persistence === "saving" ? "Saving settings…" : persistence === "error" ? "Could not save settings. Try again." : "Settings saved"}</span>}
        <button className="button" type="button" onClick={() => { setDraft(settings); setAccountUsername(account.profile.username); setAccountEmail(account.profile.email ?? ""); setAccountError(""); setSaved(false); }}>Discard changes</button>
        <button className="button is-primary" type="button" onClick={() => void saveSettings()}>Save changes</button>
      </div>

      {passwordDialogOpen && (
        <div className="settings__dialog-layer">
          <button className="settings__dialog-backdrop" type="button" aria-label="Close change password dialog" onClick={closePasswordDialog} />
          <section className="settings__dialog panel" role="dialog" aria-modal="true" aria-labelledby="settings-password-title">
            <h2 id="settings-password-title">Change password</h2>
            <p>Confirm your current password, then choose a new one.</p>
            <form className="settings__password-form" onSubmit={savePassword}>
              <label className="settings__field"><span>Current password</span><input className="field" type="password" autoComplete="current-password" minLength={4} maxLength={128} required value={currentPassword} onChange={(event) => setCurrentPassword(event.target.value)} /></label>
              <label className="settings__field"><span>New password</span><input className="field" type="password" autoComplete="new-password" minLength={8} maxLength={128} required value={newPassword} onChange={(event) => setNewPassword(event.target.value)} /></label>
              <label className="settings__field"><span>Confirm new password</span><input className="field" type="password" autoComplete="new-password" minLength={8} maxLength={128} required value={confirmPassword} onChange={(event) => setConfirmPassword(event.target.value)} /></label>
              {passwordError && <p className="settings__error" role="alert">{passwordError}</p>}
              {passwordNotice && <p className="settings__saved" role="status">{passwordNotice}</p>}
              <div className="settings__dialog-actions">
                <button className="button" type="button" onClick={closePasswordDialog}>Close</button>
                <button className="button is-primary" type="submit" disabled={passwordPending}>{passwordPending ? "Updating…" : "Update password"}</button>
              </div>
            </form>
          </section>
        </div>
      )}
    </div>
  );
}
