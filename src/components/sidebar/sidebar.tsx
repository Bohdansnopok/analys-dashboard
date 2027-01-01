/* eslint-disable @next/next/no-img-element */
"use client";

import { startTransition, useEffect, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useDashboardSettings } from "@/components/dashboard-settings/dashboard-settings";
import { useOptionalAccountProfile } from "@/components/account-profile/account-profile";
import { updateAccountProfile } from "@/app/admin/actions";
import { resizeAvatar } from "@/lib/avatar";
import "./sidebar.css";
import logo from "../../../public/logo.svg";

export default function Sidebar() {
  const pathname = usePathname();
  const { settings, updateSettings } = useDashboardSettings();
  const accountContext = useOptionalAccountProfile();
  const profileName =
    settings.profileName.trim()
    || accountContext?.profile.profileName?.trim()
    || accountContext?.profile.username
    || "Workspace owner";
  const profileAvatar =
    settings.profileAvatarDataUrl
    || accountContext?.profile.avatarDataUrl
    || "";
  const profileEmail = accountContext ? accountContext.profile.email ?? "" : settings.profileEmail;
  const profileRole = settings.profileRole;
  const [draftFullName, setDraftFullName] = useState(settings.profileName);
  const [draftUsername, setDraftUsername] = useState(accountContext?.profile.username ?? "");
  const [draftRole, setDraftRole] = useState(profileRole);
  const [draftEmail, setDraftEmail] = useState(profileEmail);
  const [draftPhone, setDraftPhone] = useState(settings.profilePhone);
  const [draftAvatar, setDraftAvatar] = useState(settings.profileAvatarDataUrl);
  const [profileError, setProfileError] = useState("");
  const [profileMenuOpen, setProfileMenuOpen] = useState(false);
  const [profileEditorOpen, setProfileEditorOpen] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const profileActionsRef = useRef<HTMLDivElement>(null);
  const navClassName = (path: string) =>
    `sidebar__navs__nav${pathname === path ? " active" : ""}`;
  const initials = profileName
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0])
    .join("")
    .toUpperCase();

  useEffect(() => {
    function handlePointerDown(event: MouseEvent) {
      if (!profileActionsRef.current?.contains(event.target as Node)) {
        setProfileMenuOpen(false);
      }
    }

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setProfileMenuOpen(false);
        setProfileEditorOpen(false);
        setMobileOpen(false);
      }
    }

    document.addEventListener("pointerdown", handlePointerDown);
    document.addEventListener("keydown", handleKeyDown);

    return () => {
      document.removeEventListener("pointerdown", handlePointerDown);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, []);

  useEffect(() => {
    startTransition(() => setMobileOpen(false));
  }, [pathname]);

  function openProfileEditor() {
    setDraftFullName(settings.profileName || accountContext?.profile.profileName || "");
    setDraftUsername(accountContext?.profile.username ?? profileName);
    setDraftRole(profileRole);
    setDraftEmail(profileEmail);
    setDraftPhone(settings.profilePhone);
    setDraftAvatar(settings.profileAvatarDataUrl || accountContext?.profile.avatarDataUrl || "");
    setProfileError("");
    setProfileMenuOpen(false);
    setProfileEditorOpen(true);
  }

  async function saveProfile(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const username = draftUsername.trim();
    const fullName = draftFullName.trim();
    const email = draftEmail.trim();
    if (accountContext) {
      const result = await updateAccountProfile({
        username,
        email,
        profileName: fullName,
        avatarDataUrl: draftAvatar,
      });
      if (!result.profile) {
        setProfileError(result.error ?? "Could not update the account profile.");
        return;
      }
      accountContext.setProfile(result.profile);
      await updateSettings({ profileName: fullName, profileRole: draftRole.trim() || profileRole, profileEmail: email, profilePhone: draftPhone.trim(), profileAvatarDataUrl: draftAvatar });
    } else {
      await updateSettings({ profileName: fullName, profileRole: draftRole.trim() || profileRole, profileEmail: email || settings.profileEmail, profilePhone: draftPhone.trim(), profileAvatarDataUrl: draftAvatar });
    }
    setProfileEditorOpen(false);
  }

  return (
    <>
    <button
      className={`sidebar__mobile-toggle${mobileOpen ? " is-open" : ""}`}
      type="button"
      aria-label={mobileOpen ? "Close navigation menu" : "Open navigation menu"}
      aria-expanded={mobileOpen}
      aria-controls="primary-sidebar"
      onClick={() => setMobileOpen((isOpen) => !isOpen)}
    >
      <span />
      <span />
      <span />
    </button>
    {mobileOpen && (
      <button
        className="sidebar__backdrop"
        type="button"
        aria-label="Close navigation menu"
        onClick={() => setMobileOpen(false)}
      />
    )}
    <section id="primary-sidebar" className={`sidebar${mobileOpen ? " is-open" : ""}`}>
      <div className="sidebar__top-line flex">
        <Image src={logo} alt="Logo" width={38} height={38} />
        <div className="flex-col titles-wrapper">
          <h2 className="sidebar__top-line__title">MetricFlow</h2>
          <div className="sidebar__top-line__subtitle eyebrow">
            BUSINESS ANALYTICS
          </div>
        </div>
      </div>

      <div className="sidebar__navs workspace flex-col">
        <h4 className="eyebrow">Workspace</h4>

        <Link
          href="/"
          className={navClassName("/")}
          aria-current={pathname === "/" ? "page" : undefined}
          onClick={() => setMobileOpen(false)}
        >
          <span>Overview</span>
        </Link>

        <Link
          href="/orders"
          className={navClassName("/orders")}
          aria-current={pathname === "/orders" ? "page" : undefined}
          onClick={() => setMobileOpen(false)}
        >
          <span>Orders</span>
        </Link>

        <Link
          href="/customers"
          className={navClassName("/customers")}
          aria-current={pathname === "/customers" ? "page" : undefined}
          onClick={() => setMobileOpen(false)}
        >
          <span>Customers</span>
        </Link>

        <Link
          href="/analytics"
          className={navClassName("/analytics")}
          aria-current={pathname === "/analytics" ? "page" : undefined}
          onClick={() => setMobileOpen(false)}
        >
          <span>Analytics</span>
        </Link>
      </div>

      <div className="sidebar__navs preferences flex-col">
        <h4 className="eyebrow">Preferences</h4>

        <Link
          href="/settings"
          className={navClassName("/settings")}
          aria-current={pathname === "/settings" ? "page" : undefined}
          onClick={() => setMobileOpen(false)}
        >
          <span>Settings</span>
        </Link>

        <Link
          href="/admin"
          className={navClassName("/admin")}
          aria-current={pathname === "/admin" ? "page" : undefined}
          onClick={() => setMobileOpen(false)}
        >
          <span>Admin</span>
        </Link>
      </div>

      <div className="sidebar__foot">
        <div className="sidebar__profile-actions" ref={profileActionsRef}>
          {profileMenuOpen && (
            <div className="sidebar__profile-dropdown" role="menu">
              <button
                className="sidebar__profile-dropdown-item"
                type="button"
                role="menuitem"
                onClick={openProfileEditor}
              >
                Edit profile
              </button>
            </div>
          )}
          <div className="sidebar__profile">
            {profileAvatar ? (
              <img className="sidebar__profile__avatar" src={profileAvatar} alt={`${profileName} avatar`} />
            ) : (
              <div className="sidebar__profile__avatar" aria-hidden="true">
                {initials}
              </div>
            )}
            <div className="sidebar__profile__info">
              <strong className="sidebar__profile__name">{profileName}</strong>
              <span className="sidebar__profile__role">{profileRole}</span>
              <span className="sidebar__profile__workspace">{settings.workspaceName || "Workspace"}</span>
            </div>
            <button
              className="sidebar__profile__menu"
              type="button"
              aria-label="Profile options"
              aria-haspopup="menu"
              aria-expanded={profileMenuOpen}
              onClick={() => setProfileMenuOpen((isOpen) => !isOpen)}
            >
              <span />
              <span />
              <span />
            </button>
          </div>
        </div>
      </div>

      {profileEditorOpen && (
        <div className="sidebar__profile-editor-layer">
          <button
            className="sidebar__profile-editor-backdrop"
            type="button"
            aria-label="Close profile editor"
            onClick={() => setProfileEditorOpen(false)}
          />
          <section
            className="sidebar__profile-editor"
            role="dialog"
            aria-modal="true"
            aria-labelledby="profile-editor-title"
          >
            <div className="sidebar__profile-editor-heading">
              <h2 id="profile-editor-title">Edit profile</h2>
              <p>Update your profile details.</p>
            </div>
            <form
              className="sidebar__profile-editor-form"
              onSubmit={saveProfile}
            >
              <label className="sidebar__profile-editor-avatar">
                {draftAvatar ? (
                  <img src={draftAvatar} alt="Profile avatar preview" />
                ) : (
                  <span>{initials}</span>
                )}
                <span>Change photo</span>
                <input
                  type="file"
                  accept="image/png,image/jpeg,image/webp"
                  onChange={async (event) => {
                    const file = event.target.files?.[0];
                    if (!file) return;
                    try {
                      setDraftAvatar(await resizeAvatar(file));
                      setProfileError("");
                    } catch (error) {
                      setProfileError(error instanceof Error ? error.message : "Could not process this image.");
                    } finally {
                      event.target.value = "";
                    }
                  }}
                />
              </label>
              <label className="sidebar__profile-editor-field">
                <span>Full name</span>
                <input
                  className="field"
                  autoFocus
                  value={draftFullName}
                  maxLength={120}
                  onChange={(event) => setDraftFullName(event.target.value)}
                />
              </label>
              <label className="sidebar__profile-editor-field">
                <span>Username</span>
                <input
                  className="field"
                  value={draftUsername}
                  minLength={3}
                  maxLength={32}
                  required
                  onChange={(event) => setDraftUsername(event.target.value)}
                />
              </label>
              <label className="sidebar__profile-editor-field">
                <span>Role</span>
                <input
                  className="field"
                  value={draftRole}
                  onChange={(event) => setDraftRole(event.target.value)}
                />
              </label>
              <label className="sidebar__profile-editor-field">
                <span>Email</span>
                <input
                  className="field"
                  type="email"
                  value={draftEmail}
                  maxLength={254}
                  onChange={(event) => setDraftEmail(event.target.value)}
                />
              </label>
              <label className="sidebar__profile-editor-field">
                <span>Phone</span>
                <input
                  className="field"
                  type="tel"
                  value={draftPhone}
                  onChange={(event) => setDraftPhone(event.target.value)}
                />
              </label>
              {profileError && <p className="sidebar__profile-editor-error" role="alert">{profileError}</p>}
              <div className="sidebar__profile-editor-actions">
                <button
                  className="button"
                  type="button"
                  onClick={() => setProfileEditorOpen(false)}
                >
                  Cancel
                </button>
                <button className="button is-primary" type="submit">
                  Save changes
                </button>
              </div>
            </form>
          </section>
        </div>
      )}
    </section>
    </>
  );
}
