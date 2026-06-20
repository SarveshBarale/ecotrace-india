import type { Metadata } from "next";
import { Suspense } from "react";
import DashboardClient from "./DashboardClient";

export const metadata: Metadata = {
  title: "Dashboard — EcoTrace India",
  description:
    "View your personal carbon footprint history, compare commute routes, and manage eco reminders. Your private, secure sustainability dashboard.",
};

export default function DashboardPage(): React.JSX.Element {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-gradient-eco flex items-center justify-center">
          <div
            className="w-10 h-10 border-4 border-emerald-500 border-t-transparent rounded-full animate-spin"
            role="status"
            aria-label="Loading dashboard"
          />
        </div>
      }
    >
      <DashboardClient />
    </Suspense>
  );
}
