"use client";

import React, { useEffect, useState, useCallback } from "react";
import dynamic from "next/dynamic";
import Link from "next/link";
import {
  Leaf,
  TrendingDown,
  Globe,
  TreePine,
  ArrowRight,
  Calendar,
  ChevronDown,
  ChevronUp,
  Share2,
  Download,
} from "lucide-react";
import type { CarbonFootprintResult, CarbonFootprintInput, ReductionMilestone } from "@/types";
import { useAuth } from "@/contexts/AuthContext";
import { saveFootprintEntry } from "@/lib/firebase/db";

// Lazy-load recharts for performance
const DynamicBreakdownChart = dynamic(
  () => import("./BreakdownChart"),
  {
    ssr: false,
    loading: () => (
      <div
        className="h-64 bg-gray-100 dark:bg-gray-800 rounded-xl animate-pulse"
        aria-label="Loading chart"
        role="status"
      />
    ),
  }
);

// ============================================================
// Sub-components
// ============================================================

interface ScoreGaugeProps {
  annualTonnesCO2e: number;
  comparedToIndiaAverage: number;
  comparedToGlobalAverage: number;
}

function ScoreGauge({
  annualTonnesCO2e,
  comparedToIndiaAverage,
  comparedToGlobalAverage,
}: ScoreGaugeProps): React.JSX.Element {
  const INDIA_AVG = 1.9;
  const NET_ZERO_TARGET = 0.5;

  const level =
    annualTonnesCO2e <= NET_ZERO_TARGET
      ? "excellent"
      : annualTonnesCO2e <= INDIA_AVG
      ? "good"
      : annualTonnesCO2e <= INDIA_AVG * 2
      ? "moderate"
      : "high";

  const levelConfig = {
    excellent: {
      label: "Below Net-Zero Target",
      color: "text-emerald-600 dark:text-emerald-400",
      bg: "bg-emerald-50 dark:bg-emerald-950 border-emerald-200 dark:border-emerald-800",
      barColor: "bg-emerald-500",
    },
    good: {
      label: "Below India Average",
      color: "text-green-600 dark:text-green-400",
      bg: "bg-green-50 dark:bg-green-950 border-green-200 dark:border-green-800",
      barColor: "bg-green-500",
    },
    moderate: {
      label: "Above India Average",
      color: "text-amber-600 dark:text-amber-400",
      bg: "bg-amber-50 dark:bg-amber-950 border-amber-200 dark:border-amber-800",
      barColor: "bg-amber-500",
    },
    high: {
      label: "Significantly Above Average",
      color: "text-red-600 dark:text-red-400",
      bg: "bg-red-50 dark:bg-red-950 border-red-200 dark:border-red-800",
      barColor: "bg-red-500",
    },
  };

  const config = levelConfig[level];
  const maxBar = 10; // tonnes
  const barWidthPercent = Math.min((annualTonnesCO2e / maxBar) * 100, 100);

  return (
    <div
      className={`eco-card p-6 border-2 ${config.bg}`}
      role="region"
      aria-label="Carbon footprint score summary"
    >
      <div className="flex items-start justify-between mb-4">
        <div>
          <h2 className="text-sm font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wide">
            Your Annual Footprint
          </h2>
          <div className="flex items-end gap-2 mt-1">
            <span className={`text-5xl font-extrabold ${config.color}`}>
              {annualTonnesCO2e.toFixed(2)}
            </span>
            <span className="text-xl font-medium text-gray-600 dark:text-gray-400 mb-1">
              tonnes CO₂e
            </span>
          </div>
        </div>
        <div
          className={`px-3 py-1.5 rounded-full text-sm font-semibold ${config.color} ${config.bg} border`}
          role="status"
          aria-label={`Emissions level: ${config.label}`}
        >
          {config.label}
        </div>
      </div>

      {/* Gauge bar */}
      <div className="mb-4">
        <div
          className="w-full bg-gray-200 dark:bg-gray-700 rounded-full h-3 relative"
          role="progressbar"
          aria-valuenow={annualTonnesCO2e}
          aria-valuemin={0}
          aria-valuemax={maxBar}
          aria-label={`Carbon footprint: ${annualTonnesCO2e.toFixed(2)} of ${maxBar} tonnes CO₂e`}
        >
          <div
            className={`h-3 rounded-full transition-all duration-700 ${config.barColor}`}
            style={{ width: `${barWidthPercent}%` }}
          />
          {/* Benchmark markers */}
          <div
            className="absolute top-0 h-3 w-0.5 bg-emerald-700"
            style={{ left: `${(NET_ZERO_TARGET / maxBar) * 100}%` }}
            aria-label="Net-zero target: 0.5 tonnes"
          />
          <div
            className="absolute top-0 h-3 w-0.5 bg-blue-500"
            style={{ left: `${(INDIA_AVG / maxBar) * 100}%` }}
            aria-label="India average: 1.9 tonnes"
          />
        </div>
        <div className="flex justify-between text-xs text-gray-400 dark:text-gray-500 mt-1">
          <span>0</span>
          <span className="text-emerald-600">↑ Net-Zero Target (0.5t)</span>
          <span className="text-blue-500">↑ India Avg (1.9t)</span>
          <span>10t</span>
        </div>
      </div>

      {/* Comparison stats */}
      <div className="grid grid-cols-2 gap-4 mt-4">
        <div className="text-center p-3 bg-white dark:bg-gray-900 rounded-xl">
          <div className="text-2xl font-bold text-gray-900 dark:text-gray-50">
            {comparedToIndiaAverage}%
          </div>
          <div className="text-xs text-gray-500 dark:text-gray-400">
            of India average
          </div>
        </div>
        <div className="text-center p-3 bg-white dark:bg-gray-900 rounded-xl">
          <div className="text-2xl font-bold text-gray-900 dark:text-gray-50">
            {comparedToGlobalAverage}%
          </div>
          <div className="text-xs text-gray-500 dark:text-gray-400">
            of global average
          </div>
        </div>
      </div>
    </div>
  );
}

// ============================================================
// Equivalencies Panel
// ============================================================

function EquivalenciesPanel({
  result,
}: {
  result: CarbonFootprintResult;
}): React.JSX.Element {
  return (
    <section aria-labelledby="equivalencies-heading">
      <h2
        id="equivalencies-heading"
        className="text-xl font-bold text-gray-900 dark:text-gray-50 mb-4"
      >
        What does this mean?
      </h2>
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {result.equivalencies.map((eq) => (
          <div
            key={eq.id}
            className="eco-card p-4 flex items-start gap-3"
            role="listitem"
          >
            <span className="text-3xl" aria-hidden="true">
              {eq.icon}
            </span>
            <div>
              <div className="text-2xl font-extrabold text-gray-900 dark:text-gray-50">
                {eq.value.toLocaleString("en-IN")}
              </div>
              <div className="text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wide">
                {eq.unit}
              </div>
              <p className="text-xs text-gray-500 dark:text-gray-400 mt-1 leading-relaxed">
                {eq.description}
              </p>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}

// ============================================================
// Reduction Roadmap
// ============================================================

interface MilestoneCardProps {
  milestone: ReductionMilestone;
  index: number;
}

function MilestoneCard({ milestone, index }: MilestoneCardProps): React.JSX.Element {
  const [expanded, setExpanded] = useState(index === 0);
  const contentId = `milestone-content-${milestone.id}`;

  const timeframeColors = {
    "Short-term": "bg-emerald-100 text-emerald-800 dark:bg-emerald-900 dark:text-emerald-200",
    "Mid-term": "bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200",
    "Long-term": "bg-purple-100 text-purple-800 dark:bg-purple-900 dark:text-purple-200",
  };

  return (
    <div className="eco-card overflow-hidden">
      <button
        className="w-full text-left p-5 flex items-center justify-between gap-4 hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors focus-visible:ring-2 focus-visible:ring-emerald-500 focus-visible:ring-inset"
        onClick={() => setExpanded((prev) => !prev)}
        aria-expanded={expanded}
        aria-controls={contentId}
      >
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 rounded-full bg-emerald-100 dark:bg-emerald-900 text-emerald-700 dark:text-emerald-300 flex items-center justify-center text-sm font-bold shrink-0">
            {index + 1}
          </div>
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <span className="font-semibold text-gray-900 dark:text-gray-50">
                {milestone.title}
              </span>
              <span
                className={`text-xs px-2 py-0.5 rounded-full font-medium ${timeframeColors[milestone.timeframeLabel]}`}
              >
                {milestone.timeframeLabel}
              </span>
            </div>
            <div className="text-sm text-gray-500 dark:text-gray-400 mt-0.5">
              Saves ~{milestone.potentialSavingKgCO2e.toFixed(0)} kg CO₂e/yr ·{" "}
              {milestone.targetReductionPercent}% reduction target
            </div>
          </div>
        </div>
        {expanded ? (
          <ChevronUp className="w-5 h-5 text-gray-400 shrink-0" aria-hidden="true" />
        ) : (
          <ChevronDown className="w-5 h-5 text-gray-400 shrink-0" aria-hidden="true" />
        )}
      </button>

      {expanded && (
        <div
          id={contentId}
          className="px-5 pb-5 border-t border-gray-100 dark:border-gray-800"
        >
          <ul className="mt-4 space-y-2" aria-label={`Actions for ${milestone.title}`}>
            {milestone.actionItems.map((action, i) => (
              <li
                key={i}
                className="flex items-start gap-2 text-sm text-gray-700 dark:text-gray-300"
              >
                <Leaf
                  className="w-4 h-4 text-emerald-500 mt-0.5 shrink-0"
                  aria-hidden="true"
                />
                {action}
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}

// ============================================================
// Main Calculator Results Component
// ============================================================

interface CalculatorResultsProps {
  input: CarbonFootprintInput;
  result: CarbonFootprintResult;
}

export default function CalculatorResults({
  input,
  result,
}: CalculatorResultsProps): React.JSX.Element {
  const { user } = useAuth();
  const [saveStatus, setSaveStatus] = useState<"idle" | "saving" | "saved" | "error">("idle");
  const [shareMessage, setShareMessage] = useState<string | null>(null);

  const handleSaveToFirestore = useCallback(async (): Promise<void> => {
    if (!user) return;
    setSaveStatus("saving");
    try {
      await saveFootprintEntry(user.uid, input, result);
      setSaveStatus("saved");
    } catch {
      setSaveStatus("error");
    }
  }, [user, input, result]);

  const handleShare = useCallback(async (): Promise<void> => {
    const text = `My annual carbon footprint is ${result.annualTonnesCO2e} tonnes CO₂e — tracked with EcoTrace India. ${typeof window !== "undefined" ? window.location.origin : ""}`;
    if (navigator.share) {
      await navigator.share({ title: "My Carbon Footprint — EcoTrace India", text });
    } else {
      await navigator.clipboard.writeText(text);
      setShareMessage("Copied to clipboard!");
      setTimeout(() => setShareMessage(null), 3000);
    }
  }, [result.annualTonnesCO2e]);

  return (
    <div className="space-y-8">
      {/* Score */}
      <ScoreGauge
        annualTonnesCO2e={result.annualTonnesCO2e}
        comparedToIndiaAverage={result.comparedToIndiaAverage}
        comparedToGlobalAverage={result.comparedToGlobalAverage}
      />

      {/* Action Bar */}
      <div className="flex flex-wrap gap-3 items-center justify-between">
        <div className="flex gap-3 flex-wrap">
          {user ? (
            <button
              onClick={handleSaveToFirestore}
              disabled={saveStatus === "saving" || saveStatus === "saved"}
              className="btn-primary text-sm py-2 px-4"
              aria-live="polite"
              aria-label={
                saveStatus === "saved"
                  ? "Footprint saved to your account"
                  : "Save this carbon footprint result to your account"
              }
            >
              <Download className="w-4 h-4" aria-hidden="true" />
              {saveStatus === "saving"
                ? "Saving..."
                : saveStatus === "saved"
                ? "✓ Saved"
                : saveStatus === "error"
                ? "Retry Save"
                : "Save to Dashboard"}
            </button>
          ) : (
            <Link
              href="/auth"
              className="btn-secondary text-sm py-2 px-4"
              aria-label="Sign in to save your carbon footprint history"
            >
              Sign in to Save History
            </Link>
          )}

          <button
            onClick={handleShare}
            className="btn-secondary text-sm py-2 px-4"
            aria-label="Share your carbon footprint result"
          >
            <Share2 className="w-4 h-4" aria-hidden="true" />
            Share
          </button>
        </div>

        <Link
          href="/dashboard"
          className="flex items-center gap-1.5 text-sm text-emerald-600 dark:text-emerald-400 hover:underline font-medium"
          aria-label="Go to your personal dashboard"
        >
          View Dashboard
          <ArrowRight className="w-4 h-4" aria-hidden="true" />
        </Link>
      </div>

      {shareMessage && (
        <div
          className="p-3 rounded-xl bg-emerald-50 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-300 text-sm"
          role="status"
          aria-live="polite"
        >
          {shareMessage}
        </div>
      )}

      {/* Breakdown Chart */}
      <section aria-labelledby="breakdown-heading">
        <h2
          id="breakdown-heading"
          className="text-xl font-bold text-gray-900 dark:text-gray-50 mb-4"
        >
          Emissions Breakdown
        </h2>
        <div className="eco-card p-6">
          <DynamicBreakdownChart breakdown={result.breakdown} />
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mt-6">
            {[
              { label: "Electricity", value: result.breakdown.electricity, color: "bg-yellow-400" },
              { label: "Transport", value: result.breakdown.transport, color: "bg-blue-400" },
              { label: "Cooking", value: result.breakdown.cooking, color: "bg-orange-400" },
              { label: "Diet", value: result.breakdown.diet, color: "bg-green-400" },
            ].map((item) => (
              <div key={item.label} className="text-center">
                <div className={`w-3 h-3 rounded-full ${item.color} mx-auto mb-1`} aria-hidden="true" />
                <div className="text-lg font-bold text-gray-900 dark:text-gray-50">
                  {item.value.toLocaleString("en-IN")}
                </div>
                <div className="text-xs text-gray-500 dark:text-gray-400">
                  {item.label}
                </div>
                <div className="text-xs text-gray-400 dark:text-gray-500">
                  kg CO₂e/yr
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Equivalencies */}
      <EquivalenciesPanel result={result} />

      {/* Reduction Roadmap */}
      <section aria-labelledby="roadmap-heading">
        <div className="flex items-center gap-3 mb-4">
          <TrendingDown
            className="w-6 h-6 text-emerald-600 dark:text-emerald-400"
            aria-hidden="true"
          />
          <h2
            id="roadmap-heading"
            className="text-xl font-bold text-gray-900 dark:text-gray-50"
          >
            Your Net-Zero Roadmap
          </h2>
        </div>
        <div className="space-y-3">
          {result.reductionMilestones.map((milestone, index) => (
            <MilestoneCard key={milestone.id} milestone={milestone} index={index} />
          ))}
        </div>
      </section>

      {/* Calendar CTA */}
      <div className="eco-card p-6 bg-gradient-to-r from-emerald-50 to-green-50 dark:from-emerald-950 dark:to-green-950 border-emerald-200 dark:border-emerald-800">
        <div className="flex items-start gap-4">
          <Calendar
            className="w-10 h-10 text-emerald-600 dark:text-emerald-400 shrink-0"
            aria-hidden="true"
          />
          <div className="flex-1">
            <h3 className="font-bold text-gray-900 dark:text-gray-50 text-lg">
              Schedule Eco Reminders
            </h3>
            <p className="text-sm text-gray-600 dark:text-gray-400 mt-1">
              Add monthly energy audits, vehicle pollution checks, and green habit
              reminders to your Google Calendar.
            </p>
            <Link
              href="/dashboard?tab=calendar"
              className="mt-3 inline-flex items-center gap-2 text-sm font-semibold text-emerald-700 dark:text-emerald-300 hover:underline"
              aria-label="Set up eco reminders in Google Calendar"
            >
              Set Up Reminders
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </Link>
          </div>
        </div>
      </div>

      {/* Recalculate */}
      <div className="text-center pt-4">
        <Link
          href="/onboarding"
          className="btn-secondary text-sm"
          aria-label="Recalculate your carbon footprint with new inputs"
        >
          Recalculate with Different Inputs
        </Link>
      </div>
    </div>
  );
}
