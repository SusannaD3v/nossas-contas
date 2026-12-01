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

interface SettlementDayDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  currentDay: number;
  onSaved: (newDay: number) => void;
}

export function SettlementDayDialog({
  open,
  onOpenChange,
  currentDay,
  onSaved,
}: SettlementDayDialogProps) {
  const [day, setDay] = React.useState(String(currentDay));
  const [saving, setSaving] = React.useState(false);

  React.useEffect(() => {
    if (open) {
      setDay(String(currentDay));
    }
  }, [open, currentDay]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const numericDay = Number(day);
    if (!Number.isInteger(numericDay) || numericDay < 1 || numericDay > 28) {
      toast.error("Escolha um dia entre 1 e 28.");
      return;
    }

    setSaving(true);
    try {
      const res = await fetch("/api/settings", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ settlementDay: numericDay }),
      });
      const data = await res.json();
      if (!res.ok) {
        toast.error(data.error || "Erro ao salvar dia de acerto.");
        return;
      }
      toast.success(`Dia de acerto atualizado para todo dia ${numericDay}.`);
      onSaved(numericDay);
      onOpenChange(false);
    } catch {
      toast.error("Erro de conexão ao salvar.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Dia de acerto mensal</DialogTitle>
          <DialogDescription>
            Defina o dia combinado entre vocês duas para fechar e pagar as contas do mês.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="mt-4 space-y-4">
          <div className="space-y-2">
            <Label htmlFor="settlement-day">Dia do mês (1 a 28)</Label>
            <Input
              id="settlement-day"
              type="number"
              min={1}
              max={28}
              inputMode="numeric"
              value={day}
              onChange={(e) => setDay(e.target.value)}
              required
            />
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
              {saving ? "Salvando..." : "Salvar"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
