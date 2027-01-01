"use client";

import { createContext, useContext, useState, type ReactNode } from "react";

export type AccountProfile = {
  id: string;
  username: string;
  email: string | null;
  profileName: string | null;
  avatarDataUrl: string | null;
};

type AccountProfileContextValue = {
  profile: AccountProfile;
  setProfile: (profile: AccountProfile) => void;
};

const AccountProfileContext = createContext<AccountProfileContextValue | null>(null);

export function AccountProfileProvider({
  initialProfile,
  children,
}: {
  initialProfile: AccountProfile;
  children: ReactNode;
}) {
  const [profile, setProfile] = useState(initialProfile);
  return (
    <AccountProfileContext.Provider value={{ profile, setProfile }}>
      {children}
    </AccountProfileContext.Provider>
  );
}

export function useOptionalAccountProfile() {
  return useContext(AccountProfileContext);
}

export function useAccountProfile() {
  const context = useOptionalAccountProfile();
  if (!context) throw new Error("useAccountProfile must be used on signed-in pages");
  return context;
}
