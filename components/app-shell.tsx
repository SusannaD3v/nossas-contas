"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import {
  ArrowLeftRight,
  LayoutGrid,
  Lock,
  Plus,
  ReceiptText,
  Wallet,
} from "lucide-react";
import { toast } from "sonner";
import { getOtherSister, SISTERS } from "@/lib/types";
import { cn, isValidYearMonth } from "@/lib/utils";
import { useProfile } from "./profile-provider";
import { ProfileSelector } from "./profile-selector";

export function AppShell({ children }: { children: React.ReactNode }) {
  const { profile, hydrated, setProfile } = useProfile();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const router = useRouter();

  const monthParam = searchParams.get("month");
  const monthSuffix = isValidYearMonth(monthParam) ? `?month=${monthParam}` : "";

  if (!hydrated) {
    return (
      <div className="min-h-screen bg-[#faf9f7] flex items-center justify-center">
        <div className="h-7 w-7 animate-spin rounded-full border-2 border-teal-700 border-t-transparent" />
      </div>
    );
  }

  if (!profile) {
    return <ProfileSelector />;
  }

  const activeSister = SISTERS[profile];
  const otherSister = SISTERS[getOtherSister(profile)];

  const handleSwitchProfile = () => {
    setProfile(otherSister.id);
    toast.success(`Visão alterada para ${otherSister.name}`);
  };

  const handleLock = async () => {
    try {
      await fetch("/api/auth/pin", { method: "DELETE" });
      router.replace("/pin");
      router.refresh();
    } catch {
      toast.error("Não foi possível bloquear a sessão.");
    }
  };

  const navItems = [
    {
      href: `/${monthSuffix}`,
      matchPath: "/",
      label: "Resumo",
      icon: LayoutGrid,
    },
    {
      href: `/novo${monthSuffix}`,
      matchPath: "/novo",
      label: "Novo gasto",
      icon: Plus,
      primary: true,
    },
    {
      href: `/extrato${monthSuffix}`,
      matchPath: "/extrato",
      label: "Extrato",
      icon: ReceiptText,
    },
  ];

  return (
    <div className="min-h-screen bg-[#faf9f7] pb-24 sm:pb-12">
      {/* Top Bar */}
      <header className="sticky top-0 z-30 border-b border-stone-200/80 bg-[#faf9f7]/90 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-2xl items-center justify-between px-4">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-teal-700 text-white">
              <Wallet className="h-4.5 w-4.5" />
            </div>
            <div className="leading-tight">
              <span className="block text-sm font-semibold text-stone-900">
                Nossas Contas
              </span>
              <span className="block text-[11px] text-stone-500">
                Susanna &amp; Pietrah
              </span>
            </div>
          </div>

          {/* Desktop Navigation */}
          <nav className="hidden items-center gap-1.5 sm:flex">
            {navItems.map((item) => {
              const Icon = item.icon;
              const active = pathname === item.matchPath;
              return (
                <Link
                  key={item.matchPath}
                  href={item.href}
                  aria-current={active ? "page" : undefined}
                  className={cn(
                    "inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-sm transition-all",
                    item.primary
                      ? cn(
                          "bg-teal-700 font-semibold text-white hover:bg-teal-800",
                          active && "ring-2 ring-teal-700/30 ring-offset-2"
                        )
                      : active
                      ? "bg-teal-50 font-semibold text-teal-800 border border-teal-700/20"
                      : "font-medium text-stone-500 hover:bg-stone-100 hover:text-stone-900"
                  )}
                >
                  <Icon className="h-4 w-4" strokeWidth={active ? 2.3 : 1.9} />
                  {item.label}
                </Link>
              );
            })}
          </nav>

          {/* Profile Switcher + Lock */}
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={handleSwitchProfile}
              title={`Trocar para ${otherSister.name}`}
              className="inline-flex items-center gap-2 rounded-full border border-stone-200 bg-white py-1 pl-1.5 pr-3 text-xs font-medium text-stone-800 shadow-2xs transition-colors hover:border-teal-700/40 hover:bg-teal-50/40 active:scale-[0.98] cursor-pointer"
            >
              <span
                className={cn(
                  "flex h-6 w-6 items-center justify-center rounded-full text-[11px] font-semibold text-white",
                  activeSister.id === "susanna" ? "bg-pink-500" : "bg-blue-500"
                )}
              >
                {activeSister.initial}
              </span>
              <span>{activeSister.name}</span>
              <ArrowLeftRight className="h-3 w-3 text-stone-400" />
            </button>

            <button
              type="button"
              onClick={handleLock}
              aria-label="Bloquear com PIN"
              title="Bloquear com PIN"
              className="flex h-8 w-8 items-center justify-center rounded-full text-stone-400 transition-colors hover:bg-stone-200/70 hover:text-stone-700 cursor-pointer"
            >
              <Lock className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="mx-auto max-w-2xl px-4 pt-5">{children}</main>

      {/* Mobile Bottom Navigation */}
      <nav
        aria-label="Navegação principal"
        className="fixed inset-x-0 bottom-0 z-30 border-t border-stone-200/90 bg-white/95 shadow-[0_-4px_20px_rgba(28,25,23,0.05)] backdrop-blur-md sm:hidden"
      >
        <div className="mx-auto grid max-w-md grid-cols-3 items-center px-3 py-1.5 pb-[max(0.5rem,env(safe-area-inset-bottom))]">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = pathname === item.matchPath;
            if (item.primary) {
              return (
                <Link
                  key={item.matchPath}
                  href={item.href}
                  aria-current={active ? "page" : undefined}
                  className={cn(
                    "mx-auto flex h-11 items-center justify-center gap-1.5 rounded-full bg-teal-700 px-5 text-xs font-semibold text-white shadow-sm transition-all active:scale-95",
                    active && "ring-2 ring-teal-700/35 ring-offset-2"
                  )}
                >
                  <Icon className="h-4 w-4" strokeWidth={2.5} />
                  <span>Novo</span>
                </Link>
              );
            }
            return (
              <Link
                key={item.matchPath}
                href={item.href}
                aria-current={active ? "page" : undefined}
                className="relative flex flex-col items-center justify-center py-0.5"
              >
                <span
                  className={cn(
                    "flex flex-col items-center justify-center gap-0.5 rounded-2xl px-4 py-1.5 text-[11px] transition-all",
                    active
                      ? "bg-teal-700/10 font-semibold text-teal-800"
                      : "font-medium text-stone-400"
                  )}
                >
                  <Icon
                    className="h-5 w-5"
                    strokeWidth={active ? 2.4 : 1.75}
                  />
                  <span>{item.label}</span>
                </span>
                {active && (
                  <span className="mt-0.5 h-1 w-5 rounded-full bg-teal-700" />
                )}
              </Link>
            );
          })}
        </div>
      </nav>
    </div>
  );
}
