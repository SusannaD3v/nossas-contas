"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { Delete } from "lucide-react";
import { cn } from "@/lib/utils";

const DIGITS = [
  "1",
  "2",
  "3",
  "4",
  "5",
  "6",
  "7",
  "8",
  "9",
  "clear",
  "0",
  "back",
] as const;

export default function PinPage() {
  const router = useRouter();
  const [pin, setPin] = React.useState("");
  const [error, setError] = React.useState<string | null>(null);
  const [submitting, setSubmitting] = React.useState(false);

  const submitPin = React.useCallback(
    async (code: string) => {
      setSubmitting(true);
      setError(null);
      try {
        const res = await fetch("/api/auth/pin", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ pin: code }),
        });

        const data = await res.json();
        if (!res.ok) {
          setError(data.error || "PIN incorreto.");
          setPin("");
          return;
        }

        router.replace("/");
        router.refresh();
      } catch {
        setError("Erro de conexão. Tente novamente.");
        setPin("");
      } finally {
        setSubmitting(false);
      }
    },
    [router]
  );

  const handleDigit = React.useCallback(
    (digit: string) => {
      if (submitting) return;
      setError(null);
      setPin((prev) => {
        if (prev.length >= 4) return prev;
        const next = prev + digit;
        if (next.length === 4) {
          void submitPin(next);
        }
        return next;
      });
    },
    [submitting, submitPin]
  );

  const handleBackspace = React.useCallback(() => {
    if (submitting) return;
    setError(null);
    setPin((prev) => prev.slice(0, -1));
  }, [submitting]);

  const handleClear = React.useCallback(() => {
    if (submitting) return;
    setError(null);
    setPin("");
  }, [submitting]);

  // Support physical keyboard input on desktop
  React.useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key >= "0" && e.key <= "9") {
        handleDigit(e.key);
      } else if (e.key === "Backspace") {
        handleBackspace();
      } else if (e.key === "Escape") {
        handleClear();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [handleDigit, handleBackspace, handleClear]);

  return (
    <div className="min-h-screen bg-[#faf9f7] flex flex-col items-center justify-center px-5 py-10">
      <div className="w-full max-w-xs space-y-8">
        {/* Identity Header */}
        <div className="text-center space-y-3">
          <div className="mx-auto flex items-center justify-center">
            <span className="flex h-11 w-11 items-center justify-center rounded-full bg-pink-500 text-sm font-bold text-white ring-2 ring-[#faf9f7] shadow-xs">
              S
            </span>
            <span className="-ml-2.5 flex h-11 w-11 items-center justify-center rounded-full bg-blue-500 text-sm font-bold text-white ring-2 ring-[#faf9f7] shadow-xs">
              P
            </span>
          </div>

          <div className="space-y-1">
            <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-teal-700">
              Contas compartilhadas
            </p>
            <h1 className="text-2xl font-bold tracking-tight text-stone-900">
              Susanna &amp; Pietrah
            </h1>
          </div>
        </div>

        {/* PIN Dots */}
        <div className="space-y-3">
          <p className="text-center text-xs text-stone-500">
            Digite seu PIN de 4 dígitos
          </p>

          <div
            className="flex items-center justify-center gap-4"
            aria-label="PIN"
          >
            {[0, 1, 2, 3].map((idx) => {
              const filled = idx < pin.length;
              return (
                <div
                  key={idx}
                  className={cn(
                    "h-3.5 w-3.5 rounded-full border-2 transition-all duration-150",
                    filled
                      ? "border-teal-700 bg-teal-700 scale-110"
                      : "border-stone-300 bg-white",
                    error && "border-rose-500"
                  )}
                />
              );
            })}
          </div>

          <div className="min-h-5 text-center">
            {submitting ? (
              <p className="text-xs text-stone-500">Verificando...</p>
            ) : error ? (
              <p className="text-xs font-medium text-rose-600">{error}</p>
            ) : null}
          </div>
        </div>

        {/* Numeric Keypad */}
        <div className="grid grid-cols-3 gap-3">
          {DIGITS.map((key) => {
            if (key === "clear") {
              return (
                <button
                  key={key}
                  type="button"
                  disabled={submitting || pin.length === 0}
                  onClick={handleClear}
                  aria-label="Limpar tudo"
                  className="flex h-14 items-center justify-center rounded-2xl border border-stone-200 bg-stone-50 text-xs font-semibold text-stone-600 transition-all hover:bg-stone-100 hover:text-stone-900 active:scale-95 disabled:opacity-40 cursor-pointer"
                >
                  Limpar
                </button>
              );
            }
            if (key === "back") {
              return (
                <button
                  key={key}
                  type="button"
                  disabled={submitting || pin.length === 0}
                  onClick={handleBackspace}
                  aria-label="Apagar último dígito"
                  className="flex h-14 items-center justify-center rounded-2xl border border-stone-200 bg-stone-50 text-stone-600 transition-all hover:bg-stone-100 hover:text-stone-900 active:scale-95 disabled:opacity-40 cursor-pointer"
                >
                  <Delete className="h-5 w-5" />
                </button>
              );
            }
            return (
              <button
                key={key}
                type="button"
                disabled={submitting}
                onClick={() => handleDigit(key)}
                className="flex h-14 items-center justify-center rounded-2xl border border-stone-200 bg-white text-xl font-semibold text-stone-900 shadow-2xs transition-all hover:bg-stone-50 active:scale-95 disabled:opacity-50 cursor-pointer tabular-nums"
              >
                {key}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
