"use client";

import * as React from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { centsToInputString, parseBRLToCents } from "@/lib/money";
import {
  CATEGORIES,
  getOtherSister,
  SISTERS,
  type CategoryName,
  type EntryDTO,
  type SisterId,
  type SplitType,
} from "@/lib/types";
import { cn } from "@/lib/utils";

interface EditEntryDialogProps {
  entry: EntryDTO | null;
  onOpenChange: (open: boolean) => void;
  onSaved: () => void;
}

export function EditEntryDialog({
  entry,
  onOpenChange,
  onSaved,
}: EditEntryDialogProps) {
  const [description, setDescription] = React.useState("");
  const [amountInput, setAmountInput] = React.useState("");
  const [paidBy, setPaidBy] = React.useState<SisterId>("susanna");
  const [splitType, setSplitType] = React.useState<SplitType>("split_50_50");
  const [date, setDate] = React.useState("");
  const [category, setCategory] = React.useState<CategoryName | null>(null);
  const [saving, setSaving] = React.useState(false);

  React.useEffect(() => {
    if (entry) {
      setDescription(entry.description);
      setAmountInput(centsToInputString(entry.totalAmountCents));
      setPaidBy(entry.paidBy);
      setSplitType(entry.splitType);
      setDate(entry.date);
      setCategory((entry.category as CategoryName | null) ?? null);
    }
  }, [entry]);

  if (!entry) return null;

  const debtor = SISTERS[getOtherSister(paidBy)];

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const totalAmountCents = parseBRLToCents(amountInput);
    if (!Number.isFinite(totalAmountCents) || totalAmountCents <= 0) {
      toast.error("Informe um valor válido.");
      return;
    }

    setSaving(true);
    try {
      const res = await fetch(`/api/entries/${entry.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          description: description.trim(),
          category,
          paidBy,
          splitType,
          totalAmountCents,
          ...(entry.isInstallment ? {} : { date }),
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        toast.error(json.error || "Não foi possível atualizar o lançamento.");
        return;
      }
      toast.success("Lançamento atualizado!");
      onOpenChange(false);
      onSaved();
    } catch {
      toast.error("Erro de conexão ao atualizar.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog open={entry !== null} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>
            {entry.isInstallment
              ? `Editar parcela ${entry.installmentNumber}/${entry.installmentTotal}`
              : "Editar lançamento"}
          </DialogTitle>
          <DialogDescription>
            {entry.isInstallment
              ? "As alterações valem apenas para esta parcela."
              : "Atualize os dados deste gasto."}
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="mt-4 space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="edit-desc">Descrição</Label>
            <Input
              id="edit-desc"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              required
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label htmlFor="edit-amount">
                {entry.isInstallment ? "Valor da parcela (R$)" : "Valor (R$)"}
              </Label>
              <Input
                id="edit-amount"
                inputMode="decimal"
                value={amountInput}
                onChange={(e) => setAmountInput(e.target.value)}
                className="tabular-nums"
                required
              />
            </div>

            {!entry.isInstallment && (
              <div className="space-y-1.5">
                <Label htmlFor="edit-date">Data</Label>
                <Input
                  id="edit-date"
                  type="date"
                  value={date}
                  onChange={(e) => setDate(e.target.value)}
                  required
                />
              </div>
            )}
          </div>

          <div className="grid grid-cols-2 gap-2">
            {(["susanna", "pietrah"] as const).map((id) => (
              <button
                key={id}
                type="button"
                onClick={() => setPaidBy(id)}
                className={cn(
                  "rounded-xl border px-3 py-2 text-xs font-medium cursor-pointer",
                  paidBy === id
                    ? "border-teal-700 bg-teal-50/60 text-teal-900"
                    : "border-stone-200 bg-white text-stone-600"
                )}
              >
                Pago por {SISTERS[id].name}
              </button>
            ))}
          </div>

          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => setSplitType("split_50_50")}
              className={cn(
                "rounded-xl border px-3 py-2 text-xs font-medium cursor-pointer",
                splitType === "split_50_50"
                  ? "border-teal-700 bg-teal-50/60 text-teal-900"
                  : "border-stone-200 bg-white text-stone-600"
              )}
            >
              Dividir 50/50
            </button>
            <button
              type="button"
              onClick={() => setSplitType("full_other")}
              className={cn(
                "rounded-xl border px-3 py-2 text-xs font-medium cursor-pointer",
                splitType === "full_other"
                  ? "border-teal-700 bg-teal-50/60 text-teal-900"
                  : "border-stone-200 bg-white text-stone-600"
              )}
            >
              100% da {debtor.name}
            </button>
          </div>

          <div className="flex flex-wrap gap-1.5">
            {CATEGORIES.map((cat) => {
              const active = category === cat;
              return (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setCategory(active ? null : cat)}
                  className={cn(
                    "rounded-full border px-2.5 py-1 text-[11px] font-medium cursor-pointer",
                    active
                      ? "border-teal-700 bg-teal-700 text-white"
                      : "border-stone-200 bg-stone-50 text-stone-600"
                  )}
                >
                  {cat}
                </button>
              );
            })}
          </div>

          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
              disabled={saving}
            >
              Cancelar
            </Button>
            <Button type="submit" disabled={saving}>
              {saving ? "Salvando..." : "Salvar alterações"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
