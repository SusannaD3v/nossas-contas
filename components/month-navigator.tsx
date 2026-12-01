"use client";

import * as React from "react";
import { ChevronDown, ChevronLeft, ChevronRight } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  addMonths,
  cn,
  formatMonthLabel,
  getCurrentMonth,
} from "@/lib/utils";

const SHORT_MONTHS = [
  "Jan",
  "Fev",
  "Mar",
  "Abr",
  "Mai",
  "Jun",
  "Jul",
  "Ago",
  "Set",
  "Out",
  "Nov",
  "Dez",
] as const;

interface MonthNavigatorProps {
  month: string;
  onChange: (nextMonth: string) => void;
}

export function MonthNavigator({ month, onChange }: MonthNavigatorProps) {
  const currentMonth = getCurrentMonth();
  const [currentYearNum, currentMonthNum] = currentMonth.split("-").map(Number);
  const [selectedYearNum, selectedMonthNum] = month.split("-").map(Number);

  const [open, setOpen] = React.useState(false);
  const [viewMode, setViewMode] = React.useState<"months" | "years">("months");
  const [pickerYear, setPickerYear] = React.useState(selectedYearNum);

  React.useEffect(() => {
    if (open) {
      setPickerYear(selectedYearNum);
      setViewMode("months");
    }
  }, [open, selectedYearNum]);

  const handleSelectMonth = (monthIndex: number) => {
    const mm = String(monthIndex + 1).padStart(2, "0");
    onChange(`${pickerYear}-${mm}`);
    setOpen(false);
  };

  const handleSelectYear = (year: number) => {
    setPickerYear(year);
    setViewMode("months");
  };

  const handleGoToday = () => {
    onChange(currentMonth);
    setOpen(false);
  };

  // 12-year range centered around pickerYear
  const yearStart = Math.floor(pickerYear / 12) * 12;
  const yearsGrid = Array.from({ length: 12 }, (_, i) => yearStart + i);

  return (
    <>
      <div className="flex items-center justify-between rounded-2xl border border-stone-200 bg-white px-2 py-1.5 shadow-2xs">
        <button
          type="button"
          onClick={() => onChange(addMonths(month, -1))}
          aria-label="Mês anterior"
          className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-stone-600 transition-colors hover:bg-stone-100 hover:text-stone-900 active:scale-95 cursor-pointer"
        >
          <ChevronLeft className="h-5 w-5" />
        </button>

        <button
          type="button"
          onClick={() => setOpen(true)}
          aria-label="Selecionar mês e ano"
          className="flex flex-1 items-center justify-center gap-1.5 rounded-xl py-2 px-3 text-sm font-semibold text-stone-900 transition-colors hover:bg-stone-50 active:scale-[0.98] cursor-pointer"
        >
          <span className="capitalize">{formatMonthLabel(month)}</span>
          <ChevronDown className="h-4 w-4 text-stone-400" />
        </button>

        <button
          type="button"
          onClick={() => onChange(addMonths(month, 1))}
          aria-label="Próximo mês"
          className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-stone-600 transition-colors hover:bg-stone-100 hover:text-stone-900 active:scale-95 cursor-pointer"
        >
          <ChevronRight className="h-5 w-5" />
        </button>
      </div>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="top-auto bottom-0 left-0 right-0 w-full max-w-none translate-x-0 translate-y-0 rounded-t-3xl rounded-b-none border-x-0 border-b-0 p-5 pb-[max(1.25rem,env(safe-area-inset-bottom))] sm:top-1/2 sm:bottom-auto sm:left-1/2 sm:right-auto sm:max-w-sm sm:-translate-x-1/2 sm:-translate-y-1/2 sm:rounded-2xl sm:border sm:p-5">
          <div className="mx-auto mb-3 h-1 w-10 rounded-full bg-stone-200 sm:hidden" />
          <DialogTitle className="sr-only">Selecionar mês e ano</DialogTitle>
          <DialogDescription className="sr-only">
            Escolha o ano e o mês para visualizar as contas
          </DialogDescription>

          {/* Picker Header: < Year > */}
          <div className="flex items-center justify-between pr-8">
            <button
              type="button"
              onClick={() =>
                setPickerYear((y) => (viewMode === "months" ? y - 1 : y - 12))
              }
              aria-label={viewMode === "months" ? "Ano anterior" : "Anos anteriores"}
              className="flex h-9 w-9 items-center justify-center rounded-xl text-stone-600 hover:bg-stone-100 active:scale-95 cursor-pointer"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>

            <button
              type="button"
              onClick={() =>
                setViewMode((m) => (m === "months" ? "years" : "months"))
              }
              className="inline-flex items-center gap-1 rounded-xl px-3 py-1.5 text-sm font-semibold text-stone-900 transition-colors hover:bg-stone-100 active:scale-95 cursor-pointer tabular-nums"
            >
              <span>
                {viewMode === "months"
                  ? pickerYear
                  : `${yearStart} – ${yearStart + 11}`}
              </span>
              <ChevronDown
                className={cn(
                  "h-3.5 w-3.5 text-stone-400 transition-transform",
                  viewMode === "years" && "rotate-180"
                )}
              />
            </button>

            <button
              type="button"
              onClick={() =>
                setPickerYear((y) => (viewMode === "months" ? y + 1 : y + 12))
              }
              aria-label={viewMode === "months" ? "Próximo ano" : "Próximos anos"}
              className="flex h-9 w-9 items-center justify-center rounded-xl text-stone-600 hover:bg-stone-100 active:scale-95 cursor-pointer"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>

          {/* 12-Month Grid or 12-Year Grid */}
          {viewMode === "months" ? (
            <div className="mt-4 grid grid-cols-3 gap-2">
              {SHORT_MONTHS.map((label, idx) => {
                const isSelected =
                  pickerYear === selectedYearNum && idx + 1 === selectedMonthNum;
                const isToday =
                  pickerYear === currentYearNum && idx + 1 === currentMonthNum;

                return (
                  <button
                    key={label}
                    type="button"
                    onClick={() => handleSelectMonth(idx)}
                    className={cn(
                      "flex h-11 items-center justify-center rounded-xl text-sm font-medium transition-all active:scale-95 cursor-pointer",
                      isSelected
                        ? "bg-teal-700 font-semibold text-white shadow-2xs"
                        : isToday
                        ? "border border-teal-700/40 bg-teal-50/50 font-semibold text-teal-800 hover:bg-teal-50"
                        : "border border-stone-200/80 bg-white text-stone-700 hover:bg-stone-50"
                    )}
                  >
                    {label}
                  </button>
                );
              })}
            </div>
          ) : (
            <div className="mt-4 grid grid-cols-3 gap-2">
              {yearsGrid.map((yr) => {
                const isSelected = yr === pickerYear;
                const isCurrentYr = yr === currentYearNum;

                return (
                  <button
                    key={yr}
                    type="button"
                    onClick={() => handleSelectYear(yr)}
                    className={cn(
                      "flex h-11 items-center justify-center rounded-xl text-sm font-medium tabular-nums transition-all active:scale-95 cursor-pointer",
                      isSelected
                        ? "bg-teal-700 font-semibold text-white shadow-2xs"
                        : isCurrentYr
                        ? "border border-teal-700/40 bg-teal-50/50 font-semibold text-teal-800 hover:bg-teal-50"
                        : "border border-stone-200/80 bg-white text-stone-700 hover:bg-stone-50"
                    )}
                  >
                    {yr}
                  </button>
                );
              })}
            </div>
          )}

          {month !== currentMonth && (
            <div className="mt-4 border-t border-stone-100 pt-3">
              <button
                type="button"
                onClick={handleGoToday}
                className="w-full rounded-xl py-2.5 text-xs font-semibold text-teal-700 transition-colors hover:bg-teal-50 cursor-pointer"
              >
                Voltar para o mês atual ({formatMonthLabel(currentMonth)})
              </button>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </>
  );
}
