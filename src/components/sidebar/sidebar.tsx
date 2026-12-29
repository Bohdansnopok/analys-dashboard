"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import "./sidebar.css";
import logo from "../../../public/logo.svg";

export default function Sidebar() {
  const pathname = usePathname();
  const [profileName, setProfileName] = useState("Jordan Davis");
  const [profileRole, setProfileRole] = useState("Business owner");
  const [draftName, setDraftName] = useState(profileName);
  const [draftRole, setDraftRole] = useState(profileRole);
  const [profileMenuOpen, setProfileMenuOpen] = useState(false);
  const [profileEditorOpen, setProfileEditorOpen] = useState(false);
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
      }
    }

    document.addEventListener("pointerdown", handlePointerDown);
    document.addEventListener("keydown", handleKeyDown);

    return () => {
      document.removeEventListener("pointerdown", handlePointerDown);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, []);

  function openProfileEditor() {
    setDraftName(profileName);
    setDraftRole(profileRole);
    setProfileMenuOpen(false);
    setProfileEditorOpen(true);
  }

  function saveProfile(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setProfileName(draftName.trim() || profileName);
    setProfileRole(draftRole.trim() || profileRole);
    setProfileEditorOpen(false);
  }

  return (
    <section className="sidebar">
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
        >
          <span>Overview</span>
        </Link>

        <Link
          href="/orders"
          className={navClassName("/orders")}
          aria-current={pathname === "/orders" ? "page" : undefined}
        >
          <span>Orders</span>
        </Link>

        <Link
          href="/customers"
          className={navClassName("/customers")}
          aria-current={pathname === "/customers" ? "page" : undefined}
        >
          <span>Customers</span>
        </Link>

        <Link
          href="/analytics"
          className={navClassName("/analytics")}
          aria-current={pathname === "/analytics" ? "page" : undefined}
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
        >
          <span>Settings</span>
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
            <div className="sidebar__profile__avatar" aria-hidden="true">
              {initials}
            </div>
            <div className="sidebar__profile__info">
              <strong className="sidebar__profile__name">{profileName}</strong>
              <span className="sidebar__profile__role">{profileRole}</span>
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
              <label className="sidebar__profile-editor-field">
                <span>Name</span>
                <input
                  className="field"
                  autoFocus
                  value={draftName}
                  onChange={(event) => setDraftName(event.target.value)}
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
  );
}
