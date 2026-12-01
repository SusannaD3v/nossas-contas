"use client";

import * as React from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { ArrowLeft, Bike, Car, Fuel } from "lucide-react";
import { toast } from "sonner";
import { useProfile } from "@/components/profile-provider";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { formatBRL, parseBRLToCents } from "@/lib/money";
import { SISTERS, type VehicleType } from "@/lib/types";
import { cn, getTodayISO } from "@/lib/utils";

interface FuelFormProps {
  onBack: () => void;
}

const DEFAULT_AMOUNTS: Record<VehicleType, string> = {
  carro: "100,00",
  moto: "50,00",
};

export function FuelForm({ onBack }: FuelFormProps) {
  const { profile } = useProfile();
  const router = useRouter();
  const searchParams = useSearchParams();

  const [vehicle, setVehicle] = React.useState<VehicleType>("carro");
  const [amountInput, setAmountInput] = React.useState(DEFAULT_AMOUNTS.carro);
  const [date, setDate] = React.useState(() => getTodayISO());
  const [submitting, setSubmitting] = React.useState(false);
  const [formError, setFormError] = React.useState<string | null>(null);

  if (!profile) return null;

  const payer = SISTERS[profile];

  const handleSelectVehicle = (nextVehicle: VehicleType) => {
    setVehicle(nextVehicle);
    setAmountInput(DEFAULT_AMOUNTS[nextVehicle]);
  };

  const parsedCents = parseBRLToCents(amountInput);
  const validCents = Number.isFinite(parsedCents) && parsedCents > 0;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    if (!validCents) {
      setFormError("Informe um valor válido para o abastecimento.");
      return;
    }

    if (!date) {
      setFormError("Informe a data do abastecimento.");
      return;
    }

    setSubmitting(true);
    try {
      const vehicleLabel = vehicle === "carro" ? "Carro" : "Moto";
      const res = await fetch("/api/expenses", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          description: `Abastecimento · ${vehicleLabel}`,
          category: "Combustível",
          vehicle,
          paidBy: profile,
          splitType: "full_payer",
          isInstallment: false,
          amountCents: parsedCents,
          date,
        }),
      });

      const json = await res.json();
      if (!res.ok) {
        setFormError(json.error || "Não foi possível salvar o abastecimento.");
        return;
      }

      const targetMonth = date.slice(0, 7) || searchParams.get("month") || "";
      toast.success(`Abastecimento (${vehicleLabel}) registrado!`);
      router.push(targetMonth ? `/?month=${targetMonth}` : "/");
      router.refresh();
    } catch {
      setFormError("Erro de conexão ao salvar o abastecimento.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-stone-900">
            Abastecimento
          </h1>
          <p className="text-xs text-stone-500">
            100% {payer.name} · categoria Combustível
          </p>
        </div>
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-1 rounded-xl px-2.5 py-1.5 text-xs font-medium text-stone-500 hover:bg-stone-200/60 hover:text-stone-900 cursor-pointer"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Voltar
        </button>
      </div>

      <form
        onSubmit={handleSubmit}
        className="space-y-5 rounded-2xl border border-stone-200 bg-white p-5 shadow-2xs"
      >
        {/* Vehicle Picker */}
        <div className="space-y-2">
          <Label>Qual veículo?</Label>
          <div className="grid grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={() => handleSelectVehicle("carro")}
              className={cn(
                "flex flex-col items-center justify-center gap-1.5 rounded-xl border p-4 transition-all cursor-pointer",
                vehicle === "carro"
                  ? "border-teal-700 bg-teal-50/60 text-teal-950 shadow-2xs"
                  : "border-stone-200 bg-white text-stone-600 hover:bg-stone-50"
              )}
            >
              <Car className="h-5 w-5" />
              <span className="text-sm font-semibold">Carro</span>
              <span className="text-[11px] text-stone-500 tabular-nums">
                Padrão R$ 100,00
              </span>
            </button>

            <button
              type="button"
              onClick={() => handleSelectVehicle("moto")}
              className={cn(
                "flex flex-col items-center justify-center gap-1.5 rounded-xl border p-4 transition-all cursor-pointer",
                vehicle === "moto"
                  ? "border-teal-700 bg-teal-50/60 text-teal-950 shadow-2xs"
                  : "border-stone-200 bg-white text-stone-600 hover:bg-stone-50"
              )}
            >
              <Bike className="h-5 w-5" />
              <span className="text-sm font-semibold">Moto</span>
              <span className="text-[11px] text-stone-500 tabular-nums">
                Padrão R$ 50,00
              </span>
            </button>
          </div>
        </div>

        {/* Amount & Date */}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div className="space-y-2">
            <Label htmlFor="fuel-amount">Valor (R$)</Label>
            <Input
              id="fuel-amount"
              inputMode="decimal"
              value={amountInput}
              onChange={(e) => setAmountInput(e.target.value)}
              className="tabular-nums"
              required
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="fuel-date">Data</Label>
            <Input
              id="fuel-date"
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
              required
            />
          </div>
        </div>

        {/* Live Preview */}
        {validCents && (
          <div className="rounded-xl border border-stone-200 bg-stone-50 p-4 flex items-center gap-3">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-teal-700/10 text-teal-700">
              <Fuel className="h-4 w-4" />
            </div>
            <p className="text-xs text-stone-700 tabular-nums">
              <strong className="text-stone-900">{formatBRL(parsedCents)}</strong>{" "}
              em <strong>Combustível</strong> (100% {payer.name}, não entra no saldo de acerto).
            </p>
          </div>
        )}

        {formError && (
          <p className="rounded-xl bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-700 border border-rose-200">
            {formError}
          </p>
        )}

        <Button type="submit" size="lg" className="w-full" disabled={submitting}>
          {submitting ? "Salvando..." : "Salvar abastecimento"}
        </Button>
      </form>
    </div>
  );
}
