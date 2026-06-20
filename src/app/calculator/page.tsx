"use client";

import React, { useEffect, useState } from "react";
import dynamic from "next/dynamic";
import Link from "next/link";
import { ArrowLeft, RefreshCw } from "lucide-react";
import type { CarbonFootprintInput, CarbonFootprintResult } from "@/types";

const DynamicCalculatorResults = dynamic(
  () => import("@/components/calculator/CalculatorResults"),
  {
    ssr: false,
    loading: () => (
      <div className="space-y-6">
        {[1, 2, 3].map((i) => (
          <div
            key={i}
            className="h-40 bg-gray-100 dark:bg-gray-800 rounded-2xl animate-pulse"
            aria-hidden="true"
          />
        ))}
        <p className="sr-only" role="status" aria-live="polite">
          Loading your carbon footprint results...
        </p>
      </div>
    ),
  }
);

interface StoredResult {
  input: CarbonFootprintInput;
  result: CarbonFootprintResult;
}

export default function CalculatorPage(): React.JSX.Element {
  const [storedData, setStoredData] = useState<StoredResult | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    try {
      const raw = sessionStorage.getItem("ecotrace_result");
      if (raw) {
        const parsed = JSON.parse(raw) as StoredResult;
        setStoredData(parsed);
      }
    } catch {
      // sessionStorage unavailable or data corrupted
    } finally {
      setLoading(false);
    }
  }, []);

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-eco flex items-center justify-center">
        <div className="text-center">
          <div
            className="w-12 h-12 border-4 border-emerald-500 border-t-transparent rounded-full animate-spin mx-auto mb-4"
            role="status"
            aria-label="Loading results"
          />
          <p className="text-gray-600 dark:text-gray-400">
            Calculating your footprint...
          </p>
        </div>
      </div>
    );
  }

  if (!storedData) {
    return (
      <div className="min-h-screen bg-gradient-eco flex items-center justify-center px-4">
        <div className="text-center max-w-md">
          <div className="text-6xl mb-6" aria-hidden="true">
            🌱
          </div>
          <h1 className="text-2xl font-bold text-gray-900 dark:text-gray-50 mb-3">
            No results found
          </h1>
          <p className="text-gray-600 dark:text-gray-400 mb-8">
            Complete the carbon footprint assessment to see your personalized
            results and reduction roadmap.
          </p>
          <Link href="/onboarding" className="btn-primary">
            Start Assessment
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-eco py-10 px-4 sm:px-6 lg:px-8">
      <div className="max-w-3xl mx-auto">
        {/* Page header */}
        <div className="mb-8 flex items-center justify-between">
          <div>
            <Link
              href="/onboarding"
              className="inline-flex items-center gap-2 text-sm text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-200 mb-3 focus-visible:ring-2 focus-visible:ring-emerald-500 rounded"
              aria-label="Go back to the onboarding assessment"
            >
              <ArrowLeft className="w-4 h-4" aria-hidden="true" />
              Back to Assessment
            </Link>
            <h1 className="text-3xl font-extrabold text-gray-900 dark:text-gray-50">
              Your Carbon Footprint
            </h1>
            <p className="text-gray-500 dark:text-gray-400 mt-1 text-sm">
              Based on your inputs for{" "}
              <span className="font-medium text-gray-700 dark:text-gray-300">
                {storedData.input.state}
              </span>
              , household of{" "}
              <span className="font-medium text-gray-700 dark:text-gray-300">
                {storedData.input.householdSize}
              </span>
            </p>
          </div>
          <Link
            href="/onboarding"
            className="btn-secondary text-sm py-2 px-3 hidden sm:inline-flex"
            aria-label="Recalculate with different inputs"
          >
            <RefreshCw className="w-4 h-4" aria-hidden="true" />
            Recalculate
          </Link>
        </div>

        <DynamicCalculatorResults
          input={storedData.input}
          result={storedData.result}
        />
      </div>
    </div>
  );
}
