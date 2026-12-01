import { Suspense } from "react";
import { AppShell } from "@/components/app-shell";
import { DashboardView } from "./components/dashboard-view";

export default function HomePage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-[#faf9f7] flex items-center justify-center">
          <div className="h-7 w-7 animate-spin rounded-full border-2 border-teal-700 border-t-transparent" />
        </div>
      }
    >
      <AppShell>
        <DashboardView />
      </AppShell>
    </Suspense>
  );
}
