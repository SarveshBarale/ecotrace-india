"use client";

import React, { useState, useCallback, useId } from "react";
import { useForm, type SubmitHandler } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useRouter } from "next/navigation";
import {
  MapPin,
  Users,
  Car,
  Zap,
  Flame,
  Utensils,
  CheckCircle2,
  ArrowLeft,
  ArrowRight,
  Plus,
  Trash2,
  ChevronRight,
} from "lucide-react";
import {
  locationStepSchema,
  transportStepSchema,
  cookingStepSchema,
  dietStepSchema,
  type LocationStepSchema,
  type TransportStepSchema,
  type CookingStepSchema,
  type DietStepSchema,
} from "@/lib/validations/carbonSchema";
import { calculateCarbonFootprint } from "@/lib/utils/calculator";
import type {
  CarbonFootprintInput,
  TransportEntry,
  CookingEntry,
  IndianState,
  DietType,
} from "@/types";
import emissionFactors from "@/data/emissionFactors.json";

// ============================================================
// Constants
// ============================================================

const INDIAN_STATES = Object.keys(
  emissionFactors.electricity.states
) as IndianState[];

const TRANSPORT_MODES = Object.entries(
  emissionFactors.transportation.modes
).map(([key, val]) => ({
  key: key as TransportEntry["mode"],
  label: val.label,
  factor: val.factor,
}));

const COOKING_FUELS = Object.entries(
  emissionFactors.household.cooking.fuels
).map(([key, val]) => ({
  key: key as CookingEntry["fuel"],
  label: val.label,
  unit: val.unit_label,
}));

const DIET_OPTIONS = Object.entries(emissionFactors.diet.types).map(
  ([key, val]) => ({
    key: key as DietType,
    label: val.label,
    description: val.description,
    factor: val.factor,
  })
);

const STEPS = [
  { id: "location", label: "Location", icon: MapPin },
  { id: "transport", label: "Transport", icon: Car },
  { id: "cooking", label: "Cooking", icon: Flame },
  { id: "diet", label: "Diet", icon: Utensils },
  { id: "review", label: "Review", icon: CheckCircle2 },
] as const;

type StepId = (typeof STEPS)[number]["id"];

// ============================================================
// Step Components
// ============================================================

interface LocationStepProps {
  onNext: (data: LocationStepSchema) => void;
  defaultValues: {
    state?: LocationStepSchema["state"] | undefined;
    householdSize?: LocationStepSchema["householdSize"] | undefined;
  };
}

function LocationStep({ onNext, defaultValues }: LocationStepProps): React.JSX.Element {
  const stateSelectId = useId();
  const householdId = useId();

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<LocationStepSchema>({
    resolver: zodResolver(locationStepSchema),
    defaultValues: {
      ...(defaultValues.state !== undefined && { state: defaultValues.state }),
      householdSize: defaultValues.householdSize ?? 4,
    },
  });

  const onSubmit: SubmitHandler<LocationStepSchema> = (data) => {
    onNext(data);
  };

  return (
    <form
      onSubmit={handleSubmit(onSubmit)}
      noValidate
      aria-label="Location and household step"
    >
      <div className="space-y-6">
        <div>
          <label htmlFor={stateSelectId} className="eco-label">
            Which state do you live in?
            <span className="text-red-500 ml-1" aria-hidden="true">*</span>
          </label>
          <p className="text-xs text-gray-500 dark:text-gray-400 mb-2" id={`${stateSelectId}-desc`}>
            This determines your electricity grid emission factor
          </p>
          <select
            id={stateSelectId}
            aria-describedby={`${stateSelectId}-desc ${errors.state ? `${stateSelectId}-err` : ""}`}
            aria-required="true"
            aria-invalid={!!errors.state}
            className="eco-input"
            {...register("state")}
          >
            <option value="">Select your state or UT</option>
            {INDIAN_STATES.map((state) => (
              <option key={state} value={state}>
                {state}
              </option>
            ))}
          </select>
          {errors.state && (
            <p
              id={`${stateSelectId}-err`}
              className="eco-error"
              role="alert"
              aria-live="polite"
            >
              {errors.state.message}
            </p>
          )}
        </div>

        <div>
          <label htmlFor={householdId} className="eco-label">
            How many people live in your household?
            <span className="text-red-500 ml-1" aria-hidden="true">*</span>
          </label>
          <p className="text-xs text-gray-500 dark:text-gray-400 mb-2" id={`${householdId}-desc`}>
            Electricity and cooking emissions are shared across household members
          </p>
          <input
            id={householdId}
            type="number"
            min={1}
            max={20}
            aria-describedby={`${householdId}-desc ${errors.householdSize ? `${householdId}-err` : ""}`}
            aria-required="true"
            aria-invalid={!!errors.householdSize}
            className="eco-input"
            {...register("householdSize", { valueAsNumber: true })}
          />
          {errors.householdSize && (
            <p
              id={`${householdId}-err`}
              className="eco-error"
              role="alert"
              aria-live="polite"
            >
              {errors.householdSize.message}
            </p>
          )}
        </div>
      </div>

      <div className="mt-8 flex justify-end">
        <button type="submit" className="btn-primary">
          Next: Transport
          <ArrowRight className="w-4 h-4" aria-hidden="true" />
        </button>
      </div>
    </form>
  );
}

// ============================================================
// Transport Step
// ============================================================

interface TransportStepProps {
  onNext: (data: TransportStepSchema) => void;
  onBack: () => void;
  defaultValues: {
    transport?: TransportStepSchema["transport"] | undefined;
  };
}

function TransportStep({ onNext, onBack, defaultValues }: TransportStepProps): React.JSX.Element {
  const [transports, setTransports] = useState<TransportEntry[]>(
    defaultValues.transport ?? [
      { mode: "two_wheeler_petrol", distanceKmPerDay: 10, daysPerWeek: 5 },
    ]
  );
  const [error, setError] = useState<string | null>(null);
  const listId = useId();

  const addTransport = useCallback((): void => {
    setTransports((prev) => [
      ...prev,
      { mode: "city_bus", distanceKmPerDay: 0, daysPerWeek: 5 },
    ]);
  }, []);

  const removeTransport = useCallback((index: number): void => {
    setTransports((prev) => prev.filter((_, i) => i !== index));
  }, []);

  const updateTransport = useCallback(
    <K extends keyof TransportEntry>(
      index: number,
      field: K,
      value: TransportEntry[K]
    ): void => {
      setTransports((prev) =>
        prev.map((t, i) => (i === index ? { ...t, [field]: value } : t))
      );
    },
    []
  );

  const handleNext = (): void => {
    const result = transportStepSchema.safeParse({ transport: transports });
    if (!result.success) {
      setError(result.error.errors[0]?.message ?? "Please check your transport entries");
      return;
    }
    setError(null);
    onNext({ transport: transports });
  };

  return (
    <div aria-label="Transport step">
      <p className="text-sm text-gray-600 dark:text-gray-400 mb-6">
        Add all your regular commute and travel modes. Include daily distance and how many days per week.
      </p>

      {error && (
        <div
          className="mb-4 p-3 rounded-xl bg-red-50 dark:bg-red-950 border border-red-200 dark:border-red-800 text-red-700 dark:text-red-300 text-sm"
          role="alert"
          aria-live="assertive"
        >
          {error}
        </div>
      )}

      <ul id={listId} className="space-y-4" aria-label="Transport modes list">
        {transports.map((transport, index) => (
          <li
            key={index}
            className="eco-card p-4"
            aria-label={`Transport entry ${index + 1}`}
          >
            <div className="flex items-center justify-between mb-3">
              <span className="text-sm font-semibold text-gray-700 dark:text-gray-300">
                Transport {index + 1}
              </span>
              {transports.length > 1 && (
                <button
                  type="button"
                  onClick={() => removeTransport(index)}
                  className="text-red-500 hover:text-red-700 p-1 rounded-lg focus-visible:ring-2 focus-visible:ring-red-500"
                  aria-label={`Remove transport entry ${index + 1}`}
                >
                  <Trash2 className="w-4 h-4" aria-hidden="true" />
                </button>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="sm:col-span-1">
                <label
                  htmlFor={`mode-${index}`}
                  className="eco-label text-xs"
                >
                  Mode
                </label>
                <select
                  id={`mode-${index}`}
                  className="eco-input text-sm"
                  value={transport.mode}
                  onChange={(e) =>
                    updateTransport(
                      index,
                      "mode",
                      e.target.value as TransportEntry["mode"]
                    )
                  }
                  aria-label={`Transport mode for entry ${index + 1}`}
                >
                  {TRANSPORT_MODES.map((mode) => (
                    <option key={mode.key} value={mode.key}>
                      {mode.label}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label
                  htmlFor={`distance-${index}`}
                  className="eco-label text-xs"
                >
                  km/day
                </label>
                <input
                  id={`distance-${index}`}
                  type="number"
                  min={0}
                  max={1000}
                  step={0.5}
                  className="eco-input text-sm"
                  value={transport.distanceKmPerDay}
                  onChange={(e) =>
                    updateTransport(
                      index,
                      "distanceKmPerDay",
                      parseFloat(e.target.value) || 0
                    )
                  }
                  aria-label={`Daily distance in km for entry ${index + 1}`}
                />
              </div>

              <div>
                <label
                  htmlFor={`days-${index}`}
                  className="eco-label text-xs"
                >
                  Days/week
                </label>
                <input
                  id={`days-${index}`}
                  type="number"
                  min={0}
                  max={7}
                  className="eco-input text-sm"
                  value={transport.daysPerWeek}
                  onChange={(e) =>
                    updateTransport(
                      index,
                      "daysPerWeek",
                      parseInt(e.target.value, 10) || 0
                    )
                  }
                  aria-label={`Days per week for entry ${index + 1}`}
                />
              </div>
            </div>
          </li>
        ))}
      </ul>

      <button
        type="button"
        onClick={addTransport}
        className="mt-4 flex items-center gap-2 text-sm text-emerald-600 dark:text-emerald-400 hover:text-emerald-700 dark:hover:text-emerald-300 font-medium focus-visible:ring-2 focus-visible:ring-emerald-500 rounded-lg px-2 py-1"
        aria-label="Add another transport mode"
      >
        <Plus className="w-4 h-4" aria-hidden="true" />
        Add transport mode
      </button>

      <div className="mt-8 flex justify-between">
        <button
          type="button"
          onClick={onBack}
          className="btn-secondary"
          aria-label="Go back to location step"
        >
          <ArrowLeft className="w-4 h-4" aria-hidden="true" />
          Back
        </button>
        <button
          type="button"
          onClick={handleNext}
          className="btn-primary"
        >
          Next: Cooking
          <ArrowRight className="w-4 h-4" aria-hidden="true" />
        </button>
      </div>
    </div>
  );
}

// ============================================================
// Cooking Step
// ============================================================

interface CookingStepProps {
  onNext: (data: CookingStepSchema) => void;
  onBack: () => void;
 defaultValues: {
    cooking?: CookingStepSchema["cooking"] | undefined;
  };
}

function CookingStep({ onNext, onBack, defaultValues }: CookingStepProps): React.JSX.Element {
  const [cookingEntries, setCookingEntries] = useState<CookingEntry[]>(
    defaultValues.cooking ?? [{ fuel: "lpg_cylinder_14kg", unitsPerMonth: 1 }]
  );
  const [error, setError] = useState<string | null>(null);

  const addCooking = useCallback((): void => {
    setCookingEntries((prev) => [
      ...prev,
      { fuel: "png_piped_gas", unitsPerMonth: 0 },
    ]);
  }, []);

  const removeCooking = useCallback((index: number): void => {
    setCookingEntries((prev) => prev.filter((_, i) => i !== index));
  }, []);

  const updateCooking = useCallback(
    <K extends keyof CookingEntry>(
      index: number,
      field: K,
      value: CookingEntry[K]
    ): void => {
      setCookingEntries((prev) =>
        prev.map((c, i) => (i === index ? { ...c, [field]: value } : c))
      );
    },
    []
  );

  const handleNext = (): void => {
    const result = cookingStepSchema.safeParse({ cooking: cookingEntries });
    if (!result.success) {
      setError(result.error.errors[0]?.message ?? "Please check cooking entries");
      return;
    }
    setError(null);
    onNext({ cooking: cookingEntries });
  };

  return (
    <div aria-label="Cooking fuel step">
      <p className="text-sm text-gray-600 dark:text-gray-400 mb-6">
        Add all cooking fuels you use. For LPG, count cylinders purchased per month.
      </p>

      {error && (
        <div
          className="mb-4 p-3 rounded-xl bg-red-50 dark:bg-red-950 border border-red-200 dark:border-red-800 text-red-700 dark:text-red-300 text-sm"
          role="alert"
          aria-live="assertive"
        >
          {error}
        </div>
      )}

      <ul className="space-y-4" aria-label="Cooking fuel entries">
        {cookingEntries.map((entry, index) => {
          const fuelMeta = COOKING_FUELS.find((f) => f.key === entry.fuel);
          return (
            <li
              key={index}
              className="eco-card p-4"
              aria-label={`Cooking entry ${index + 1}`}
            >
              <div className="flex items-center justify-between mb-3">
                <span className="text-sm font-semibold text-gray-700 dark:text-gray-300">
                  Fuel {index + 1}
                </span>
                {cookingEntries.length > 1 && (
                  <button
                    type="button"
                    onClick={() => removeCooking(index)}
                    className="text-red-500 hover:text-red-700 p-1 rounded-lg focus-visible:ring-2 focus-visible:ring-red-500"
                    aria-label={`Remove cooking entry ${index + 1}`}
                  >
                    <Trash2 className="w-4 h-4" aria-hidden="true" />
                  </button>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label
                    htmlFor={`fuel-type-${index}`}
                    className="eco-label text-xs"
                  >
                    Fuel type
                  </label>
                  <select
                    id={`fuel-type-${index}`}
                    className="eco-input text-sm"
                    value={entry.fuel}
                    onChange={(e) =>
                      updateCooking(
                        index,
                        "fuel",
                        e.target.value as CookingEntry["fuel"]
                      )
                    }
                    aria-label={`Fuel type for entry ${index + 1}`}
                  >
                    {COOKING_FUELS.map((fuel) => (
                      <option key={fuel.key} value={fuel.key}>
                        {fuel.label}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label
                    htmlFor={`fuel-units-${index}`}
                    className="eco-label text-xs"
                  >
                    Units per month
                    {fuelMeta && (
                      <span className="text-gray-400 ml-1">
                        ({fuelMeta.unit})
                      </span>
                    )}
                  </label>
                  <input
                    id={`fuel-units-${index}`}
                    type="number"
                    min={0}
                    max={500}
                    step={0.5}
                    className="eco-input text-sm"
                    value={entry.unitsPerMonth}
                    onChange={(e) =>
                      updateCooking(
                        index,
                        "unitsPerMonth",
                        parseFloat(e.target.value) || 0
                      )
                    }
                    aria-label={`Monthly units for ${fuelMeta?.label ?? "fuel"} entry ${index + 1}`}
                  />
                </div>
              </div>
            </li>
          );
        })}
      </ul>

      <button
        type="button"
        onClick={addCooking}
        className="mt-4 flex items-center gap-2 text-sm text-emerald-600 dark:text-emerald-400 hover:text-emerald-700 font-medium focus-visible:ring-2 focus-visible:ring-emerald-500 rounded-lg px-2 py-1"
        aria-label="Add another cooking fuel"
      >
        <Plus className="w-4 h-4" aria-hidden="true" />
        Add cooking fuel
      </button>

      <div className="mt-8 flex justify-between">
        <button type="button" onClick={onBack} className="btn-secondary">
          <ArrowLeft className="w-4 h-4" aria-hidden="true" />
          Back
        </button>
        <button type="button" onClick={handleNext} className="btn-primary">
          Next: Diet
          <ArrowRight className="w-4 h-4" aria-hidden="true" />
        </button>
      </div>
    </div>
  );
}

// ============================================================
// Diet Step
// ============================================================

interface DietStepProps {
  onNext: (data: DietStepSchema) => void;
  onBack: () => void;
 defaultValues: {
    diet?: DietStepSchema["diet"] | undefined;
  };
}

function DietStep({ onNext, onBack, defaultValues }: DietStepProps): React.JSX.Element {
  const groupId = useId();
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<DietStepSchema>({
    resolver: zodResolver(dietStepSchema),
    defaultValues: { diet: defaultValues.diet ?? "lacto_vegetarian" },
  });

  const onSubmit: SubmitHandler<DietStepSchema> = (data) => {
    onNext(data);
  };

  return (
    <form onSubmit={handleSubmit(onSubmit)} noValidate aria-label="Diet step">
      <fieldset>
        <legend className="eco-label" id={groupId}>
          What best describes your regular diet?
          <span className="text-red-500 ml-1" aria-hidden="true">*</span>
        </legend>
        <p className="text-xs text-gray-500 dark:text-gray-400 mb-4">
          Diet is one of the most impactful lifestyle choices for carbon emissions.
        </p>

        <div className="space-y-3" role="group" aria-labelledby={groupId}>
          {DIET_OPTIONS.map((option) => (
            <label
              key={option.key}
              className={`flex items-start gap-3 p-4 rounded-xl border-2 cursor-pointer transition-all ${
                "border-gray-200 dark:border-gray-700 hover:border-emerald-300 dark:hover:border-emerald-700 has-[:checked]:border-emerald-500 has-[:checked]:bg-emerald-50 dark:has-[:checked]:bg-emerald-950"
              }`}
              htmlFor={`diet-${option.key}`}
            >
              <input
                id={`diet-${option.key}`}
                type="radio"
                value={option.key}
                className="mt-1 w-4 h-4 text-emerald-600 border-gray-300 focus:ring-emerald-500"
                {...register("diet")}
              />
              <div className="flex-1">
                <div className="flex items-center justify-between">
                  <span className="font-medium text-gray-900 dark:text-gray-100 text-sm">
                    {option.label}
                  </span>
                  <span className="text-xs text-gray-400 dark:text-gray-500">
                    ~{(option.factor * 365).toFixed(0)} kg CO₂e/yr
                  </span>
                </div>
                <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">
                  {option.description}
                </p>
              </div>
            </label>
          ))}
        </div>

        {errors.diet && (
          <p className="eco-error mt-2" role="alert" aria-live="polite">
            {errors.diet.message}
          </p>
        )}
      </fieldset>

      <div className="mt-8 flex justify-between">
        <button type="button" onClick={onBack} className="btn-secondary">
          <ArrowLeft className="w-4 h-4" aria-hidden="true" />
          Back
        </button>
        <button type="submit" className="btn-primary">
          Review Results
          <ArrowRight className="w-4 h-4" aria-hidden="true" />
        </button>
      </div>
    </form>
  );
}

// ============================================================
// Step Progress Indicator
// ============================================================

interface StepProgressProps {
  currentStep: StepId;
  completedSteps: StepId[];
}

function StepProgress({ currentStep, completedSteps }: StepProgressProps): React.JSX.Element {
  return (
    <nav aria-label="Onboarding progress" className="mb-8">
      <ol className="flex items-center justify-between relative">
        {/* Progress line */}
        <div
          className="absolute top-4 left-0 right-0 h-0.5 bg-gray-200 dark:bg-gray-700"
          aria-hidden="true"
        />

        {STEPS.map((step, index) => {
          const isCompleted = completedSteps.includes(step.id);
          const isCurrent = currentStep === step.id;
          const Icon = step.icon;

          return (
            <li
              key={step.id}
              className="relative flex flex-col items-center z-10"
              aria-current={isCurrent ? "step" : undefined}
            >
              <div
                className={`w-8 h-8 rounded-full flex items-center justify-center border-2 transition-colors ${
                  isCompleted
                    ? "bg-emerald-600 border-emerald-600 text-white"
                    : isCurrent
                    ? "bg-white dark:bg-gray-900 border-emerald-600 text-emerald-600"
                    : "bg-white dark:bg-gray-900 border-gray-300 dark:border-gray-600 text-gray-400"
                }`}
                aria-hidden="true"
              >
                {isCompleted ? (
                  <CheckCircle2 className="w-4 h-4" />
                ) : (
                  <Icon className="w-4 h-4" />
                )}
              </div>
              <span
                className={`mt-2 text-xs font-medium hidden sm:block ${
                  isCurrent
                    ? "text-emerald-600 dark:text-emerald-400"
                    : isCompleted
                    ? "text-gray-700 dark:text-gray-300"
                    : "text-gray-400 dark:text-gray-500"
                }`}
              >
                {step.label}
              </span>
            </li>
          );
        })}
      </ol>
      <div className="sr-only" aria-live="polite" role="status">
        Step {STEPS.findIndex((s) => s.id === currentStep) + 1} of {STEPS.length}:{" "}
        {STEPS.find((s) => s.id === currentStep)?.label}
      </div>
    </nav>
  );
}

// ============================================================
// Main Onboarding Wizard
// ============================================================

export default function OnboardingWizard(): React.JSX.Element {
  const router = useRouter();
  const [currentStep, setCurrentStep] = useState<StepId>("location");
  const [completedSteps, setCompletedSteps] = useState<StepId[]>([]);
  const [formData, setFormData] = useState<Partial<CarbonFootprintInput>>({
    householdSize: 4,
    monthlyElectricityKwh: 150,
    transport: [],
    cooking: [],
    appliances: [],
    diet: "lacto_vegetarian",
  });

  const markStepComplete = useCallback((step: StepId): void => {
    setCompletedSteps((prev) =>
      prev.includes(step) ? prev : [...prev, step]
    );
  }, []);

  const handleLocationNext = useCallback(
    (data: LocationStepSchema): void => {
      setFormData((prev) => ({
        ...prev,
        state: data.state,
        householdSize: data.householdSize,
      }));
      markStepComplete("location");
      setCurrentStep("transport");
    },
    [markStepComplete]
  );

  const handleTransportNext = useCallback(
    (data: TransportStepSchema): void => {
      setFormData((prev) => ({ ...prev, transport: data.transport }));
      markStepComplete("transport");
      setCurrentStep("cooking");
    },
    [markStepComplete]
  );

  const handleCookingNext = useCallback(
    (data: CookingStepSchema): void => {
      setFormData((prev) => ({ ...prev, cooking: data.cooking }));
      markStepComplete("cooking");
      setCurrentStep("diet");
    },
    [markStepComplete]
  );

  const handleDietNext = useCallback(
    (data: DietStepSchema): void => {
      const finalData: CarbonFootprintInput = {
        state: formData.state ?? "Maharashtra",
        householdSize: formData.householdSize ?? 4,
        monthlyElectricityKwh: formData.monthlyElectricityKwh ?? 150,
        transport: formData.transport ?? [],
        cooking: formData.cooking ?? [],
        appliances: formData.appliances ?? [],
        diet: data.diet,
      };

      setFormData(finalData);
      markStepComplete("diet");

      const result = calculateCarbonFootprint(finalData);

      // Store result in sessionStorage for the results page
      sessionStorage.setItem(
        "ecotrace_result",
        JSON.stringify({ input: finalData, result })
      );

      router.push("/calculator?from=onboarding");
    },
    [formData, markStepComplete, router]
  );

  const stepTitles: Record<StepId, string> = {
    location: "Where do you live?",
    transport: "How do you get around?",
    cooking: "How do you cook at home?",
    diet: "What do you eat?",
    review: "Calculating your footprint...",
  };

  return (
    <div className="eco-card p-6 sm:p-8">
      <div className="mb-6">
        <h2 className="text-2xl font-bold text-gray-900 dark:text-gray-50">
          {stepTitles[currentStep]}
        </h2>
        <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">
          Step {STEPS.findIndex((s) => s.id === currentStep) + 1} of {STEPS.length}
        </p>
      </div>

      <StepProgress
        currentStep={currentStep}
        completedSteps={completedSteps}
      />

      {currentStep === "location" && (
        <LocationStep
          onNext={handleLocationNext}
          defaultValues={{
            state: formData.state,
            householdSize: formData.householdSize,
          }}
        />
      )}

      {currentStep === "transport" && (
        <TransportStep
          onNext={handleTransportNext}
          onBack={() => setCurrentStep("location")}
          defaultValues={{ transport: formData.transport }}
        />
      )}

      {currentStep === "cooking" && (
        <CookingStep
          onNext={handleCookingNext}
          onBack={() => setCurrentStep("transport")}
          defaultValues={{ cooking: formData.cooking }}
        />
      )}

      {currentStep === "diet" && (
        <DietStep
          onNext={handleDietNext}
          onBack={() => setCurrentStep("cooking")}
          defaultValues={{ diet: formData.diet }}
        />
      )}
    </div>
  );
}
