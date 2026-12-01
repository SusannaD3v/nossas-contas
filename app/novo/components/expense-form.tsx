"use client";

import * as React from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { ArrowLeft, CalendarRange, CreditCard } from "lucide-react";
import Link from "next/link";
import { toast } from "sonner";
import { useProfile } from "@/components/profile-provider";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { computeOwedCents, formatBRL, parseBRLToCents } from "@/lib/money";
import {
  CATEGORIES,
  getOtherSister,
  SISTERS,
  type CategoryName,
  type SplitType,
} from "@/lib/types";
import {
  addMonths,
  cn,
  formatMonthLabel,
  getCurrentMonth,
  getTodayISO,
  isValidYearMonth,
} from "@/lib/utils";

interface ExpenseFormProps {
  onBack?: () => void;
}

export function ExpenseForm({ onBack }: ExpenseFormProps) {
  const { profile } = useProfile();
  const router = useRouter();
  const searchParams = useSearchParams();

  const monthParam = searchParams.get("month");
  const initialMonth = isValidYearMonth(monthParam)
    ? monthParam
    : getCurrentMonth();

  const [isInstallment, setIsInstallment] = React.useState(false);
  const [description, setDescription] = React.useState("");
  const [splitType, setSplitType] = React.useState<SplitType>("split_50_50");
  const [amountInput, setAmountInput] = React.useState("");
  const [date, setDate] = React.useState(() => {
    const today = getTodayISO();
    return today.startsWith(initialMonth) ? today : `${initialMonth}-01`;
  });
  const [installmentCount, setInstallmentCount] = React.useState("2");
  const [startMonth, setStartMonth] = React.useState(initialMonth);
  const [category, setCategory] = React.useState<CategoryName | null>(null);
  const [submitting, setSubmitting] = React.useState(false);
  const [formError, setFormError] = React.useState<string | null>(null);

  if (!profile) return null;

  const paidBy = profile;
  const payer = SISTERS[paidBy];
  const debtor = SISTERS[getOtherSister(paidBy)];

  const parsedCents = parseBRLToCents(amountInput);
  const validCents = Number.isFinite(parsedCents) && parsedCents > 0;
  const parsedCount = Number(installmentCount);
  const validCount =
    Number.isInteger(parsedCount) && parsedCount >= 2 && parsedCount <= 60;

  const owedPerEntryCents = validCents
    ? computeOwedCents(parsedCents, splitType)
    : 0;
  const totalPurchaseCents =
    validCents && isInstallment && validCount ? parsedCents * parsedCount : parsedCents;
  const endMonth =
    isInstallment && validCount && isValidYearMonth(startMonth)
      ? addMonths(startMonth, parsedCount - 1)
      : null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    if (description.trim().length < 2) {
      setFormError("Informe uma descrição com pelo menos 2 caracteres.");
      return;
    }

    if (!validCents) {
      setFormError(
        isInstallment
          ? "Informe um valor de parcela válido."
          : "Informe um valor válido."
      );
      return;
    }

    if (isInstallment) {
      if (!validCount) {
        setFormError("A quantidade de parcelas deve ser entre 2 e 60.");
        return;
      }
      if (!isValidYearMonth(startMonth)) {
        setFormError("Informe o mês da 1ª parcela.");
        return;
      }
    } else if (!date) {
      setFormError("Informe a data do gasto.");
      return;
    }

    setSubmitting(true);
    try {
      const payload = {
        description: description.trim(),
        category,
        paidBy,
        splitType,
        isInstallment,
        amountCents: parsedCents,
        ...(isInstallment
          ? { installmentCount: parsedCount, startMonth }
          : { date }),
      };

      const res = await fetch("/api/expenses", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      const json = await res.json();
      if (!res.ok) {
        setFormError(json.error || "Não foi possível salvar o gasto.");
        return;
      }

      const targetMonth = isInstallment ? startMonth : date.slice(0, 7);
      toast.success(
        isInstallment
          ? `Parcelamento em ${parsedCount}x lançado com sucesso!`
          : "Gasto lançado com sucesso!"
      );
      router.push(`/?month=${targetMonth}`);
      router.refresh();
    } catch {
      setFormError("Erro de conexão ao salvar o gasto.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-stone-900">
            Novo gasto
          </h1>
          <p className="text-xs text-stone-500">
            Lance apenas gastos compartilhados ou pagos para a outra irmã
          </p>
        </div>
        {onBack ? (
          <button
            type="button"
            onClick={onBack}
            className="inline-flex items-center gap-1 rounded-xl px-2.5 py-1.5 text-xs font-medium text-stone-500 hover:bg-stone-200/60 hover:text-stone-900 cursor-pointer"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Voltar
          </button>
        ) : (
          <Link
            href={`/?month=${initialMonth}`}
            className="inline-flex items-center gap-1 rounded-xl px-2.5 py-1.5 text-xs font-medium text-stone-500 hover:bg-stone-200/60 hover:text-stone-900"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Voltar
          </Link>
        )}
      </div>

      <form
        onSubmit={handleSubmit}
        className="space-y-5 rounded-2xl border border-stone-200 bg-white p-5 shadow-2xs"
      >
        {/* Step 1: Parcelamento? */}
        <div className="space-y-2">
          <Label>É parcelamento?</Label>
          <div className="grid grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={() => setIsInstallment(false)}
              className={cn(
                "flex items-center justify-center gap-2 rounded-xl border px-3 py-3 text-sm font-medium transition-all cursor-pointer",
                !isInstallment
                  ? "border-teal-700 bg-teal-50/60 text-teal-900 shadow-2xs"
                  : "border-stone-200 bg-white text-stone-600 hover:bg-stone-50"
              )}
            >
              <CreditCard className="h-4 w-4" />
              À vista
            </button>
            <button
              type="button"
              onClick={() => setIsInstallment(true)}
              className={cn(
                "flex items-center justify-center gap-2 rounded-xl border px-3 py-3 text-sm font-medium transition-all cursor-pointer",
                isInstallment
                  ? "border-teal-700 bg-teal-50/60 text-teal-900 shadow-2xs"
                  : "border-stone-200 bg-white text-stone-600 hover:bg-stone-50"
              )}
            >
              <CalendarRange className="h-4 w-4" />
              Parcelado
            </button>
          </div>
        </div>

        {/* Description */}
        <div className="space-y-2">
          <Label htmlFor="description">Descrição</Label>
          <Input
            id="description"
            placeholder={
              isInstallment
                ? "Ex: Funilaria do carro"
                : "Ex: Almoço de domingo"
            }
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            maxLength={120}
            required
          />
        </div>

        {/* Amount & Date / Installment fields */}
        {!isInstallment ? (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="amount">Valor total (R$)</Label>
              <Input
                id="amount"
                inputMode="decimal"
                placeholder="0,00"
                value={amountInput}
                onChange={(e) => setAmountInput(e.target.value)}
                className="tabular-nums"
                required
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="date">Data do gasto</Label>
              <Input
                id="date"
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                required
              />
            </div>
          </div>
        ) : (
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-2">
                <Label htmlFor="installment-amount">Valor da parcela (R$)</Label>
                <Input
                  id="installment-amount"
                  inputMode="decimal"
                  placeholder="0,00"
                  value={amountInput}
                  onChange={(e) => setAmountInput(e.target.value)}
                  className="tabular-nums"
                  required
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="installment-count">Qtd. de parcelas</Label>
                <Input
                  id="installment-count"
                  type="number"
                  min={2}
                  max={60}
                  inputMode="numeric"
                  value={installmentCount}
                  onChange={(e) => setInstallmentCount(e.target.value)}
                  className="tabular-nums"
                  required
                />
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="start-month">Mês da 1ª parcela</Label>
              <Input
                id="start-month"
                type="month"
                value={startMonth}
                onChange={(e) => setStartMonth(e.target.value)}
                required
              />
            </div>
          </div>
        )}

        {/* Split Type: 50/50 or 100% */}
        <div className="space-y-2">
          <Label>Como dividir?</Label>
          <div className="grid grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={() => setSplitType("split_50_50")}
              className={cn(
                "rounded-xl border p-3 text-left transition-all cursor-pointer",
                splitType === "split_50_50"
                  ? "border-teal-700 bg-teal-50/60 text-teal-950"
                  : "border-stone-200 bg-white text-stone-700 hover:bg-stone-50"
              )}
            >
              <p className="text-sm font-semibold">Dividir 50/50</p>
              <p className="text-[11px] text-stone-500 mt-0.5">
                Metade pra cada uma
              </p>
            </button>

            <button
              type="button"
              onClick={() => setSplitType("full_other")}
              className={cn(
                "rounded-xl border p-3 text-left transition-all cursor-pointer",
                splitType === "full_other"
                  ? "border-teal-700 bg-teal-50/60 text-teal-950"
                  : "border-stone-200 bg-white text-stone-700 hover:bg-stone-50"
              )}
            >
              <p className="text-sm font-semibold">100% da {debtor.name}</p>
              <p className="text-[11px] text-stone-500 mt-0.5">
                {payer.name} pagou tudo pra ela
              </p>
            </button>
          </div>
        </div>

        {/* Optional Category */}
        <div className="space-y-2">
          <Label>Categoria (opcional)</Label>
          <div className="flex flex-wrap gap-2">
            {CATEGORIES.map((cat) => {
              const active = category === cat;
              return (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setCategory(active ? null : cat)}
                  className={cn(
                    "rounded-full border px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer",
                    active
                      ? "border-teal-700 bg-teal-700 text-white"
                      : "border-stone-200 bg-stone-50 text-stone-600 hover:bg-stone-100"
                  )}
                >
                  {cat}
                </button>
              );
            })}
          </div>
        </div>

        {/* Live Preview */}
        {validCents && (!isInstallment || validCount) && (
          <div className="rounded-xl border border-stone-200 bg-stone-50 p-4 space-y-1.5">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-stone-400">
              Prévia do lançamento
            </p>
            {isInstallment ? (
              <>
                <p className="text-sm font-semibold text-stone-900 tabular-nums">
                  {parsedCount}x de {formatBRL(parsedCents)}{" "}
                  <span className="font-normal text-stone-500">
                    (total {formatBRL(totalPurchaseCents)})
                  </span>
                </p>
                <p className="text-xs text-stone-600 tabular-nums">
                  <strong>{debtor.name}</strong> vai dever{" "}
                  <strong className="text-teal-800">
                    {formatBRL(owedPerEntryCents)}/mês
                  </strong>{" "}
                  para <strong>{payer.name}</strong>
                  {endMonth
                    ? ` (${formatMonthLabel(startMonth)} até ${formatMonthLabel(endMonth)})`
                    : ""}
                  .
                </p>
              </>
            ) : (
              <p className="text-sm text-stone-700 tabular-nums">
                <strong>{debtor.name}</strong> vai dever{" "}
                <strong className="text-teal-800">
                  {formatBRL(owedPerEntryCents)}
                </strong>{" "}
                para <strong>{payer.name}</strong>
                {splitType === "split_50_50"
                  ? ` (metade de ${formatBRL(parsedCents)})`
                  : " (valor integral)"}
                .
              </p>
            )}
          </div>
        )}

        {formError && (
          <p className="rounded-xl bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-700 border border-rose-200">
            {formError}
          </p>
        )}

        <Button type="submit" size="lg" className="w-full" disabled={submitting}>
          {submitting
            ? "Salvando..."
            : isInstallment
            ? "Salvar parcelamento"
            : "Salvar gasto"}
        </Button>
      </form>
    </div>
  );
}
