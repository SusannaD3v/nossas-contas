"use client";

import { ArrowRight, Wallet } from "lucide-react";
import { SISTERS, type SisterId } from "@/lib/types";
import { useProfile } from "./profile-provider";

export function ProfileSelector() {
  const { setProfile } = useProfile();

  const sistersList: SisterId[] = ["susanna", "pietrah"];

  return (
    <div className="min-h-screen bg-[#faf9f7] flex flex-col items-center justify-center px-5 py-12">
      <div className="w-full max-w-sm space-y-8">
        <div className="text-center space-y-2">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-teal-700/10 text-teal-700">
            <Wallet className="h-6 w-6" />
          </div>
          <h1 className="text-2xl font-semibold tracking-tight text-stone-900">
            Quem está acessando?
          </h1>
          <p className="text-sm text-stone-500">
            Escolha seu nome para ver o que você tem a receber e o que precisa pagar.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-3">
          {sistersList.map((id) => {
            const sister = SISTERS[id];
            return (
              <button
                key={id}
                type="button"
                onClick={() => setProfile(id)}
                className="group flex items-center justify-between rounded-2xl border border-stone-200 bg-white p-4 text-left shadow-xs transition-all duration-150 hover:border-teal-700/40 hover:bg-teal-50/30 active:scale-[0.98] cursor-pointer"
              >
                <div className="flex items-center gap-3.5">
                  <div className="flex h-12 w-12 items-center justify-center rounded-full bg-stone-100 text-base font-semibold text-stone-800 transition-colors group-hover:bg-teal-700 group-hover:text-white">
                    {sister.initial}
                  </div>
                  <div>
                    <p className="text-base font-semibold text-stone-900">
                      {sister.name}
                    </p>
                    <p className="text-xs text-stone-500">
                      Ver contas na visão da {sister.name}
                    </p>
                  </div>
                </div>
                <ArrowRight className="h-4 w-4 text-stone-400 transition-transform group-hover:translate-x-0.5 group-hover:text-teal-700" />
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
