"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import {
  ArrowRight,
  Bike,
  Car,
  Fuel,
  HandCoins,
  ReceiptText,
  Zap,
} from "lucide-react";
import { toast } from "sonner";
import { useProfile } from "@/components/profile-provider";
import { getTodayISO } from "@/lib/utils";
import { ExpenseForm } from "./expense-form";
import { FuelForm } from "./fuel-form";
import { PartialPaymentForm } from "./partial-payment-form";

type NewEntryMode = "choose" | "fuel" | "expense" | "payment";

export function NewEntryHub() {
  const { profile } = useProfile();
  const router = useRouter();
  const [mode, setMode] = React.useState<NewEntryMode>("choose");
  const [quickBusy, setQuickBusy] = React.useState<"moto" | "carro" | null>(
    null
  );

  if (!profile) return null;

  const handleQuickFuel = async (vehicle: "moto" | "carro") => {
    if (quickBusy) return;
    setQuickBusy(vehicle);
    const today = getTodayISO();
    const amountCents = vehicle === "carro" ? 10000 : 5000;
    const label = vehicle === "carro" ? "Carro" : "Moto";

    try {
      const res = await fetch("/api/expenses", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          description: `Abastecimento · ${label}`,
          category: "Combustível",
          vehicle,
          paidBy: profile,
          splitType: "full_payer",
          isInstallment: false,
          amountCents,
          date: today,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        toast.error(json.error || "Não foi possível registrar o abastecimento.");
        return;
      }

      toast.success(
        `Abastecimento rápido (${label} · R$ ${vehicle === "carro" ? "100,00" : "50,00"}) lançado!`
      );
      router.push(`/?month=${today.slice(0, 7)}`);
      router.refresh();
    } catch {
      toast.error("Erro de conexão ao lançar abastecimento.");
    } finally {
      setQuickBusy(null);
    }
  };

  if (mode === "fuel") {
    return <FuelForm onBack={() => setMode("choose")} />;
  }

  if (mode === "expense") {
    return <ExpenseForm onBack={() => setMode("choose")} />;
  }

  if (mode === "payment") {
    return <PartialPaymentForm onBack={() => setMode("choose")} />;
  }

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-xl font-semibold tracking-tight text-stone-900">
          O que você quer registrar?
        </h1>
        <p className="text-xs text-stone-500">
          Abastecimentos entram 100% no seu nome na categoria Combustível
        </p>
      </div>

      {/* Quick 1-tap Fuel Actions */}
      <div className="grid grid-cols-2 gap-3">
        <button
          type="button"
          disabled={quickBusy !== null}
          onClick={() => void handleQuickFuel("moto")}
          className="group flex flex-col justify-between rounded-2xl border border-stone-200 bg-white p-4 text-left shadow-2xs transition-all duration-150 hover:border-teal-700/40 hover:bg-teal-50/30 active:scale-[0.98] disabled:opacity-60 cursor-pointer space-y-3"
        >
          <div className="flex items-center justify-between">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-teal-700/10 text-teal-700 transition-colors group-hover:bg-teal-700 group-hover:text-white">
              <Bike className="h-5 w-5" />
            </div>
            <span className="inline-flex items-center gap-0.5 rounded-full bg-stone-100 px-2 py-0.5 text-[10px] font-medium text-stone-600">
              <Zap className="h-2.5 w-2.5 text-teal-700" />
              Rápido
            </span>
          </div>
          <div>
            <p className="text-sm font-semibold text-stone-900">
              {quickBusy === "moto" ? "Salvando..." : "Abastecer Moto"}
            </p>
            <p className="text-xs text-stone-500 tabular-nums mt-0.5">
              R$ 50,00 · hoje
            </p>
          </div>
        </button>

        <button
          type="button"
          disabled={quickBusy !== null}
          onClick={() => void handleQuickFuel("carro")}
          className="group flex flex-col justify-between rounded-2xl border border-stone-200 bg-white p-4 text-left shadow-2xs transition-all duration-150 hover:border-teal-700/40 hover:bg-teal-50/30 active:scale-[0.98] disabled:opacity-60 cursor-pointer space-y-3"
        >
          <div className="flex items-center justify-between">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-teal-700/10 text-teal-700 transition-colors group-hover:bg-teal-700 group-hover:text-white">
              <Car className="h-5 w-5" />
            </div>
            <span className="inline-flex items-center gap-0.5 rounded-full bg-stone-100 px-2 py-0.5 text-[10px] font-medium text-stone-600">
              <Zap className="h-2.5 w-2.5 text-teal-700" />
              Rápido
            </span>
          </div>
          <div>
            <p className="text-sm font-semibold text-stone-900">
              {quickBusy === "carro" ? "Salvando..." : "Abastecer Carro"}
            </p>
            <p className="text-xs text-stone-500 tabular-nums mt-0.5">
              R$ 100,00 · hoje
            </p>
          </div>
        </button>
      </div>

      {/* Custom Fuel & Regular Expense */}
      <div className="grid grid-cols-1 gap-3">
        <button
          type="button"
          disabled={quickBusy !== null}
          onClick={() => setMode("fuel")}
          className="group flex items-center justify-between rounded-2xl border border-stone-200 bg-white p-4 text-left shadow-2xs transition-all duration-150 hover:border-teal-700/40 hover:bg-teal-50/30 active:scale-[0.99] disabled:opacity-60 cursor-pointer"
        >
          <div className="flex items-center gap-3.5">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-stone-100 text-stone-700 transition-colors group-hover:bg-teal-700 group-hover:text-white">
              <Fuel className="h-5 w-5" />
            </div>
            <div>
              <p className="text-sm font-semibold text-stone-900">
                Abastecimento
              </p>
              <p className="text-xs text-stone-500 mt-0.5">
                Escolher carro ou moto, outro valor ou outra data
              </p>
            </div>
          </div>
          <ArrowRight className="h-4 w-4 shrink-0 text-stone-400 transition-transform group-hover:translate-x-0.5 group-hover:text-teal-700" />
        </button>

        <button
          type="button"
          disabled={quickBusy !== null}
          onClick={() => setMode("expense")}
          className="group flex items-center justify-between rounded-2xl border border-stone-200 bg-white p-4 text-left shadow-2xs transition-all duration-150 hover:border-teal-700/40 hover:bg-teal-50/30 active:scale-[0.99] disabled:opacity-60 cursor-pointer"
        >
          <div className="flex items-center gap-3.5">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-stone-100 text-stone-700 transition-colors group-hover:bg-teal-700 group-hover:text-white">
              <ReceiptText className="h-5 w-5" />
            </div>
            <div>
              <p className="text-sm font-semibold text-stone-900">
                Lançamento
              </p>
              <p className="text-xs text-stone-500 mt-0.5">
                Gasto à vista ou parcelado dividido entre vocês duas
              </p>
            </div>
          </div>
          <ArrowRight className="h-4 w-4 shrink-0 text-stone-400 transition-transform group-hover:translate-x-0.5 group-hover:text-teal-700" />
        </button>

        <button
          type="button"
          disabled={quickBusy !== null}
          onClick={() => setMode("payment")}
          className="group flex items-center justify-between rounded-2xl border border-stone-200 bg-white p-4 text-left shadow-2xs transition-all duration-150 hover:border-teal-700/40 hover:bg-teal-50/30 active:scale-[0.99] disabled:opacity-60 cursor-pointer"
        >
          <div className="flex items-center gap-3.5">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700 transition-colors group-hover:bg-teal-700 group-hover:text-white">
              <HandCoins className="h-5 w-5" />
            </div>
            <div>
              <p className="text-sm font-semibold text-stone-900">
                Quitação parcial
              </p>
              <p className="text-xs text-stone-500 mt-0.5">
                Abater um valor parcial da sua dívida
              </p>
            </div>
          </div>
          <ArrowRight className="h-4 w-4 shrink-0 text-stone-400 transition-transform group-hover:translate-x-0.5 group-hover:text-teal-700" />
        </button>
      </div>
    </div>
  );
}
