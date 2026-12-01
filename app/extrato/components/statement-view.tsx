"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  ArrowDownLeft,
  ArrowUpRight,
  Bike,
  Car,
  CheckCircle2,
  HandCoins,
  Pencil,
  Plus,
  SlidersHorizontal,
  Trash2,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { MonthNavigator } from "@/components/month-navigator";
import { useProfile } from "@/components/profile-provider";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { formatBRL } from "@/lib/money";
import { getOtherSister, SISTERS, type EntryDTO } from "@/lib/types";
import {
  cn,
  formatMonthLabel,
  formatShortDateBR,
  getCurrentMonth,
  isValidYearMonth,
} from "@/lib/utils";
import { EditEntryDialog } from "./edit-entry-dialog";

type DirectionFilter = "all" | "incoming" | "outgoing";
type TypeFilter = "all" | "installment" | "single";
type StatusFilter = "all" | "pending" | "settled";

export function StatementView() {
  const { profile } = useProfile();
  const router = useRouter();
  const searchParams = useSearchParams();

  const monthParam = searchParams.get("month");
  const month = isValidYearMonth(monthParam) ? monthParam : getCurrentMonth();

  const [entries, setEntries] = React.useState<EntryDTO[]>([]);
  const [loading, setLoading] = React.useState(true);
  const [error, setError] = React.useState<string | null>(null);

  const [directionFilter, setDirectionFilter] =
    React.useState<DirectionFilter>("all");
  const [typeFilter, setTypeFilter] = React.useState<TypeFilter>("all");
  const [statusFilter, setStatusFilter] = React.useState<StatusFilter>("all");
  const [filterSheetOpen, setFilterSheetOpen] = React.useState(false);

  const [editingEntry, setEditingEntry] = React.useState<EntryDTO | null>(null);
  const [deletingEntry, setDeletingEntry] = React.useState<EntryDTO | null>(
    null
  );
  const [deletingBusy, setDeletingBusy] = React.useState(false);

  const loadEntries = React.useCallback(
    async (targetMonth: string) => {
      setLoading(true);
      setError(null);
      try {
        const res = await fetch(`/api/entries?month=${targetMonth}`, {
          cache: "no-store",
        });
        if (res.status === 401) {
          router.replace("/pin");
          return;
        }
        const json = await res.json();
        if (!res.ok) {
          setError(json.error || "Não foi possível carregar o extrato.");
          return;
        }
        setEntries(json.entries || []);
      } catch {
        setError("Erro de conexão ao carregar o extrato.");
      } finally {
        setLoading(false);
      }
    },
    [router]
  );

  React.useEffect(() => {
    void loadEntries(month);
  }, [month, loadEntries]);

  const handleMonthChange = (nextMonth: string) => {
    router.replace(`/extrato?month=${nextMonth}`, { scroll: false });
  };

  if (!profile) return null;

  const me = SISTERS[profile];
  const other = SISTERS[getOtherSister(profile)];

  const activeFilterCount =
    (directionFilter !== "all" ? 1 : 0) +
    (typeFilter !== "all" ? 1 : 0) +
    (statusFilter !== "all" ? 1 : 0);
  const hasActiveFilter = activeFilterCount > 0;

  const filteredEntries = entries.filter((entry) => {
    const isOwnOnly = entry.splitType === "full_payer";
    const isIncoming = !isOwnOnly && entry.paidBy === me.id;
    const isOutgoing = !isOwnOnly && entry.paidBy !== me.id;
    const isSettled = entry.settlementId !== null;

    if (directionFilter === "incoming" && !isIncoming) return false;
    if (directionFilter === "outgoing" && !isOutgoing) return false;
    if (typeFilter === "installment" && !entry.isInstallment) return false;
    if (typeFilter === "single" && entry.isInstallment) return false;
    if (statusFilter === "pending" && (isSettled || isOwnOnly)) return false;
    if (statusFilter === "settled" && !isSettled) return false;

    return true;
  });

  let incomingTotalCents = 0;
  let outgoingTotalCents = 0;
  for (const e of filteredEntries) {
    if (e.owedAmountCents === 0) continue;
    if (e.paidBy === me.id) {
      incomingTotalCents += e.owedAmountCents;
    } else {
      outgoingTotalCents += e.owedAmountCents;
    }
  }

  const handleDeleteSingle = async () => {
    if (!deletingEntry) return;
    setDeletingBusy(true);
    try {
      const res = await fetch(`/api/entries/${deletingEntry.id}`, {
        method: "DELETE",
      });
      const json = await res.json();
      if (!res.ok) {
        toast.error(json.error || "Não foi possível excluir.");
        return;
      }
      toast.success("Lançamento excluído.");
      setDeletingEntry(null);
      await loadEntries(month);
    } catch {
      toast.error("Erro de conexão ao excluir.");
    } finally {
      setDeletingBusy(false);
    }
  };

  const handleDeleteAllPendingInstallments = async () => {
    if (!deletingEntry) return;
    setDeletingBusy(true);
    try {
      const res = await fetch(`/api/expenses/${deletingEntry.expenseId}`, {
        method: "DELETE",
      });
      const json = await res.json();
      if (!res.ok) {
        toast.error(json.error || "Não foi possível excluir o parcelamento.");
        return;
      }
      const preserved = json.preservedSettledEntries ?? 0;
      toast.success(
        preserved > 0
          ? `Parcelas pendentes excluídas (${preserved} quitadas preservadas no histórico).`
          : "Parcelamento excluído por completo."
      );
      setDeletingEntry(null);
      await loadEntries(month);
    } catch {
      toast.error("Erro de conexão ao excluir parcelamento.");
    } finally {
      setDeletingBusy(false);
    }
  };

  const clearFilters = () => {
    setDirectionFilter("all");
    setTypeFilter("all");
    setStatusFilter("all");
  };

  return (
    <div className="space-y-4">
      <MonthNavigator month={month} onChange={handleMonthChange} />

      {/* Compact Summary Strip */}
      {!loading && !error && entries.length > 0 && (
        <div className="grid grid-cols-2 gap-3">
          <div className="rounded-2xl border border-stone-200 bg-white px-4 py-3 shadow-2xs">
            <p className="text-[11px] font-medium text-stone-500">
              {other.name} te deve
            </p>
            <p className="mt-0.5 text-lg font-bold text-emerald-700 tabular-nums">
              + {formatBRL(incomingTotalCents)}
            </p>
          </div>
          <div className="rounded-2xl border border-stone-200 bg-white px-4 py-3 shadow-2xs">
            <p className="text-[11px] font-medium text-stone-500">
              Você deve pra {other.name}
            </p>
            <p className="mt-0.5 text-lg font-bold text-rose-700 tabular-nums">
              − {formatBRL(outgoingTotalCents)}
            </p>
          </div>
        </div>
      )}

      {/* Mobile-First Filter Trigger + Desktop Inline Dropdowns */}
      {!loading && !error && entries.length > 0 && (
        <>
          {/* Mobile: compact thumb-friendly bar opening a bottom sheet */}
          <div className="flex items-center justify-between gap-2 sm:hidden">
            <span className="text-xs font-medium text-stone-500 pl-1 tabular-nums">
              {filteredEntries.length}{" "}
              {filteredEntries.length === 1 ? "lançamento" : "lançamentos"}
            </span>

            <div className="flex items-center gap-2">
              {hasActiveFilter && (
                <button
                  type="button"
                  onClick={clearFilters}
                  className="inline-flex h-11 items-center gap-1 rounded-xl px-3 text-xs font-medium text-stone-500 transition-colors hover:bg-stone-200/60 hover:text-stone-900 active:scale-95 cursor-pointer"
                >
                  <X className="h-3.5 w-3.5" />
                  Limpar
                </button>
              )}

              <button
                type="button"
                onClick={() => setFilterSheetOpen(true)}
                className={cn(
                  "inline-flex h-11 items-center gap-2 rounded-xl border px-3.5 text-xs font-semibold shadow-2xs transition-all active:scale-95 cursor-pointer",
                  hasActiveFilter
                    ? "border-teal-700 bg-teal-50/70 text-teal-900"
                    : "border-stone-200 bg-white text-stone-800 hover:bg-stone-50"
                )}
              >
                <SlidersHorizontal className="h-4 w-4 text-teal-700" />
                <span>Filtros</span>
                {hasActiveFilter && (
                  <span className="flex h-5 min-w-5 items-center justify-center rounded-full bg-teal-700 px-1.5 text-[11px] font-semibold text-white tabular-nums">
                    {activeFilterCount}
                  </span>
                )}
              </button>
            </div>
          </div>

          {/* Desktop: clean 3-column inline Select bar */}
          <div className="hidden sm:block rounded-2xl border border-stone-200 bg-white p-3 shadow-2xs space-y-2.5">
            <div className="flex items-center justify-between px-0.5">
              <div className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-stone-400">
                <SlidersHorizontal className="h-3 w-3" />
                Filtros
              </div>
              {hasActiveFilter && (
                <button
                  type="button"
                  onClick={clearFilters}
                  className="text-[11px] font-medium text-teal-700 hover:underline cursor-pointer"
                >
                  Limpar filtros
                </button>
              )}
            </div>

            <div className="grid grid-cols-3 gap-2">
              <Select
                value={directionFilter}
                onValueChange={(v) => setDirectionFilter(v as DirectionFilter)}
              >
                <SelectTrigger aria-label="Filtrar movimentação">
                  <SelectValue placeholder="Movimentação" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Todas movimentações</SelectItem>
                  <SelectItem value="incoming">{other.name} te deve</SelectItem>
                  <SelectItem value="outgoing">Você deve</SelectItem>
                </SelectContent>
              </Select>

              <Select
                value={typeFilter}
                onValueChange={(v) => setTypeFilter(v as TypeFilter)}
              >
                <SelectTrigger aria-label="Filtrar tipo">
                  <SelectValue placeholder="Tipo" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Todos os tipos</SelectItem>
                  <SelectItem value="installment">Parcelados</SelectItem>
                  <SelectItem value="single">À vista</SelectItem>
                </SelectContent>
              </Select>

              <Select
                value={statusFilter}
                onValueChange={(v) => setStatusFilter(v as StatusFilter)}
              >
                <SelectTrigger aria-label="Filtrar status">
                  <SelectValue placeholder="Status" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Todos status</SelectItem>
                  <SelectItem value="pending">Pendentes</SelectItem>
                  <SelectItem value="settled">Quitados</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          {/* Mobile Bottom Sheet for Filters */}
          <Dialog open={filterSheetOpen} onOpenChange={setFilterSheetOpen}>
            <DialogContent className="top-auto bottom-0 left-0 right-0 w-full max-w-none translate-x-0 translate-y-0 rounded-t-3xl rounded-b-none border-x-0 border-b-0 p-5 pb-[max(1.25rem,env(safe-area-inset-bottom))]">
              <div className="mx-auto mb-3 h-1 w-10 rounded-full bg-stone-200" />
              <DialogHeader>
                <DialogTitle>Filtrar extrato</DialogTitle>
                <DialogDescription>
                  Escolha os filtros para refinar as movimentações do mês
                </DialogDescription>
              </DialogHeader>

              <div className="mt-4 space-y-4">
                <div className="space-y-1.5">
                  <Label>Movimentação</Label>
                  <Select
                    value={directionFilter}
                    onValueChange={(v) =>
                      setDirectionFilter(v as DirectionFilter)
                    }
                  >
                    <SelectTrigger className="h-11 text-sm">
                      <SelectValue placeholder="Movimentação" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">Todas movimentações</SelectItem>
                      <SelectItem value="incoming">
                        {other.name} te deve
                      </SelectItem>
                      <SelectItem value="outgoing">Você deve</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-1.5">
                  <Label>Tipo</Label>
                  <Select
                    value={typeFilter}
                    onValueChange={(v) => setTypeFilter(v as TypeFilter)}
                  >
                    <SelectTrigger className="h-11 text-sm">
                      <SelectValue placeholder="Tipo" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">Todos os tipos</SelectItem>
                      <SelectItem value="installment">Parcelados</SelectItem>
                      <SelectItem value="single">À vista</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-1.5">
                  <Label>Status</Label>
                  <Select
                    value={statusFilter}
                    onValueChange={(v) => setStatusFilter(v as StatusFilter)}
                  >
                    <SelectTrigger className="h-11 text-sm">
                      <SelectValue placeholder="Status" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">Todos status</SelectItem>
                      <SelectItem value="pending">Pendentes</SelectItem>
                      <SelectItem value="settled">Quitados</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>

              <DialogFooter className="mt-6 flex-row gap-2">
                {hasActiveFilter && (
                  <Button
                    type="button"
                    variant="outline"
                    className="flex-1"
                    onClick={clearFilters}
                  >
                    Limpar
                  </Button>
                )}
                <Button
                  type="button"
                  className="flex-1"
                  onClick={() => setFilterSheetOpen(false)}
                >
                  Ver resultados ({filteredEntries.length})
                </Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>
        </>
      )}

      {/* Loading */}
      {loading && (
        <div className="rounded-2xl border border-stone-200 bg-white divide-y divide-stone-100 overflow-hidden">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="h-16 animate-pulse px-4 py-3.5" />
          ))}
        </div>
      )}

      {/* Error */}
      {!loading && error && (
        <div className="rounded-2xl border border-rose-200 bg-rose-50/70 p-5 text-center space-y-3">
          <p className="text-sm font-medium text-rose-800">{error}</p>
          <Button
            variant="outline"
            size="sm"
            onClick={() => void loadEntries(month)}
          >
            Tentar novamente
          </Button>
        </div>
      )}

      {/* Empty State */}
      {!loading && !error && entries.length === 0 && (
        <div className="rounded-2xl border border-dashed border-stone-300 bg-white/70 px-6 py-10 text-center space-y-4">
          <div className="space-y-1">
            <p className="text-sm font-semibold text-stone-900">
              Extrato vazio em {formatMonthLabel(month)}
            </p>
            <p className="text-xs text-stone-500">
              Nenhum gasto compartilhado ou parcela caiu neste mês ainda.
            </p>
          </div>
          <Button asChild>
            <Link href={`/novo?month=${month}`}>
              <Plus className="h-4 w-4" />
              Lançar gasto
            </Link>
          </Button>
        </div>
      )}

      {/* Filtered Empty */}
      {!loading &&
        !error &&
        entries.length > 0 &&
        filteredEntries.length === 0 && (
          <div className="rounded-2xl border border-stone-200 bg-white p-8 text-center space-y-2">
            <p className="text-sm font-medium text-stone-700">
              Nenhum lançamento corresponde aos filtros selecionados.
            </p>
            <button
              type="button"
              onClick={clearFilters}
              className="text-xs font-medium text-teal-700 hover:underline cursor-pointer"
            >
              Limpar filtros
            </button>
          </div>
        )}

      {/* Bank-Statement Style Ledger List */}
      {!loading && !error && filteredEntries.length > 0 && (
        <section className="rounded-2xl border border-stone-200 bg-white shadow-2xs overflow-hidden divide-y divide-stone-100">
          {filteredEntries.map((entry) => {
            const isOwnOnly = entry.splitType === "full_payer";
            const isPayment = entry.entryType === "payment";
            const isFuel = entry.category === "Combustível";
            const isMoto =
              isFuel &&
              (entry.vehicle === "moto" ||
                entry.description.toLowerCase().includes("moto"));
            const isIncoming = !isOwnOnly && entry.paidBy === me.id;
            const isSettled = entry.settlementId !== null;

            const displayTitle = isFuel ? "Abastecimento" : entry.description;

            const metaParts: string[] = [];
            if (!entry.isInstallment) {
              metaParts.push(formatShortDateBR(entry.date));
            }
            if (isFuel) {
              metaParts.push(isMoto ? "Moto" : "Carro");
            } else if (isPayment) {
              metaParts.push("Quitação parcial");
            } else {
              if (entry.category) {
                metaParts.push(entry.category);
              }
              metaParts.push(
                entry.splitType === "split_50_50"
                  ? "50/50"
                  : isOwnOnly
                  ? `100% ${SISTERS[entry.paidBy].name}`
                  : "Integral"
              );
            }

            return (
              <div
                key={entry.id}
                className="flex items-center justify-between gap-3 px-4 py-3.5 transition-colors hover:bg-stone-50/70"
              >
                {/* Left: Direction Icon + Description + Compact Meta */}
                <div className="flex items-center gap-3 min-w-0">
                  <div
                    className={cn(
                      "flex h-9 w-9 shrink-0 items-center justify-center rounded-full",
                      isFuel || isOwnOnly
                        ? entry.paidBy === "susanna"
                          ? "bg-pink-50 text-pink-600"
                          : "bg-blue-50 text-blue-600"
                        : isPayment
                        ? "bg-teal-50 text-teal-700"
                        : isSettled
                        ? "bg-stone-100 text-stone-400"
                        : isIncoming
                        ? "bg-emerald-50 text-emerald-700"
                        : "bg-rose-50 text-rose-700"
                    )}
                  >
                    {isFuel ? (
                      isMoto ? (
                        <Bike className="h-4 w-4" />
                      ) : (
                        <Car className="h-4 w-4" />
                      )
                    ) : isPayment ? (
                      <HandCoins className="h-4 w-4" />
                    ) : isIncoming ? (
                      <ArrowDownLeft className="h-4 w-4" />
                    ) : (
                      <ArrowUpRight className="h-4 w-4" />
                    )}
                  </div>

                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5">
                      <p
                        className={cn(
                          "text-sm font-medium truncate",
                          isSettled
                            ? "text-stone-400 line-through"
                            : "text-stone-900"
                        )}
                      >
                        {displayTitle}
                      </p>
                      {entry.isInstallment && (
                        <span className="shrink-0 rounded-full bg-stone-100 px-1.5 py-0.5 text-[10px] font-semibold text-stone-600 tabular-nums">
                          {entry.installmentNumber}/{entry.installmentTotal}
                        </span>
                      )}
                      {isSettled && (
                        <span className="inline-flex shrink-0 items-center gap-0.5 rounded-full bg-emerald-50 px-1.5 py-0.5 text-[10px] font-medium text-emerald-700">
                          <CheckCircle2 className="h-2.5 w-2.5" />
                          {entry.settlementMode === "offset"
                            ? "Abatido"
                            : "Quitado"}
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-stone-400 truncate">
                      {metaParts.join(" · ")}
                    </p>
                  </div>
                </div>

                {/* Right: Amount + Compact Row Actions */}
                <div className="flex items-center gap-2 shrink-0">
                  <div className="text-right">
                    <p
                      className={cn(
                        "text-sm font-semibold tabular-nums",
                        isOwnOnly
                          ? "text-stone-800"
                          : isSettled
                          ? "text-stone-400"
                          : isIncoming
                          ? "text-emerald-700"
                          : "text-rose-700"
                      )}
                    >
                      {isOwnOnly
                        ? formatBRL(entry.totalAmountCents)
                        : `${isIncoming ? "+" : "−"} ${formatBRL(entry.owedAmountCents)}`}
                    </p>
                    {entry.splitType === "split_50_50" && (
                      <p className="text-[11px] text-stone-400 tabular-nums">
                        de {formatBRL(entry.totalAmountCents)}
                      </p>
                    )}
                  </div>

                  {!isSettled && (
                    <div className="flex items-center gap-0.5 pl-1 border-l border-stone-100">
                      <button
                        type="button"
                        onClick={() => setEditingEntry(entry)}
                        aria-label="Editar lançamento"
                        title="Editar"
                        className="flex h-7 w-7 items-center justify-center rounded-lg text-stone-400 transition-colors hover:bg-stone-100 hover:text-stone-700 cursor-pointer"
                      >
                        <Pencil className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setDeletingEntry(entry)}
                        aria-label="Excluir lançamento"
                        title="Excluir"
                        className="flex h-7 w-7 items-center justify-center rounded-lg text-stone-400 transition-colors hover:bg-rose-50 hover:text-rose-600 cursor-pointer"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </section>
      )}

      {/* Edit Dialog */}
      <EditEntryDialog
        entry={editingEntry}
        onOpenChange={(open) => {
          if (!open) setEditingEntry(null);
        }}
        onSaved={() => void loadEntries(month)}
      />

      {/* Delete Confirmation Dialog */}
      <Dialog
        open={deletingEntry !== null}
        onOpenChange={(open) => {
          if (!open) setDeletingEntry(null);
        }}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>
              {deletingEntry?.isInstallment
                ? "Excluir parcelamento"
                : "Excluir lançamento"}
            </DialogTitle>
            <DialogDescription>
              {deletingEntry?.isInstallment
                ? `"${deletingEntry.description}" faz parte de um parcelamento (${deletingEntry.installmentNumber}/${deletingEntry.installmentTotal}). O que você deseja excluir?`
                : `Tem certeza que deseja excluir "${deletingEntry?.description}"? Essa ação não pode ser desfeita.`}
            </DialogDescription>
          </DialogHeader>

          <DialogFooter className="sm:flex-col sm:space-x-0">
            {deletingEntry?.isInstallment ? (
              <>
                <Button
                  variant="destructive-outline"
                  className="w-full"
                  disabled={deletingBusy}
                  onClick={() => void handleDeleteSingle()}
                >
                  Excluir só esta parcela ({deletingEntry.installmentNumber}/
                  {deletingEntry.installmentTotal})
                </Button>
                <Button
                  variant="destructive"
                  className="w-full"
                  disabled={deletingBusy}
                  onClick={() => void handleDeleteAllPendingInstallments()}
                >
                  Excluir todas as parcelas pendentes
                </Button>
                <Button
                  variant="outline"
                  className="w-full"
                  disabled={deletingBusy}
                  onClick={() => setDeletingEntry(null)}
                >
                  Cancelar
                </Button>
              </>
            ) : (
              <>
                <Button
                  variant="destructive"
                  className="w-full"
                  disabled={deletingBusy}
                  onClick={() => void handleDeleteSingle()}
                >
                  {deletingBusy ? "Excluindo..." : "Confirmar exclusão"}
                </Button>
                <Button
                  variant="outline"
                  className="w-full"
                  disabled={deletingBusy}
                  onClick={() => setDeletingEntry(null)}
                >
                  Cancelar
                </Button>
              </>
            )}
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
