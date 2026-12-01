"use client";

import * as React from "react";
import type { SisterId } from "@/lib/types";

const STORAGE_KEY = "gastos_irmas_active_profile";

interface ProfileContextValue {
  profile: SisterId | null;
  hydrated: boolean;
  setProfile: (sister: SisterId) => void;
  clearProfile: () => void;
}

const ProfileContext = React.createContext<ProfileContextValue | null>(null);

export function ProfileProvider({ children }: { children: React.ReactNode }) {
  const [profile, setProfileState] = React.useState<SisterId | null>(null);
  const [hydrated, setHydrated] = React.useState(false);

  React.useEffect(() => {
    try {
      const saved = window.localStorage.getItem(STORAGE_KEY);
      if (saved === "susanna" || saved === "pietrah") {
        setProfileState(saved);
      }
    } catch {
      // ignore storage errors
    } finally {
      setHydrated(true);
    }
  }, []);

  const setProfile = React.useCallback((sister: SisterId) => {
    setProfileState(sister);
    try {
      window.localStorage.setItem(STORAGE_KEY, sister);
    } catch {
      // ignore storage errors
    }
  }, []);

  const clearProfile = React.useCallback(() => {
    setProfileState(null);
    try {
      window.localStorage.removeItem(STORAGE_KEY);
    } catch {
      // ignore storage errors
    }
  }, []);

  const value = React.useMemo(
    () => ({ profile, hydrated, setProfile, clearProfile }),
    [profile, hydrated, setProfile, clearProfile]
  );

  return (
    <ProfileContext.Provider value={value}>{children}</ProfileContext.Provider>
  );
}

export function useProfile() {
  const ctx = React.useContext(ProfileContext);
  if (!ctx) {
    throw new Error("useProfile deve ser usado dentro de ProfileProvider.");
  }
  return ctx;
}
