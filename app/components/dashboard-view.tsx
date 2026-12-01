"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  ArrowDownLeft,
  ArrowRight,
  ArrowUpRight,
  Bike,
  Car,
  CheckCircle2,
  Fuel,
  HandCoins,
  PieChart,
  Plus,
  RotateCcw,
  Users,
} from "lucide-react";
import { toast } from "sonner";
import { MonthNavigator } from "@/components/month-navigator";
import { useProfile } from "@/components/profile-provider";
import { Button } from "@/components/ui/button";
import { formatBRL } from "@/lib/money";
import {
  getOtherSister,
  SISTERS,
  type DashboardSummaryDTO,
  type SettlementDTO,
} from "@/lib/types";
import {
  cn,
  formatMonthLabel,
  formatShortDateBR,
  getCurrentMonth,
  isValidYearMonth,
} from "@/lib/utils";

export function DashboardView() {
  const { profile } = useProfile();
  const router = useRouter();
  const searchParams = useSearchParams();

  const monthParam = searchParams.get("month");
  const month = isValidYearMonth(monthParam) ? monthParam : getCurrentMonth();

  const [data, setData] = React.useState<DashboardSummaryDTO | null>(null);
  const [loading, setLoading] = React.useState(true);
  const [error, setError] = React.useState<string | null>(null);
  const [busyAction, setBusyAction] = React.useState<string | null>(null);

  const loadDashboard = React.useCallback(
    async (targetMonth: string) => {
      setLoading(true);
      setError(null);
      try {
        const res = await fetch(`/api/dashboard?month=${targetMonth}`, {
          cache: "no-store",
        });
        if (res.status === 401) {
          router.replace("/pin");
          return;
        }
        const json = await res.json();
        if (!res.ok) {
          setError(json.error || "Não foi possível carregar o resumo.");
          return;
        }
        setData(json);
      } catch {
        setError("Erro de conexão ao carregar o resumo.");
      } finally {
        setLoading(false);
      }
    },
    [router]
  );

  React.useEffect(() => {
    void loadDashboard(month);
  }, [month, loadDashboard]);

  const handleMonthChange = (nextMonth: string) => {
    router.replace(`/?month=${nextMonth}`, { scroll: false });
  };

  if (!profile) return null;

  const me = SISTERS[profile];
  const other = SISTERS[getOtherSister(profile)];

  const otherOwesMeCents = data
    ? profile === "susanna"
      ? data.unsettled.pietrahOwesSusannaCents
      : data.unsettled.susannaOwesPietrahCents
    : 0;
  const iOweOtherCents = data
    ? profile === "susanna"
      ? data.unsettled.susannaOwesPietrahCents
      : data.unsettled.pietrahOwesSusannaCents
    : 0;

  const pendingCount = data
    ? data.unsettled.susannaOwesCount + data.unsettled.pietrahOwesCount
    : 0;

  // Automatic net balance (already offset)
  const netCents = otherOwesMeCents - iOweOtherCents;
  const hasBothSides = otherOwesMeCents > 0 && iOweOtherCents > 0;

  const handleSettleMonth = async () => {
    if (pendingCount === 0) return;
    setBusyAction("settle");
    try {
      const payload = hasBothSides
        ? {
            month,
            mode: "offset" as const,
            settledBy: profile,
          }
        : {
            month,
            mode: "separate" as const,
            direction:
              data!.unsettled.susannaOwesPietrahCents > 0
                ? ("susanna_to_pietrah" as const)
                : ("pietrah_to_susanna" as const),
            settledBy: profile,
          };

      const res = await fetch("/api/settlements", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const json = await res.json();
      if (!res.ok) {
        toast.error(json.error || "Não foi possível quitar o mês.");
        return;
      }
      toast.success("Mês quitado com sucesso!");
      await loadDashboard(month);
    } catch {
      toast.error("Erro de conexão ao quitar o mês.");
    } finally {
      setBusyAction(null);
    }
  };

  const handleUndoSettlement = async (settlement: SettlementDTO) => {
    setBusyAction(`undo-${settlement.id}`);
    try {
      const res = await fetch(`/api/settlements/${settlement.id}`, {
        method: "DELETE",
      });
      const json = await res.json();
      if (!res.ok) {
        toast.error(json.error || "Não foi possível desfazer a quitação.");
        return;
      }
      toast.success("Quitação desfeita. Os lançamentos voltaram para pendente.");
      await loadDashboard(month);
    } catch {
      toast.error("Erro de conexão ao desfazer quitação.");
    } finally {
      setBusyAction(null);
    }
  };

  const describeSettlement = (s: SettlementDTO) => {
    if (s.mode === "offset") {
      if (s.direction === "even") {
        return "Abatimento em empate (R$ 0,00 de diferença)";
      }
      const payerName =
        s.direction === "susanna_to_pietrah" ? "Susanna" : "Pietrah";
      const receiverName =
        s.direction === "susanna_to_pietrah" ? "Pietrah" : "Susanna";
      return `Abatido · ${payerName} acertou ${formatBRL(s.netAmountCents)} pra ${receiverName}`;
    }

    const payerName =
      s.direction === "susanna_to_pietrah" ? "Susanna" : "Pietrah";
    const receiverName =
      s.direction === "susanna_to_pietrah" ? "Pietrah" : "Susanna";
    return `${payerName} pagou ${formatBRL(s.netAmountCents)} pra ${receiverName}`;
  };

  const totalMonthCents = data?.byPerson.totalMonthCents ?? 0;
  const susannaPct =
    totalMonthCents > 0
      ? Math.round((data!.byPerson.susannaPaidCents / totalMonthCents) * 100)
      : 0;
  const pietrahPct = totalMonthCents > 0 ? 100 - susannaPct : 0;

  return (
    <div className="space-y-4">
      <MonthNavigator month={month} onChange={handleMonthChange} />

      {/* Loading State */}
      {loading && (
        <div className="space-y-4">
          <div className="h-44 animate-pulse rounded-2xl border border-stone-200 bg-white p-5" />
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="h-44 animate-pulse rounded-2xl border border-stone-200 bg-white p-5" />
            <div className="h-44 animate-pulse rounded-2xl border border-stone-200 bg-white p-5" />
          </div>
        </div>
      )}

      {/* Error State */}
      {!loading && error && (
        <div className="rounded-2xl border border-rose-200 bg-rose-50/70 p-5 text-center space-y-3">
          <p className="text-sm font-medium text-rose-800">{error}</p>
          <Button
            variant="outline"
            size="sm"
            onClick={() => void loadDashboard(month)}
          >
            Tentar novamente
          </Button>
        </div>
      )}

      {/* Loaded Content */}
      {!loading && !error && data && (
        <>
          {/* Hero Net Balance Card (Automatic Offset) */}
          <section className="rounded-2xl border border-stone-800 bg-stone-900 p-6 text-white shadow-md space-y-5">
            <div className="flex items-start justify-between gap-4">
              <div className="space-y-1.5">
                <p className="text-sm font-medium text-stone-300">
                  {pendingCount === 0
                    ? data.totalEntriesCount > 0
                      ? "Tudo quitado neste mês"
                      : "Saldo líquido do mês"
                    : netCents > 0
                    ? `${other.name} deve pra você`
                    : netCents < 0
                    ? `Você deve pra ${other.name}`
                    : "Saldo empatado neste mês"}
                </p>

                <p
                  className={cn(
                    "text-4xl sm:text-5xl font-bold tracking-tight tabular-nums",
                    pendingCount === 0
                      ? "text-white"
                      : netCents > 0
                      ? "text-emerald-400"
                      : netCents < 0
                      ? "text-rose-400"
                      : "text-white"
                  )}
                >
                  {formatBRL(Math.abs(netCents))}
                </p>
              </div>

              <div
                className={cn(
                  "flex h-11 w-11 shrink-0 items-center justify-center rounded-full",
                  pendingCount === 0
                    ? "bg-emerald-500/15 text-emerald-400"
                    : netCents > 0
                    ? "bg-emerald-500/15 text-emerald-400"
                    : netCents < 0
                    ? "bg-rose-500/15 text-rose-400"
                    : "bg-stone-800 text-stone-300"
                )}
              >
                {pendingCount === 0 ? (
                  <CheckCircle2 className="h-5 w-5" />
                ) : netCents >= 0 ? (
                  <ArrowDownLeft className="h-5 w-5" />
                ) : (
                  <ArrowUpRight className="h-5 w-5" />
                )}
              </div>
            </div>

            {pendingCount > 0 && (
              <Button
                size="lg"
                className="w-full bg-teal-600 text-white hover:bg-teal-500"
                disabled={busyAction !== null}
                onClick={() => void handleSettleMonth()}
              >
                <CheckCircle2 className="h-4 w-4" />
                {busyAction === "settle" ? "Quitando..." : "Quitar mês"}
              </Button>
            )}
          </section>

          {/* Last Refueling Strip: Carro & Moto */}
          <section className="space-y-2">
            <p className="px-1 text-[11px] font-medium uppercase tracking-wider text-stone-400">
              Último abastecimento
            </p>
            <div className="grid grid-cols-2 gap-3">
              <div className="rounded-2xl border border-stone-200 bg-white px-4 py-3.5 shadow-2xs space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 text-xs font-medium text-stone-500">
                    <Car className="h-3.5 w-3.5 text-stone-400" />
                    Carro
                  </span>
                  {data.fuel.lastCarro && (
                    <span className="text-[11px] text-stone-400 tabular-nums">
                      {formatShortDateBR(data.fuel.lastCarro.date)}
                    </span>
                  )}
                </div>

                {data.fuel.lastCarro ? (
                  <div className="flex items-baseline justify-between gap-2">
                    <span className="inline-flex items-center gap-1.5 text-sm font-semibold text-stone-900 truncate">
                      <span
                        className={cn(
                          "h-2 w-2 shrink-0 rounded-full",
                          data.fuel.lastCarro.paidBy === "susanna"
                            ? "bg-pink-500"
                            : "bg-blue-500"
                        )}
                      />
                      {SISTERS[data.fuel.lastCarro.paidBy].name}
                    </span>
                    <span className="text-sm font-bold text-stone-900 tabular-nums shrink-0">
                      {formatBRL(data.fuel.lastCarro.amountCents)}
                    </span>
                  </div>
                ) : (
                  <p className="text-xs text-stone-400">Sem registro</p>
                )}
              </div>

              <div className="rounded-2xl border border-stone-200 bg-white px-4 py-3.5 shadow-2xs space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 text-xs font-medium text-stone-500">
                    <Bike className="h-3.5 w-3.5 text-stone-400" />
                    Moto
                  </span>
                  {data.fuel.lastMoto && (
                    <span className="text-[11px] text-stone-400 tabular-nums">
                      {formatShortDateBR(data.fuel.lastMoto.date)}
                    </span>
                  )}
                </div>

                {data.fuel.lastMoto ? (
                  <div className="flex items-baseline justify-between gap-2">
                    <span className="inline-flex items-center gap-1.5 text-sm font-semibold text-stone-900 truncate">
                      <span
                        className={cn(
                          "h-2 w-2 shrink-0 rounded-full",
                          data.fuel.lastMoto.paidBy === "susanna"
                            ? "bg-pink-500"
                            : "bg-blue-500"
                        )}
                      />
                      {SISTERS[data.fuel.lastMoto.paidBy].name}
                    </span>
                    <span className="text-sm font-bold text-stone-900 tabular-nums shrink-0">
                      {formatBRL(data.fuel.lastMoto.amountCents)}
                    </span>
                  </div>
                ) : (
                  <p className="text-xs text-stone-400">Sem registro</p>
                )}
              </div>
            </div>
          </section>

          {/* Analytics Dashboards: By Category & By Person */}
          {data.totalEntriesCount > 0 && (
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              {/* Spending by Category */}
              <section className="rounded-2xl border border-stone-200 bg-white p-4 shadow-2xs space-y-3.5">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <PieChart className="h-4 w-4 text-teal-700" />
                    <h2 className="text-sm font-semibold text-stone-900">
                      Gastos por categoria
                    </h2>
                  </div>
                  <span className="text-xs font-medium text-stone-400 tabular-nums">
                    {formatBRL(totalMonthCents)}
                  </span>
                </div>

                <div className="space-y-3">
                  {data.byCategory.map((item) => {
                    const pct =
                      totalMonthCents > 0
                        ? Math.round(
                            (item.totalAmountCents / totalMonthCents) * 100
                          )
                        : 0;
                    return (
                      <div key={item.category} className="space-y-1">
                        <div className="flex items-center justify-between gap-2 text-xs">
                          <span className="font-medium text-stone-700 truncate">
                            {item.category}
                          </span>
                          <span className="shrink-0 text-stone-900 font-semibold tabular-nums">
                            {formatBRL(item.totalAmountCents)}{" "}
                            <span className="font-normal text-stone-400">
                              ({pct}%)
                            </span>
                          </span>
                        </div>
                        <div className="h-2 w-full overflow-hidden rounded-full bg-stone-100">
                          <div
                            className="h-full rounded-full bg-teal-700 transition-all duration-300"
                            style={{ width: `${Math.max(pct, 2)}%` }}
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
              </section>

              {/* Spending by Person (Donut Chart) */}
              <section className="rounded-2xl border border-stone-200 bg-white p-4 shadow-2xs flex flex-col justify-between space-y-4">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Users className="h-4 w-4 text-teal-700" />
                    <h2 className="text-sm font-semibold text-stone-900">
                      Gastos por pessoa
                    </h2>
                  </div>
                  <span className="text-[11px] text-stone-400">
                    Pago no mês
                  </span>
                </div>

                {/* SVG Donut Chart */}
                <div className="flex flex-col items-center justify-center py-1">
                  <div className="relative h-32 w-32">
                    <svg
                      viewBox="0 0 112 112"
                      className="h-full w-full -rotate-90"
                      role="img"
                      aria-label={`Susanna ${susannaPct}%, Pietrah ${pietrahPct}%`}
                    >
                      <circle
                        cx="56"
                        cy="56"
                        r="42"
                        fill="none"
                        stroke="#e7e5e4"
                        strokeWidth="14"
                      />
                      {pietrahPct > 0 && (
                        <circle
                          cx="56"
                          cy="56"
                          r="42"
                          fill="none"
                          stroke="#3b82f6"
                          strokeWidth="14"
                          strokeDasharray={`${2 * Math.PI * 42} ${2 * Math.PI * 42}`}
                        />
                      )}
                      {susannaPct > 0 && (
                        <circle
                          cx="56"
                          cy="56"
                          r="42"
                          fill="none"
                          stroke="#ec4899"
                          strokeWidth="14"
                          strokeDasharray={`${(susannaPct / 100) * 2 * Math.PI * 42} ${2 * Math.PI * 42}`}
                          strokeLinecap="butt"
                        />
                      )}
                    </svg>
                    <div className="absolute inset-0 flex flex-col items-center justify-center text-center px-2">
                      <span className="text-[10px] font-medium uppercase tracking-wider text-stone-400">
                        Total
                      </span>
                      <span className="text-xs font-bold text-stone-900 tabular-nums leading-tight">
                        {formatBRL(totalMonthCents)}
                      </span>
                    </div>
                  </div>
                </div>

                <div className="space-y-2 border-t border-stone-100 pt-3">
                  <div className="flex items-center justify-between text-xs">
                    <div className="flex items-center gap-2">
                      <span className="h-2.5 w-2.5 rounded-full bg-pink-500" />
                      <span className="font-medium text-stone-800">
                        Susanna
                      </span>
                    </div>
                    <span className="font-semibold text-stone-900 tabular-nums">
                      {formatBRL(data.byPerson.susannaPaidCents)}{" "}
                      <span className="font-normal text-stone-400">
                        ({susannaPct}%)
                      </span>
                    </span>
                  </div>

                  <div className="flex items-center justify-between text-xs">
                    <div className="flex items-center gap-2">
                      <span className="h-2.5 w-2.5 rounded-full bg-blue-500" />
                      <span className="font-medium text-stone-800">
                        Pietrah
                      </span>
                    </div>
                    <span className="font-semibold text-stone-900 tabular-nums">
                      {formatBRL(data.byPerson.pietrahPaidCents)}{" "}
                      <span className="font-normal text-stone-400">
                        ({pietrahPct}%)
                      </span>
                    </span>
                  </div>
                </div>
              </section>
            </div>
          )}

          {/* Fuel Chart Card */}
          {data.fuel.totalCents > 0 && (
            <section className="rounded-2xl border border-stone-200 bg-white p-4 shadow-2xs space-y-3.5">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Fuel className="h-4 w-4 text-teal-700" />
                  <h2 className="text-sm font-semibold text-stone-900">
                    Combustível
                  </h2>
                </div>
                <span className="text-xs font-semibold text-stone-900 tabular-nums">
                  {formatBRL(data.fuel.totalCents)}
                </span>
              </div>

              {(() => {
                const carroPct = Math.round(
                  (data.fuel.carroCents / data.fuel.totalCents) * 100
                );
                const motoPct = 100 - carroPct;

                const carroSusannaPct =
                  data.fuel.carroCents > 0
                    ? Math.round(
                        (data.fuel.carroSusannaCents / data.fuel.carroCents) *
                          100
                      )
                    : 0;
                const carroPietrahPct =
                  data.fuel.carroCents > 0 ? 100 - carroSusannaPct : 0;

                const motoSusannaPct =
                  data.fuel.motoCents > 0
                    ? Math.round(
                        (data.fuel.motoSusannaCents / data.fuel.motoCents) * 100
                      )
                    : 0;
                const motoPietrahPct =
                  data.fuel.motoCents > 0 ? 100 - motoSusannaPct : 0;

                return (
                  <div className="space-y-3">
                    {/* Carro */}
                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between text-xs">
                        <span className="inline-flex items-center gap-1.5 font-medium text-stone-700">
                          <Car className="h-3.5 w-3.5 text-stone-500" />
                          Carro
                        </span>
                        <span className="font-semibold text-stone-900 tabular-nums">
                          {formatBRL(data.fuel.carroCents)}
                        </span>
                      </div>
                      <div className="h-2.5 w-full overflow-hidden rounded-full bg-stone-100">
                        {data.fuel.carroCents > 0 && (
                          <div
                            className="h-full overflow-hidden rounded-full flex transition-all duration-300"
                            style={{ width: `${Math.max(carroPct, 4)}%` }}
                          >
                            {carroSusannaPct > 0 && (
                              <div
                                className="h-full bg-pink-500"
                                style={{ width: `${carroSusannaPct}%` }}
                              />
                            )}
                            {carroPietrahPct > 0 && (
                              <div
                                className="h-full bg-blue-500"
                                style={{ width: `${carroPietrahPct}%` }}
                              />
                            )}
                          </div>
                        )}
                      </div>
                    </div>

                    {/* Moto */}
                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between text-xs">
                        <span className="inline-flex items-center gap-1.5 font-medium text-stone-700">
                          <Bike className="h-3.5 w-3.5 text-stone-500" />
                          Moto
                        </span>
                        <span className="font-semibold text-stone-900 tabular-nums">
                          {formatBRL(data.fuel.motoCents)}
                        </span>
                      </div>
                      <div className="h-2.5 w-full overflow-hidden rounded-full bg-stone-100">
                        {data.fuel.motoCents > 0 && (
                          <div
                            className="h-full overflow-hidden rounded-full flex transition-all duration-300"
                            style={{ width: `${Math.max(motoPct, 4)}%` }}
                          >
                            {motoSusannaPct > 0 && (
                              <div
                                className="h-full bg-pink-500"
                                style={{ width: `${motoSusannaPct}%` }}
                              />
                            )}
                            {motoPietrahPct > 0 && (
                              <div
                                className="h-full bg-blue-500"
                                style={{ width: `${motoPietrahPct}%` }}
                              />
                            )}
                          </div>
                        )}
                      </div>
                    </div>

                    {/* Single clean legend */}
                    <div className="flex items-center gap-4 border-t border-stone-100 pt-2.5 text-[11px] text-stone-500">
                      <span className="inline-flex items-center gap-1.5">
                        <span className="h-2 w-2 rounded-full bg-pink-500" />
                        Susanna
                      </span>
                      <span className="inline-flex items-center gap-1.5">
                        <span className="h-2 w-2 rounded-full bg-blue-500" />
                        Pietrah
                      </span>
                    </div>
                  </div>
                );
              })()}
            </section>
          )}

          {/* Settlements recorded in this month */}
          {data.settlements.length > 0 && (
            <section className="rounded-2xl border border-stone-200 bg-white p-4 shadow-2xs space-y-2.5">
              <p className="text-xs font-semibold uppercase tracking-wider text-stone-400">
                Acertos registrados em {formatMonthLabel(month)}
              </p>
              <div className="divide-y divide-stone-100">
                {data.settlements.map((s) => (
                  <div
                    key={s.id}
                    className="flex items-center justify-between gap-3 py-2.5 first:pt-0 last:pb-0"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />
                      <p className="text-xs font-medium text-stone-700 truncate">
                        {describeSettlement(s)}
                      </p>
                    </div>
                    <button
                      type="button"
                      disabled={busyAction !== null}
                      onClick={() => void handleUndoSettlement(s)}
                      className="inline-flex shrink-0 items-center gap-1 rounded-lg px-2 py-1 text-xs font-medium text-stone-500 transition-colors hover:bg-stone-100 hover:text-stone-900 disabled:opacity-50 cursor-pointer"
                    >
                      <RotateCcw className="h-3 w-3" />
                      Desfazer
                    </button>
                  </div>
                ))}
              </div>
            </section>
          )}

          {/* Recent Entries or Empty State */}
          {data.totalEntriesCount === 0 ? (
            <section className="rounded-2xl border border-dashed border-stone-300 bg-white/70 px-6 py-10 text-center space-y-4">
              <div className="space-y-1">
                <p className="text-sm font-semibold text-stone-900">
                  Nenhum gasto em {formatMonthLabel(month)}
                </p>
                <p className="text-xs text-stone-500 max-w-xs mx-auto">
                  Lance uma conta dividida ou parcelada entre você e {other.name}{" "}
                  para começar a acompanhar o mês.
                </p>
              </div>
              <Button asChild>
                <Link href={`/novo?month=${month}`}>
                  <Plus className="h-4 w-4" />
                  Lançar primeiro gasto
                </Link>
              </Button>
            </section>
          ) : (
            <section className="rounded-2xl border border-stone-200 bg-white p-4 shadow-2xs space-y-3">
              <div className="flex items-center justify-between">
                <h2 className="text-sm font-semibold text-stone-900">
                  Últimos lançamentos
                </h2>
                <Link
                  href={`/extrato?month=${month}`}
                  aria-label="Ver extrato"
                  className="flex h-8 w-8 items-center justify-center rounded-lg text-teal-700 transition-colors hover:bg-teal-50 hover:text-teal-800"
                >
                  <ArrowRight className="h-4 w-4" />
                </Link>
              </div>

              <div className="divide-y divide-stone-100">
                {data.recentEntries.map((entry) => {
                  const isOwnOnly = entry.splitType === "full_payer";
                  const isPayment = entry.entryType === "payment";
                  const isFuel = entry.category === "Combustível";
                  const isMoto =
                    isFuel &&
                    (entry.vehicle === "moto" ||
                      entry.description.toLowerCase().includes("moto"));
                  const isIncoming = !isOwnOnly && entry.paidBy === me.id;
                  const isSettled = entry.settlementId !== null;
                  const displayTitle = isFuel
                    ? "Abastecimento"
                    : entry.description;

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
                      className="flex items-center justify-between gap-3 py-3 first:pt-1 last:pb-1"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <div
                          className={cn(
                            "flex h-8 w-8 shrink-0 items-center justify-center rounded-full",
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
                              <Bike className="h-3.5 w-3.5" />
                            ) : (
                              <Car className="h-3.5 w-3.5" />
                            )
                          ) : isPayment ? (
                            <HandCoins className="h-3.5 w-3.5" />
                          ) : isIncoming ? (
                            <ArrowDownLeft className="h-3.5 w-3.5" />
                          ) : (
                            <ArrowUpRight className="h-3.5 w-3.5" />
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
                          </div>
                          <p className="text-xs text-stone-400 truncate">
                            {metaParts.join(" · ")}
                          </p>
                        </div>
                      </div>

                      <div className="text-right shrink-0">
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
                    </div>
                  );
                })}
              </div>
            </section>
          )}
        </>
      )}
    </div>
  );
}
