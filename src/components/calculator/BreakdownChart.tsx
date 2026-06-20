"use client";

import React from "react";
import {
  RadialBarChart,
  RadialBar,
  PieChart,
  Pie,
  Cell,
  Tooltip,
  Legend,
  ResponsiveContainer,
} from "recharts";
import type { EmissionBreakdown } from "@/types";

interface BreakdownChartProps {
  breakdown: EmissionBreakdown;
}

const CHART_COLORS = {
  electricity: "#facc15",
  transport: "#60a5fa",
  cooking: "#fb923c",
  diet: "#4ade80",
};

interface CustomTooltipProps {
  active?: boolean;
  payload?: Array<{
    name: string;
    value: number;
    payload: { name: string; value: number; percent: number };
  }>;
}

function CustomTooltip({ active, payload }: CustomTooltipProps): React.JSX.Element | null {
  if (!active || !payload || payload.length === 0) {
    return null;
  }

  const item = payload[0];
  if (!item) return null;

  return (
    <div
      className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-700 rounded-xl px-4 py-3 shadow-lg text-sm"
      role="tooltip"
    >
      <p className="font-semibold text-gray-900 dark:text-gray-100 capitalize">
        {item.name}
      </p>
      <p className="text-gray-600 dark:text-gray-400">
        {item.value.toLocaleString("en-IN")} kg CO₂e/yr
      </p>
      <p className="text-gray-500 dark:text-gray-500">
        {item.payload.percent.toFixed(1)}% of total
      </p>
    </div>
  );
}

export default function BreakdownChart({
  breakdown,
}: BreakdownChartProps): React.JSX.Element {
  const total = breakdown.total || 1;

  const data = [
    {
      name: "Electricity",
      value: breakdown.electricity,
      percent: (breakdown.electricity / total) * 100,
      fill: CHART_COLORS.electricity,
    },
    {
      name: "Transport",
      value: breakdown.transport,
      percent: (breakdown.transport / total) * 100,
      fill: CHART_COLORS.transport,
    },
    {
      name: "Cooking",
      value: breakdown.cooking,
      percent: (breakdown.cooking / total) * 100,
      fill: CHART_COLORS.cooking,
    },
    {
      name: "Diet",
      value: breakdown.diet,
      percent: (breakdown.diet / total) * 100,
      fill: CHART_COLORS.diet,
    },
  ].filter((d) => d.value > 0);

  return (
    <div
      aria-label={`Carbon footprint breakdown chart. Electricity: ${breakdown.electricity} kg, Transport: ${breakdown.transport} kg, Cooking: ${breakdown.cooking} kg, Diet: ${breakdown.diet} kg CO₂e per year.`}
      role="img"
    >
      <ResponsiveContainer width="100%" height={280}>
        <PieChart>
          <Pie
            data={data}
            cx="50%"
            cy="50%"
            innerRadius={70}
            outerRadius={110}
            paddingAngle={2}
            dataKey="value"
            nameKey="name"
            aria-label="Donut chart showing emission breakdown by category"
          >
            {data.map((entry, index) => (
              <Cell
                key={`cell-${index}`}
                fill={entry.fill}
                stroke="transparent"
              />
            ))}
          </Pie>
          <Tooltip content={<CustomTooltip />} />
          <Legend
            verticalAlign="bottom"
            height={36}
            formatter={(value: string) => (
              <span className="text-sm text-gray-700 dark:text-gray-300 capitalize">
                {value}
              </span>
            )}
          />
        </PieChart>
      </ResponsiveContainer>

      {/* Screen reader table fallback */}
      <table className="sr-only" aria-label="Emissions breakdown data table">
        <caption>Annual carbon emissions by category</caption>
        <thead>
          <tr>
            <th scope="col">Category</th>
            <th scope="col">kg CO₂e per year</th>
            <th scope="col">Percentage</th>
          </tr>
        </thead>
        <tbody>
          {data.map((item) => (
            <tr key={item.name}>
              <td>{item.name}</td>
              <td>{item.value.toLocaleString("en-IN")}</td>
              <td>{item.percent.toFixed(1)}%</td>
            </tr>
          ))}
          <tr>
            <td>
              <strong>Total</strong>
            </td>
            <td>
              <strong>{breakdown.total.toLocaleString("en-IN")}</strong>
            </td>
            <td>
              <strong>100%</strong>
            </td>
          </tr>
        </tbody>
      </table>
    </div>
  );
}
