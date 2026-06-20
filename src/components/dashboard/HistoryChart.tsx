"use client";

import React from "react";
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  ReferenceLine,
} from "recharts";
import { format, parseISO } from "date-fns";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import type { FirestoreFootprintEntry } from "@/types";

interface HistoryChartProps {
  footprints: FirestoreFootprintEntry[];
}

interface ChartDataPoint {
  month: string;
  tonnes: number;
  kg: number;
}

interface CustomTooltipProps {
  active?: boolean;
  payload?: Array<{
    name: string;
    value: number;
    payload: ChartDataPoint;
  }>;
  label?: string;
}

function CustomTooltip({ active, payload, label }: CustomTooltipProps): React.JSX.Element | null {
  if (!active || !payload || payload.length === 0) return null;
  const item = payload[0];
  if (!item) return null;

  return (
    <div
      className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-700 rounded-xl px-4 py-3 shadow-lg text-sm"
      role="tooltip"
    >
      <p className="font-semibold text-gray-900 dark:text-gray-100">{label}</p>
      <p className="text-emerald-600 dark:text-emerald-400 mt-1">
        {item.value} tonnes CO₂e
      </p>
      <p className="text-gray-500 dark:text-gray-400">
        {item.payload.kg.toLocaleString("en-IN")} kg
      </p>
    </div>
  );
}

export default function HistoryChart({ footprints }: HistoryChartProps): React.JSX.Element {
  if (footprints.length === 0) {
    return (
      <div className="text-center py-16">
        <div className="text-5xl mb-4" aria-hidden="true">📊</div>
        <h2 className="text-xl font-bold text-gray-900 dark:text-gray-50 mb-2">
          No history yet
        </h2>
        <p className="text-gray-500 dark:text-gray-400 mb-6 max-w-sm mx-auto">
          Save your first carbon footprint calculation to start tracking your
          emissions over time.
        </p>
        <Link href="/onboarding" className="btn-primary">
          Calculate Now
          <ArrowRight className="w-4 h-4" aria-hidden="true" />
        </Link>
      </div>
    );
  }

  // Transform data for chart — sort ascending by date
  const chartData: ChartDataPoint[] = [...footprints]
    .sort(
      (a, b) =>
        new Date(a.recordedAt).getTime() - new Date(b.recordedAt).getTime()
    )
    .map((entry) => ({
      month: format(parseISO(entry.recordedAt), "MMM yy"),
      tonnes: entry.result.annualTonnesCO2e,
      kg: entry.result.annualKgCO2e,
    }));

  const maxTonnes = Math.max(...chartData.map((d) => d.tonnes), 5);
  const INDIA_AVG = 1.9;

  return (
    <div className="space-y-6">
      <div className="eco-card p-6">
        <h2 className="text-lg font-bold text-gray-900 dark:text-gray-50 mb-1">
          Emissions History
        </h2>
        <p className="text-sm text-gray-500 dark:text-gray-400 mb-6">
          Annual CO₂e across your recorded assessments
        </p>

        <div
          aria-label={`Line chart showing your carbon footprint history across ${chartData.length} assessments`}
          role="img"
        >
          <ResponsiveContainer width="100%" height={300}>
            <LineChart
              data={chartData}
              margin={{ top: 10, right: 20, left: 0, bottom: 0 }}
            >
              <CartesianGrid
                strokeDasharray="3 3"
                stroke="#e5e7eb"
                strokeOpacity={0.5}
              />
              <XAxis
                dataKey="month"
                tick={{ fontSize: 12, fill: "#6b7280" }}
                tickLine={false}
                axisLine={false}
              />
              <YAxis
                tick={{ fontSize: 12, fill: "#6b7280" }}
                tickLine={false}
                axisLine={false}
                tickFormatter={(v: number) => `${v}t`}
                domain={[0, Math.ceil(maxTonnes * 1.1)]}
              />
              <Tooltip content={<CustomTooltip />} />
              <ReferenceLine
                y={INDIA_AVG}
                stroke="#60a5fa"
                strokeDasharray="4 4"
                label={{
                  value: "India avg",
                  position: "insideTopRight",
                  fontSize: 11,
                  fill: "#60a5fa",
                }}
              />
              <ReferenceLine
                y={0.5}
                stroke="#10b981"
                strokeDasharray="4 4"
                label={{
                  value: "Net-zero target",
                  position: "insideTopRight",
                  fontSize: 11,
                  fill: "#10b981",
                }}
              />
              <Line
                type="monotone"
                dataKey="tonnes"
                stroke="#10b981"
                strokeWidth={3}
                dot={{ r: 5, fill: "#10b981", strokeWidth: 2, stroke: "#fff" }}
                activeDot={{ r: 7, fill: "#047857" }}
                name="Tonnes CO₂e"
              />
            </LineChart>
          </ResponsiveContainer>
        </div>

        {/* Screen reader data table */}
        <table className="sr-only" aria-label="Carbon footprint history data">
          <caption>Historical carbon footprint assessments</caption>
          <thead>
            <tr>
              <th scope="col">Period</th>
              <th scope="col">Tonnes CO₂e/yr</th>
              <th scope="col">kg CO₂e/yr</th>
            </tr>
          </thead>
          <tbody>
            {chartData.map((row) => (
              <tr key={row.month}>
                <td>{row.month}</td>
                <td>{row.tonnes}</td>
                <td>{row.kg.toLocaleString("en-IN")}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Summary stats */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        {[
          {
            label: "Assessments",
            value: footprints.length.toString(),
            sub: "recorded",
          },
          {
            label: "Latest",
            value: `${chartData[chartData.length - 1]?.tonnes ?? 0}t`,
            sub: "CO₂e / yr",
          },
          {
            label: "Best",
            value: `${Math.min(...chartData.map((d) => d.tonnes)).toFixed(2)}t`,
            sub: "lowest recorded",
          },
          {
            label: "Trend",
            value:
              chartData.length >= 2
                ? ((chartData[chartData.length - 1]?.tonnes ?? 0) >
                  (chartData[chartData.length - 2]?.tonnes ?? 0)
                    ? "↑"
                    : "↓")
                : "—",
            sub:
              chartData.length >= 2
                ? ((chartData[chartData.length - 1]?.tonnes ?? 0) >
                  (chartData[chartData.length - 2]?.tonnes ?? 0)
                    ? "increasing"
                    : "improving")
                : "not enough data",
          },
        ].map((stat) => (
          <div key={stat.label} className="eco-card p-4 text-center">
            <div className="text-2xl font-extrabold text-gray-900 dark:text-gray-50">
              {stat.value}
            </div>
            <div className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">
              {stat.label}
            </div>
            <div className="text-xs text-gray-400 dark:text-gray-500">
              {stat.sub}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
