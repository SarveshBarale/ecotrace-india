"use client";

import React, { useState, useCallback, useId } from "react";
import { useForm, type SubmitHandler } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Calendar, CheckCircle2, AlertCircle, ExternalLink, Plus } from "lucide-react";
import { ecoReminderSchema, type EcoReminderSchema } from "@/lib/validations/carbonSchema";
import { useAuth } from "@/contexts/AuthContext";
import { GoogleAuthProvider, getAuth, reauthenticateWithPopup } from "firebase/auth";

// ============================================================
// Preset reminder templates
// ============================================================

const PRESET_REMINDERS: Array<{
  title: string;
  description: string;
  category: EcoReminderSchema["category"];
  recurrence: EcoReminderSchema["recurrence"];
}> = [
  {
    title: "Monthly Home Energy Audit",
    description:
      "Review this month's electricity bill. Check for unusual spikes. Inspect AC filters, refrigerator seals, and standby devices. Target: keep below last month's kWh.",
    category: "energy",
    recurrence: "monthly",
  },
  {
    title: "Vehicle Pollution & Tyre Check",
    description:
      "Check vehicle tyre pressure (maintain recommended PSI). Review engine air filter. Schedule PUC certificate renewal if due. Properly inflated tyres improve fuel efficiency by 4%.",
    category: "transport",
    recurrence: "monthly",
  },
  {
    title: "Meat-Free Monday Reminder",
    description:
      "Start the week with a plant-based meal. A single meat-free day saves approximately 1.5 kg CO₂e. Try a dal, paneer, or vegetable dish from a new region of India.",
    category: "diet",
    recurrence: "weekly",
  },
  {
    title: "Quarterly Carbon Footprint Review",
    description:
      "Log back into EcoTrace India and recalculate your carbon footprint. Compare against last quarter. Identify which category changed the most and set a target for next quarter.",
    category: "general",
    recurrence: "quarterly",
  },
  {
    title: "Solar Panel Performance Check",
    description:
      "Review monthly solar generation report from your inverter app. Clean panels if dusty (especially in summer/monsoon). Track avoided CO₂e on EcoTrace dashboard.",
    category: "energy",
    recurrence: "monthly",
  },
  {
    title: "Public Transport Day",
    description:
      "Use metro, local train, or bus instead of your personal vehicle for all trips today. Track the carbon saved versus your usual commute mode.",
    category: "transport",
    recurrence: "weekly",
  },
];

// ============================================================
// Helpers
// ============================================================

function getTodayISO(): string {
  return new Date().toISOString().split("T")[0] ?? "";
}

async function getGoogleAccessToken(): Promise<string> {
  const auth = getAuth();
  const currentUser = auth.currentUser;
  if (!currentUser) throw new Error("Not authenticated");

  const provider = new GoogleAuthProvider();
  provider.addScope("https://www.googleapis.com/auth/calendar.events");

  const result = await reauthenticateWithPopup(currentUser, provider);
  const credential = GoogleAuthProvider.credentialFromResult(result);
  if (!credential?.accessToken) {
    throw new Error("Could not retrieve Google Calendar access token");
  }
  return credential.accessToken;
}

// ============================================================
// Single reminder form
// ============================================================

interface ReminderFormData extends EcoReminderSchema {}

interface CreateReminderStatus {
  type: "success" | "error";
  message: string;
  calendarLink?: string | undefined;
}

export default function EcoCalendarReminders(): React.JSX.Element {
  const { user } = useAuth();
  const [status, setStatus] = useState<CreateReminderStatus | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [selectedPreset, setSelectedPreset] = useState<number | null>(null);

  const titleId = useId();
  const descId = useId();
  const catId = useId();
  const recId = useId();
  const dateId = useId();

  const {
    register,
    handleSubmit,
    reset,
    setValue,
    formState: { errors },
  } = useForm<ReminderFormData>({
    resolver: zodResolver(ecoReminderSchema),
    defaultValues: {
      title: "",
      description: "",
      category: "general",
      recurrence: "monthly",
      startDate: getTodayISO(),
    },
  });

  const applyPreset = useCallback(
    (index: number): void => {
      const preset = PRESET_REMINDERS[index];
      if (!preset) return;
      setSelectedPreset(index);
      setValue("title", preset.title);
      setValue("description", preset.description);
      setValue("category", preset.category);
      setValue("recurrence", preset.recurrence);
      setValue("startDate", getTodayISO());
    },
    [setValue]
  );

  const onSubmit: SubmitHandler<ReminderFormData> = useCallback(
    async (data) => {
      if (!user) {
        setStatus({
          type: "error",
          message: "Please sign in with Google to add calendar reminders.",
        });
        return;
      }

      setSubmitting(true);
      setStatus(null);

      try {
        const accessToken = await getGoogleAccessToken();

        const response = await fetch("/api/calendar", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ reminder: data, accessToken }),
        });

        const result = await response.json() as {
          success?: boolean;
          message?: string;
          calendarLink?: string;
          error?: string;
        };

        if (!response.ok) {
          throw new Error(result.error ?? "Failed to create calendar event");
        }

        setStatus({
          type: "success",
          message: result.message ?? "Reminder added to your Google Calendar!",
          calendarLink: result.calendarLink,
        });

        reset({
          title: "",
          description: "",
          category: "general",
          recurrence: "monthly",
          startDate: getTodayISO(),
        });
        setSelectedPreset(null);
      } catch (error) {
        setStatus({
          type: "error",
          message:
            error instanceof Error
              ? error.message
              : "Failed to add reminder. Please try again.",
        });
      } finally {
        setSubmitting(false);
      }
    },
    [user, reset]
  );

  return (
    <div className="space-y-8">
      {/* Preset quick-add */}
      <section aria-labelledby="presets-heading">
        <h2
          id="presets-heading"
          className="text-lg font-bold text-gray-900 dark:text-gray-50 mb-4"
        >
          Quick-Add Eco Reminders
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {PRESET_REMINDERS.map((preset, index) => {
            const isSelected = selectedPreset === index;
            const categoryColors: Record<string, string> = {
              energy: "border-yellow-300 dark:border-yellow-700",
              transport: "border-blue-300 dark:border-blue-700",
              diet: "border-green-300 dark:border-green-700",
              general: "border-emerald-300 dark:border-emerald-700",
            };
            const categoryEmojis: Record<string, string> = {
              energy: "⚡",
              transport: "🚲",
              diet: "🥗",
              general: "🌿",
            };

            return (
              <button
                key={index}
                type="button"
                onClick={() => applyPreset(index)}
                aria-pressed={isSelected}
                aria-label={`Use preset: ${preset.title}`}
                className={`text-left p-4 rounded-xl border-2 transition-all hover:shadow-md focus-visible:ring-2 focus-visible:ring-emerald-500 ${
                  isSelected
                    ? "border-emerald-500 bg-emerald-50 dark:bg-emerald-950"
                    : `border-gray-200 dark:border-gray-700 ${categoryColors[preset.category] ?? ""} hover:border-emerald-300`
                }`}
              >
                <div className="flex items-start gap-2">
                  <span className="text-xl shrink-0" aria-hidden="true">
                    {categoryEmojis[preset.category]}
                  </span>
                  <div>
                    <p className="text-sm font-semibold text-gray-900 dark:text-gray-100 leading-tight">
                      {preset.title}
                    </p>
                    <p className="text-xs text-gray-500 dark:text-gray-400 mt-1 capitalize">
                      {preset.recurrence} · {preset.category}
                    </p>
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* Custom reminder form */}
      <section aria-labelledby="custom-reminder-heading">
        <h2
          id="custom-reminder-heading"
          className="text-lg font-bold text-gray-900 dark:text-gray-50 mb-4 flex items-center gap-2"
        >
          <Plus className="w-5 h-5 text-emerald-600" aria-hidden="true" />
          Customize & Add to Google Calendar
        </h2>

        <form
          onSubmit={handleSubmit(onSubmit)}
          noValidate
          aria-label="Create eco reminder form"
          className="eco-card p-6 space-y-5"
        >
          {/* Title */}
          <div>
            <label htmlFor={titleId} className="eco-label">
              Reminder Title
              <span className="text-red-500 ml-1" aria-hidden="true">*</span>
            </label>
            <input
              id={titleId}
              type="text"
              placeholder="e.g. Monthly Energy Audit"
              aria-invalid={!!errors.title}
              aria-describedby={errors.title ? `${titleId}-err` : undefined}
              aria-required="true"
              className="eco-input"
              {...register("title")}
            />
            {errors.title && (
              <p id={`${titleId}-err`} className="eco-error" role="alert">
                {errors.title.message}
              </p>
            )}
          </div>

          {/* Description */}
          <div>
            <label htmlFor={descId} className="eco-label">
              Description
            </label>
            <textarea
              id={descId}
              rows={3}
              placeholder="What should you do during this reminder?"
              aria-invalid={!!errors.description}
              aria-describedby={errors.description ? `${descId}-err` : undefined}
              className="eco-input resize-none"
              {...register("description")}
            />
            {errors.description && (
              <p id={`${descId}-err`} className="eco-error" role="alert">
                {errors.description.message}
              </p>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            {/* Category */}
            <div>
              <label htmlFor={catId} className="eco-label">
                Category
              </label>
              <select
                id={catId}
                className="eco-input"
                {...register("category")}
              >
                <option value="energy">⚡ Energy</option>
                <option value="transport">🚲 Transport</option>
                <option value="diet">🥗 Diet</option>
                <option value="general">🌿 General</option>
              </select>
            </div>

            {/* Recurrence */}
            <div>
              <label htmlFor={recId} className="eco-label">
                Repeat
              </label>
              <select
                id={recId}
                className="eco-input"
                {...register("recurrence")}
              >
                <option value="weekly">Weekly</option>
                <option value="monthly">Monthly</option>
                <option value="quarterly">Quarterly</option>
              </select>
            </div>

            {/* Start date */}
            <div>
              <label htmlFor={dateId} className="eco-label">
                Start Date
                <span className="text-red-500 ml-1" aria-hidden="true">*</span>
              </label>
              <input
                id={dateId}
                type="date"
                aria-invalid={!!errors.startDate}
                aria-describedby={errors.startDate ? `${dateId}-err` : undefined}
                aria-required="true"
                className="eco-input"
                {...register("startDate")}
              />
              {errors.startDate && (
                <p id={`${dateId}-err`} className="eco-error" role="alert">
                  {errors.startDate.message}
                </p>
              )}
            </div>
          </div>

          {/* Status message */}
          {status && (
            <div
              className={`flex items-start gap-2 p-4 rounded-xl text-sm ${
                status.type === "success"
                  ? "bg-emerald-50 dark:bg-emerald-950 text-emerald-800 dark:text-emerald-200 border border-emerald-200 dark:border-emerald-800"
                  : "bg-red-50 dark:bg-red-950 text-red-800 dark:text-red-200 border border-red-200 dark:border-red-800"
              }`}
              role="status"
              aria-live="polite"
            >
              {status.type === "success" ? (
                <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
              ) : (
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
              )}
              <div>
                <p>{status.message}</p>
                {status.calendarLink && (
                  <a
                    href={status.calendarLink}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 mt-1 font-medium underline hover:no-underline"
                    aria-label="View the created event in Google Calendar (opens in new tab)"
                  >
                    View in Google Calendar
                    <ExternalLink className="w-3 h-3" aria-hidden="true" />
                  </a>
                )}
              </div>
            </div>
          )}

          {!user && (
            <div
              className="flex items-start gap-2 p-3 rounded-xl bg-amber-50 dark:bg-amber-950 text-amber-800 dark:text-amber-200 text-sm border border-amber-200 dark:border-amber-800"
              role="note"
            >
              <Calendar className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
              <p>
                Sign in with Google to add reminders to your personal Google Calendar.
              </p>
            </div>
          )}

          <button
            type="submit"
            disabled={submitting || !user}
            className="btn-primary w-full sm:w-auto"
            aria-label="Add this eco reminder to your Google Calendar"
          >
            {submitting ? (
              <>
                <span
                  className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"
                  aria-hidden="true"
                />
                Adding to Calendar...
              </>
            ) : (
              <>
                <Calendar className="w-4 h-4" aria-hidden="true" />
                Add to Google Calendar
              </>
            )}
          </button>
        </form>
      </section>
    </div>
  );
}
