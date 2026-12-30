"use client";

import { useEffect, useState, type FormEvent } from "react";
import {
  useDashboardSettings,
  type DashboardSettings,
} from "@/components/dashboard-settings/dashboard-settings";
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
  const { settings, updateSettings } = useDashboardSettings();
  const [draft, setDraft] = useState<DashboardSettings>(settings);
  const [saved, setSaved] = useState(false);
  const [passwordDialogOpen, setPasswordDialogOpen] = useState(false);
  const [passwordNotice, setPasswordNotice] = useState("");

  useEffect(() => setDraft(settings), [settings]);

  function updateDraft<Key extends keyof DashboardSettings>(
    key: Key,
    value: DashboardSettings[Key],
  ) {
    setDraft((current) => ({ ...current, [key]: value }));
    setSaved(false);
  }

  function saveSettings(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    updateSettings(draft);
    setSaved(true);
  }

  function toggleNotification(key: ToggleKey) {
    updateDraft(key, !draft[key]);
  }

  return (
    <form className="settings container" onSubmit={saveSettings}>
      <section className="panel settings__profile" aria-labelledby="settings-profile-title">
        <div className="section-heading">
          <div>
            <h2 id="settings-profile-title">Profile information</h2>
            <p>Personal details associated with your account</p>
          </div>
          <span className="settings__avatar" aria-hidden="true">
            {settings.profileName.split(/\s+/).filter(Boolean).slice(0, 2).map((part) => part[0]).join("").toUpperCase()}
          </span>
        </div>
        <div className="settings__form-grid">
          <label className="settings__field">
            <span>Full name</span>
            <input className="field" value={draft.profileName} onChange={(event) => updateDraft("profileName", event.target.value)} />
          </label>
          <label className="settings__field">
            <span>Email address</span>
            <input className="field" type="email" value={draft.profileEmail} onChange={(event) => updateDraft("profileEmail", event.target.value)} />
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
          <button className="button" type="button" onClick={() => { setPasswordNotice(""); setPasswordDialogOpen(true); }}>Change password</button>
        </div>
        <div className="settings__security-row">
          <div><strong>Two-factor authentication</strong><p>Add another layer of protection to your account</p></div>
          <SettingSwitch
            label="Two-factor authentication"
            enabled={draft.twoFactorEnabled}
            onClick={() => updateDraft("twoFactorEnabled", !draft.twoFactorEnabled)}
          />
        </div>
      </section>

      <div className="settings__actions">
        {saved && <span className="settings__saved" role="status">Settings saved</span>}
        <button className="button" type="button" onClick={() => { setDraft(settings); setSaved(false); }}>Discard changes</button>
        <button className="button is-primary" type="submit">Save changes</button>
      </div>

      {passwordDialogOpen && (
        <div className="settings__dialog-layer">
          <button className="settings__dialog-backdrop" type="button" aria-label="Close change password dialog" onClick={() => setPasswordDialogOpen(false)} />
          <section className="settings__dialog panel" role="dialog" aria-modal="true" aria-labelledby="settings-password-title">
            <h2 id="settings-password-title">Change password</h2>
            <p>Enter a new password for your account.</p>
            <label className="settings__field"><span>New password</span><input className="field" type="password" autoComplete="new-password" /></label>
            <label className="settings__field"><span>Confirm password</span><input className="field" type="password" autoComplete="new-password" /></label>
            {passwordNotice && <p className="settings__saved" role="status">{passwordNotice}</p>}
            <div className="settings__dialog-actions">
              <button className="button" type="button" onClick={() => setPasswordDialogOpen(false)}>Cancel</button>
              <button className="button is-primary" type="button" onClick={() => setPasswordNotice("Password update is not connected yet.")}>Update password</button>
            </div>
          </section>
        </div>
      )}
    </form>
  );
}
