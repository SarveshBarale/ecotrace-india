"use client";

import React, { useState, useEffect, useCallback } from "react";
import dynamic from "next/dynamic";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  BarChart2,
  Calendar,
  Map,
  History,
  ArrowRight,
  TrendingDown,
  Leaf,
} from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";
import { getUserFootprints } from "@/lib/firebase/db";
import type { FirestoreFootprintEntry } from "@/types";

// Lazy-load heavy components
const DynamicRouteComparison = dynamic(
  () => import("@/components/maps/RouteComparison"),
  {
    ssr: false,
    loading: () => (
      <div
        className="h-64 bg-gray-100 dark:bg-gray-800 rounded-2xl animate-pulse"
        role="status"
        aria-label="Loading map component"
      />
    ),
  }
);

const DynamicEcoCalendar = dynamic(
  () => import("@/components/dashboard/EcoCalendarReminders"),
  {
    ssr: false,
    loading: () => (
      <div
        className="h-48 bg-gray-100 dark:bg-gray-800 rounded-2xl animate-pulse"
        role="status"
        aria-label="Loading calendar component"
      />
    ),
  }
);

const DynamicHistoryChart = dynamic(
  () => import("@/components/dashboard/HistoryChart"),
  {
    ssr: false,
    loading: () => (
      <div
        className="h-64 bg-gray-100 dark:bg-gray-800 rounded-2xl animate-pulse"
        role="status"
        aria-label="Loading history chart"
      />
    ),
  }
);

// ============================================================
// Tab config
// ============================================================

type TabId = "overview" | "history" | "map" | "calendar";

interface Tab {
  id: TabId;
  label: string;
  icon: React.ElementType;
  ariaLabel: string;
}

const TABS: Tab[] = [
  { id: "overview", label: "Overview", icon: BarChart2, ariaLabel: "Carbon overview tab" },
  { id: "history", label: "History", icon: History, ariaLabel: "Emissions history tab" },
  { id: "map", label: "Route Map", icon: Map, ariaLabel: "Route carbon comparison tab" },
  { id: "calendar", label: "Calendar", icon: Calendar, ariaLabel: "Eco calendar reminders tab" },
];

// ============================================================
// Overview panel
// ============================================================

interface OverviewPanelProps {
  footprints: FirestoreFootprintEntry[];
}

function OverviewPanel({ footprints }: OverviewPanelProps): React.JSX.Element {
  const latest = footprints[0];
  const INDIA_AVG_KG = 1900;

  if (!latest) {
    return (
      <div className="text-center py-16">
        <div className="text-5xl mb-4" aria-hidden="true">🌱</div>
        <h2 className="text-xl font-bold text-gray-900 dark:text-gray-50 mb-2">
          No footprint data yet
        </h2>
        <p className="text-gray-500 dark:text-gray-400 mb-6 max-w-sm mx-auto">
          Complete your first carbon assessment to see your personalized
          dashboard and reduction roadmap.
        </p>
        <Link href="/onboarding" className="btn-primary">
          Start Assessment
          <ArrowRight className="w-4 h-4" aria-hidden="true" />
        </Link>
      </div>
    );
  }

  const { result } = latest;
  const diffFromIndia = result.annualKgCO2e - INDIA_AVG_KG;
  const isAboveAvg = diffFromIndia > 0;

  return (
    <div className="space-y-6">
      {/* Summary cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="eco-card p-5 text-center">
          <div className="text-3xl font-extrabold text-gray-900 dark:text-gray-50">
            {result.annualTonnesCO2e}
          </div>
          <div className="text-sm text-gray-500 dark:text-gray-400 mt-1">
            tonnes CO₂e / year
          </div>
          <div className="text-xs font-medium text-emerald-600 dark:text-emerald-400 mt-1">
            Current Footprint
          </div>
        </div>

        <div className="eco-card p-5 text-center">
          <div
            className={`text-3xl font-extrabold ${isAboveAvg ? "text-red-600 dark:text-red-400" : "text-emerald-600 dark:text-emerald-400"}`}
          >
            {isAboveAvg ? "+" : ""}
            {(diffFromIndia / 1000).toFixed(2)}t
          </div>
          <div className="text-sm text-gray-500 dark:text-gray-400 mt-1">
            vs. India average (1.9t)
          </div>
          <div className={`text-xs font-medium mt-1 ${isAboveAvg ? "text-red-500" : "text-emerald-500"}`}>
            {isAboveAvg ? "Above average" : "Below average"}
          </div>
        </div>

        <div className="eco-card p-5 text-center">
          <div className="text-3xl font-extrabold text-purple-600 dark:text-purple-400">
            {result.reductionMilestones[0]?.targetReductionPercent ?? 0}%
          </div>
          <div className="text-sm text-gray-500 dark:text-gray-400 mt-1">
            quick-win reduction target
          </div>
          <div className="text-xs font-medium text-purple-500 mt-1">
            Short-term goal
          </div>
        </div>
      </div>

      {/* Breakdown */}
      <div className="eco-card p-6">
        <h3 className="font-bold text-gray-900 dark:text-gray-50 mb-4">
          Emissions by Category
        </h3>
        <div className="space-y-3">
          {[
            { label: "Electricity", value: result.breakdown.electricity, color: "bg-yellow-400", max: result.breakdown.total },
            { label: "Transport", value: result.breakdown.transport, color: "bg-blue-400", max: result.breakdown.total },
            { label: "Cooking", value: result.breakdown.cooking, color: "bg-orange-400", max: result.breakdown.total },
            { label: "Diet", value: result.breakdown.diet, color: "bg-green-400", max: result.breakdown.total },
          ].map((item) => {
            const pct = item.max > 0 ? (item.value / item.max) * 100 : 0;
            return (
              <div key={item.label}>
                <div className="flex justify-between text-sm mb-1">
                  <span className="font-medium text-gray-700 dark:text-gray-300">
                    {item.label}
                  </span>
                  <span className="text-gray-500 dark:text-gray-400">
                    {item.value.toLocaleString("en-IN")} kg ({pct.toFixed(0)}%)
                  </span>
                </div>
                <div
                  className="w-full bg-gray-100 dark:bg-gray-800 rounded-full h-2.5"
                  role="progressbar"
                  aria-valuenow={item.value}
                  aria-valuemin={0}
                  aria-valuemax={item.max}
                  aria-label={`${item.label}: ${item.value} kg CO₂e, ${pct.toFixed(0)}% of total`}
                >
                  <div
                    className={`h-2.5 rounded-full ${item.color} transition-all duration-500`}
                    style={{ width: `${Math.min(pct, 100)}%` }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Top reduction actions */}
      {result.reductionMilestones[0] && (
        <div className="eco-card p-6">
          <div className="flex items-center gap-2 mb-4">
            <TrendingDown className="w-5 h-5 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
            <h3 className="font-bold text-gray-900 dark:text-gray-50">
              Top Actions This Month
            </h3>
          </div>
          <ul className="space-y-2">
            {result.reductionMilestones[0].actionItems.slice(0, 4).map((action, i) => (
              <li key={i} className="flex items-start gap-2 text-sm text-gray-700 dark:text-gray-300">
                <Leaf className="w-4 h-4 text-emerald-500 mt-0.5 shrink-0" aria-hidden="true" />
                {action}
              </li>
            ))}
          </ul>
          <Link
            href="/calculator"
            className="mt-4 inline-flex items-center gap-1.5 text-sm text-emerald-600 dark:text-emerald-400 hover:underline font-medium"
          >
            View Full Roadmap
            <ArrowRight className="w-4 h-4" aria-hidden="true" />
          </Link>
        </div>
      )}
    </div>
  );
}

// ============================================================
// Main Dashboard
// ============================================================

export default function DashboardClient(): React.JSX.Element {
  const { user, loading: authLoading } = useAuth();
  const searchParams = useSearchParams();
  const [activeTab, setActiveTab] = useState<TabId>(() => {
    const tab = searchParams.get("tab");
    return (["overview", "history", "map", "calendar"].includes(tab ?? "") ? tab : "overview") as TabId;
  });
  const [footprints, setFootprints] = useState<FirestoreFootprintEntry[]>([]);
  const [loadingData, setLoadingData] = useState(false);

  useEffect(() => {
    if (!user) return;
    setLoadingData(true);
    getUserFootprints(user.uid)
      .then((data) => setFootprints(data))
      .catch(console.error)
      .finally(() => setLoadingData(false));
  }, [user]);

  const handleTabChange = useCallback((tabId: TabId): void => {
    setActiveTab(tabId);
  }, []);

  if (authLoading) {
    return (
      <div className="min-h-screen bg-gradient-eco flex items-center justify-center">
        <div
          className="w-10 h-10 border-4 border-emerald-500 border-t-transparent rounded-full animate-spin"
          role="status"
          aria-label="Loading dashboard"
        />
      </div>
    );
  }

  if (!user) {
    return (
      <div className="min-h-screen bg-gradient-eco flex items-center justify-center px-4">
        <div className="text-center max-w-md eco-card p-10">
          <div className="text-5xl mb-4" aria-hidden="true">🔐</div>
          <h1 className="text-2xl font-bold text-gray-900 dark:text-gray-50 mb-3">
            Sign in to view your dashboard
          </h1>
          <p className="text-gray-500 dark:text-gray-400 mb-6">
            Your personal carbon tracking history, route comparisons, and eco
            reminders are stored securely to your Google account.
          </p>
          <Link href="/" className="btn-primary">
            Sign in with Google
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-eco py-10 px-4 sm:px-6 lg:px-8">
      <div className="max-w-4xl mx-auto">
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-3xl font-extrabold text-gray-900 dark:text-gray-50">
            Welcome back,{" "}
            <span className="text-gradient-green">
              {user.displayName?.split(" ")[0] ?? "Eco Tracker"}
            </span>
          </h1>
          <p className="text-gray-500 dark:text-gray-400 mt-1">
            Track your carbon journey, compare routes, and set eco reminders.
          </p>
        </div>

        {/* Tab navigation */}
        <nav
          className="flex gap-1 mb-8 border-b border-gray-200 dark:border-gray-800 overflow-x-auto pb-0"
          aria-label="Dashboard sections"
          role="tablist"
        >
          {TABS.map((tab) => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                role="tab"
                aria-selected={isActive}
                aria-controls={`panel-${tab.id}`}
                id={`tab-${tab.id}`}
                aria-label={tab.ariaLabel}
                onClick={() => handleTabChange(tab.id)}
                className={`flex items-center gap-2 px-4 py-3 text-sm font-medium whitespace-nowrap border-b-2 transition-colors focus-visible:ring-2 focus-visible:ring-emerald-500 focus-visible:ring-inset ${
                  isActive
                    ? "border-emerald-600 text-emerald-700 dark:text-emerald-400"
                    : "border-transparent text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-200 hover:border-gray-300"
                }`}
              >
                <Icon className="w-4 h-4" aria-hidden="true" />
                {tab.label}
              </button>
            );
          })}
        </nav>

        {/* Tab panels */}
        <div
          id={`panel-overview`}
          role="tabpanel"
          aria-labelledby="tab-overview"
          hidden={activeTab !== "overview"}
        >
          {activeTab === "overview" && (
            loadingData ? (
              <div className="space-y-4">
                {[1, 2, 3].map((i) => (
                  <div key={i} className="h-32 bg-gray-100 dark:bg-gray-800 rounded-2xl animate-pulse" />
                ))}
              </div>
            ) : (
              <OverviewPanel footprints={footprints} />
            )
          )}
        </div>

        <div
          id="panel-history"
          role="tabpanel"
          aria-labelledby="tab-history"
          hidden={activeTab !== "history"}
        >
          {activeTab === "history" && (
            <DynamicHistoryChart footprints={footprints} />
          )}
        </div>

        <div
          id="panel-map"
          role="tabpanel"
          aria-labelledby="tab-map"
          hidden={activeTab !== "map"}
        >
          {activeTab === "map" && <DynamicRouteComparison />}
        </div>

        <div
          id="panel-calendar"
          role="tabpanel"
          aria-labelledby="tab-calendar"
          hidden={activeTab !== "calendar"}
        >
          {activeTab === "calendar" && <DynamicEcoCalendar />}
        </div>
      </div>
    </div>
  );
}
