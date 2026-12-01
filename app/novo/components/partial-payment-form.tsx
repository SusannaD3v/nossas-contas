"use client";

import * as React from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { ArrowLeft, HandCoins } from "lucide-react";
import { toast } from "sonner";
import { useProfile } from "@/components/profile-provider";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { formatBRL, parseBRLToCents } from "@/lib/money";
import { getOtherSister, SISTERS } from "@/lib/types";
import { getTodayISO } from "@/lib/utils";

interface PartialPaymentFormProps {
  onBack: () => void;
}

export function PartialPaymentForm({ onBack }: PartialPaymentFormProps) {
  const { profile } = useProfile();
  const router = useRouter();
  const searchParams = useSearchParams();

  const [amountInput, setAmountInput] = React.useState("");
  const [date, setDate] = React.useState(() => getTodayISO());
  const [note, setNote] = React.useState("");
  const [submitting, setSubmitting] = React.useState(false);
  const [formError, setFormError] = React.useState<string | null>(null);

  if (!profile) return null;

  const payer = SISTERS[profile];
  const receiver = SISTERS[getOtherSister(profile)];

  const parsedCents = parseBRLToCents(amountInput);
  const validCents = Number.isFinite(parsedCents) && parsedCents > 0;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    if (!validCents) {
      setFormError("Informe um valor válido.");
      return;
    }

    if (!date) {
      setFormError("Informe a data do pagamento.");
      return;
    }

    setSubmitting(true);
    try {
      const description = note.trim() || "Quitação parcial";
      const res = await fetch("/api/expenses", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          description,
          category: null,
          entryType: "payment",
          paidBy: profile,
          splitType: "full_other",
          isInstallment: false,
          amountCents: parsedCents,
          date,
        }),
      });

      const json = await res.json();
      if (!res.ok) {
        setFormError(json.error || "Não foi possível registrar a quitação.");
        return;
      }

      const targetMonth = date.slice(0, 7) || searchParams.get("month") || "";
      toast.success(
        `Quitação parcial de ${formatBRL(parsedCents)} registrada!`
      );
      router.push(targetMonth ? `/?month=${targetMonth}` : "/");
      router.refresh();
    } catch {
      setFormError("Erro de conexão ao registrar quitação.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-stone-900">
            Quitação parcial
          </h1>
          <p className="text-xs text-stone-500">
            {payer.name} pagando parte da dívida para {receiver.name}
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
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div className="space-y-2">
            <Label htmlFor="payment-amount">Valor pago (R$)</Label>
            <Input
              id="payment-amount"
              inputMode="decimal"
              placeholder="0,00"
              value={amountInput}
              onChange={(e) => setAmountInput(e.target.value)}
              className="tabular-nums"
              required
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="payment-date">Data</Label>
            <Input
              id="payment-date"
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
              required
            />
          </div>
        </div>

        <div className="space-y-2">
          <Label htmlFor="payment-note">Observação (opcional)</Label>
          <Input
            id="payment-note"
            placeholder="Ex: Pix parcial"
            value={note}
            onChange={(e) => setNote(e.target.value)}
            maxLength={120}
          />
        </div>

        {validCents && (
          <div className="rounded-xl border border-stone-200 bg-stone-50 p-4 flex items-center gap-3">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-teal-700/10 text-teal-700">
              <HandCoins className="h-4 w-4" />
            </div>
            <p className="text-xs text-stone-700 tabular-nums">
              Abate{" "}
              <strong className="text-teal-800">{formatBRL(parsedCents)}</strong>{" "}
              da sua dívida com <strong>{receiver.name}</strong>.
            </p>
          </div>
        )}

        {formError && (
          <p className="rounded-xl bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-700 border border-rose-200">
            {formError}
          </p>
        )}

        <Button type="submit" size="lg" className="w-full" disabled={submitting}>
          {submitting ? "Salvando..." : "Registrar quitação parcial"}
        </Button>
      </form>
    </div>
  );
}
