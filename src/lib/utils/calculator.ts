import emissionFactors from "@/data/emissionFactors.json";
import type {
  CarbonFootprintInput,
  CarbonFootprintResult,
  EmissionBreakdown,
  CarbonEquivalency,
  ReductionMilestone,
  TransportEntry,
  CookingEntry,
  ApplianceEntry,
  IndianState,
  DietType,
  TransportMode,
  CookingFuel,
} from "@/types";

// ============================================================
// Type-safe emission factor accessors
// ============================================================

interface ElectricityFactors {
  states: Record<string, number>;
  national_average: number;
}

interface TransportFactorEntry {
  factor: number;
  label: string;
  description: string;
}

interface TransportFactors {
  modes: Record<string, TransportFactorEntry>;
}

interface CookingFactorEntry {
  factor: number;
  label: string;
  unit_label: string;
  description: string;
  note?: string;
}

interface CookingFactors {
  fuels: Record<string, CookingFactorEntry>;
}

interface ApplianceEntry_EF {
  watts: number;
  label: string;
}

interface ApplianceFactors {
  items: Record<string, ApplianceEntry_EF>;
}

interface DietFactorEntry {
  factor: number;
  label: string;
  description: string;
}

interface DietFactors {
  types: Record<string, DietFactorEntry>;
}

const electricityFactors = emissionFactors.electricity as ElectricityFactors;
const transportFactors = emissionFactors.transportation as TransportFactors;
const cookingFactors = emissionFactors.household.cooking as CookingFactors;
const applianceFactors = emissionFactors.household.appliances as ApplianceFactors;
const dietFactors = emissionFactors.diet as DietFactors;
const indiaAverages = emissionFactors.india_averages;

// ============================================================
// Individual Calculation Functions
// ============================================================

/**
 * Calculate annual electricity emissions in kg CO2e
 * Uses state-specific grid emission factor
 */
export function calculateElectricityEmissions(
  state: IndianState,
  monthlyKwh: number
): number {
  if (monthlyKwh < 0 || !Number.isFinite(monthlyKwh)) {
    return 0;
  }

  const stateFactor =
    electricityFactors.states[state] ?? electricityFactors.national_average;

  const annualKwh = monthlyKwh * 12;
  return annualKwh * stateFactor;
}

/**
 * Calculate annual transport emissions in kg CO2e
 * Handles multiple transport modes with weekly frequency
 */
export function calculateTransportEmissions(
  transports: TransportEntry[]
): number {
  if (!transports || transports.length === 0) {
    return 0;
  }

  return transports.reduce((total, entry) => {
    const { mode, distanceKmPerDay, daysPerWeek } = entry;

    if (
      distanceKmPerDay < 0 ||
      !Number.isFinite(distanceKmPerDay) ||
      daysPerWeek < 0 ||
      daysPerWeek > 7
    ) {
      return total;
    }

    const modeFactor = transportFactors.modes[mode as string]?.factor ?? 0;
    const annualKm = distanceKmPerDay * daysPerWeek * 52;
    return total + annualKm * modeFactor;
  }, 0);
}

/**
 * Calculate annual cooking emissions in kg CO2e
 */
export function calculateCookingEmissions(
  cookingEntries: CookingEntry[]
): number {
  if (!cookingEntries || cookingEntries.length === 0) {
    return 0;
  }

  return cookingEntries.reduce((total, entry) => {
    const { fuel, unitsPerMonth } = entry;

    if (unitsPerMonth < 0 || !Number.isFinite(unitsPerMonth)) {
      return total;
    }

    const fuelFactor = cookingFactors.fuels[fuel as string]?.factor ?? 0;
    const annualUnits = unitsPerMonth * 12;
    return total + annualUnits * fuelFactor;
  }, 0);
}

/**
 * Calculate annual appliance electricity emissions in kg CO2e
 * Uses state grid factor for appliance electricity consumption
 */
export function calculateApplianceEmissions(
  appliances: ApplianceEntry[],
  state: IndianState
): number {
  if (!appliances || appliances.length === 0) {
    return 0;
  }

  const stateFactor =
    electricityFactors.states[state] ?? electricityFactors.national_average;

  return appliances.reduce((total, entry) => {
    const { applianceKey, hoursPerDay, count } = entry;

    if (
      hoursPerDay < 0 ||
      hoursPerDay > 24 ||
      count < 0 ||
      !Number.isFinite(hoursPerDay)
    ) {
      return total;
    }

    const applianceData = applianceFactors.items[applianceKey];
    if (!applianceData) {
      return total;
    }

    const wattsToKw = applianceData.watts / 1000;
    const annualKwh = wattsToKw * hoursPerDay * 365 * count;
    return total + annualKwh * stateFactor;
  }, 0);
}

/**
 * Calculate annual dietary emissions in kg CO2e
 */
export function calculateDietEmissions(diet: DietType): number {
  const dietEntry = dietFactors.types[diet as string];
  if (!dietEntry) {
    return dietFactors.types["lacto_vegetarian"]?.factor ?? 1.7 * 365;
  }
  return dietEntry.factor * 365;
}

// ============================================================
// Equivalency Calculations
// ============================================================

/**
 * Convert annual kg CO2e into relatable real-world equivalencies
 */
export function calculateEquivalencies(
  annualKgCO2e: number
): CarbonEquivalency[] {
  const treeSequestrationKgPerYear =
    emissionFactors.offsets.methods["tree_planting_tropical"]?.factor ?? 21.7;

  const treesNeededForOffset = Math.ceil(
    annualKgCO2e / treeSequestrationKgPerYear
  );

  const flightsMumbaiDelhi = Math.round(annualKgCO2e / 146);
  const lpgCylinders = Math.round(annualKgCO2e / 36.4);
  const kmByPetrolCar = Math.round(annualKgCO2e / 0.171);
  const ledBulbYears = parseFloat((annualKgCO2e / (0.01 * 8 * 365 * 0.82)).toFixed(1));

  return [
    {
      id: "trees_western_ghats",
      label: "Trees to Offset Annually",
      value: treesNeededForOffset,
      unit: "trees",
      icon: "🌳",
      description: `Equivalent to planting ${treesNeededForOffset} tropical trees in the Western Ghats and letting them grow for a year.`,
    },
    {
      id: "mumbai_delhi_flights",
      label: "Mumbai–Delhi Flights",
      value: flightsMumbaiDelhi,
      unit: "flights",
      icon: "✈️",
      description: `Same carbon as taking ${flightsMumbaiDelhi} one-way flights between Mumbai and Delhi.`,
    },
    {
      id: "lpg_cylinders",
      label: "LPG Cylinders (14.2 kg)",
      value: lpgCylinders,
      unit: "cylinders",
      icon: "🔥",
      description: `Equivalent to burning ${lpgCylinders} standard LPG domestic cylinders.`,
    },
    {
      id: "petrol_car_km",
      label: "Petrol Car Distance",
      value: kmByPetrolCar,
      unit: "km",
      icon: "🚗",
      description: `Same as driving a petrol car for ${kmByPetrolCar.toLocaleString("en-IN")} km.`,
    },
    {
      id: "led_bulb_years",
      label: "LED Bulbs Running",
      value: ledBulbYears,
      unit: "bulb-years",
      icon: "💡",
      description: `Equal to running ${ledBulbYears} LED bulbs non-stop for an entire year.`,
    },
  ];
}

// ============================================================
// Reduction Milestones
// ============================================================

/**
 * Generate personalized reduction roadmap based on emissions breakdown
 */
export function calculateReductionMilestones(
  breakdown: EmissionBreakdown,
  annualKgCO2e: number
): ReductionMilestone[] {
  const milestones: ReductionMilestone[] = [];
  const totalTonnes = annualKgCO2e / 1000;

  // Short-term: 0–6 months
  const shortTermActions: string[] = [];
  let shortTermSaving = 0;

  if (breakdown.electricity > 500) {
    shortTermActions.push(
      "Switch all lighting to LED bulbs (saves ~20% electricity bill)"
    );
    shortTermActions.push(
      "Set AC temperature to 24°C (saves 6% per degree above 18°C)"
    );
    shortTermSaving += breakdown.electricity * 0.15;
  }

  if (breakdown.transport > 1000) {
    shortTermActions.push(
      "Carpool or use metro/bus for 2 days per week"
    );
    shortTermActions.push(
      "Maintain tyre pressure (saves 4% fuel efficiency)"
    );
    shortTermSaving += breakdown.transport * 0.12;
  }

  if (breakdown.diet > 600) {
    shortTermActions.push(
      "Try one meat-free day per week (reduces diet footprint ~15%)"
    );
    shortTermSaving += breakdown.diet * 0.12;
  }

  shortTermActions.push("Unplug appliances on standby (vampire power ~10%)");

  milestones.push({
    id: "short_term",
    title: "Quick Wins — 10–15% Reduction",
    targetReductionPercent: 12,
    timeframeLabel: "Short-term",
    timeframeDays: 180,
    actionItems: shortTermActions.slice(0, 5),
    potentialSavingKgCO2e: shortTermSaving,
  });

  // Mid-term: 6–24 months
  const midTermActions: string[] = [];
  let midTermSaving = 0;

  if (breakdown.transport > 800) {
    midTermActions.push(
      "Switch to an electric two-wheeler or EV for daily commute"
    );
    midTermSaving += breakdown.transport * 0.35;
  }

  if (breakdown.electricity > 400) {
    midTermActions.push(
      "Install rooftop solar panels (1kW avoids ~1,200 kg CO2e annually)"
    );
    midTermActions.push(
      "Replace old AC with 5-star BEE-rated unit"
    );
    midTermSaving += breakdown.electricity * 0.4;
  }

  if (breakdown.cooking > 200) {
    midTermActions.push(
      "Transition from LPG to electric induction with solar power"
    );
    midTermSaving += breakdown.cooking * 0.25;
  }

  midTermActions.push(
    "Install solar water heater (reduces geyser electricity by 80%)"
  );
  midTermActions.push(
    "Join a local CSA (Community Supported Agriculture) for local, seasonal produce"
  );

  milestones.push({
    id: "mid_term",
    title: "Structural Changes — 30–40% Reduction",
    targetReductionPercent: 35,
    timeframeLabel: "Mid-term",
    timeframeDays: 730,
    actionItems: midTermActions.slice(0, 5),
    potentialSavingKgCO2e: midTermSaving,
  });

  // Long-term: 2–5 years
  const longTermActions: string[] = [];
  let longTermSaving = 0;

  longTermActions.push(
    "Transition to a fully electric vehicle for family transport"
  );
  longTermActions.push(
    "Install 3–5 kW rooftop solar system to achieve net-zero electricity"
  );
  longTermActions.push(
    "Shift to a predominantly plant-based diet"
  );
  longTermActions.push(
    `Offset remaining ${totalTonnes.toFixed(1)} tCO2e through SEBI-approved Indian carbon credits`
  );
  longTermActions.push(
    "Plant trees in partnership with local forest departments (Miyawaki method)"
  );

  longTermSaving = annualKgCO2e * 0.6;

  milestones.push({
    id: "long_term",
    title: "Net-Zero Pathway — 60–80% Reduction",
    targetReductionPercent: 65,
    timeframeLabel: "Long-term",
    timeframeDays: 1825,
    actionItems: longTermActions,
    potentialSavingKgCO2e: longTermSaving,
  });

  return milestones;
}

// ============================================================
// Main Orchestrator Function
// ============================================================

/**
 * Calculate complete carbon footprint from all lifestyle inputs.
 * This is the primary exported function used throughout the application.
 *
 * @param input - Validated carbon footprint input data
 * @returns Complete result with breakdown, equivalencies, and milestones
 */
export function calculateCarbonFootprint(
  input: CarbonFootprintInput
): CarbonFootprintResult {
  const electricityKg = calculateElectricityEmissions(
    input.state,
    input.monthlyElectricityKwh
  );

  const transportKg = calculateTransportEmissions(input.transport);

  const cookingKg = calculateCookingEmissions(input.cooking);

  const dietKg = calculateDietEmissions(input.diet);

  // Per-capita allocation: electricity and cooking shared across household
  const perCapitaElectricity =
    input.householdSize > 0 ? electricityKg / input.householdSize : electricityKg;
  const perCapitaCooking =
    input.householdSize > 0 ? cookingKg / input.householdSize : cookingKg;

  const breakdown: EmissionBreakdown = {
    electricity: Math.round(perCapitaElectricity),
    transport: Math.round(transportKg),
    cooking: Math.round(perCapitaCooking),
    diet: Math.round(dietKg),
    total: 0,
  };

  breakdown.total =
    breakdown.electricity +
    breakdown.transport +
    breakdown.cooking +
    breakdown.diet;

  const annualKgCO2e = breakdown.total;
  const annualTonnesCO2e = annualKgCO2e / 1000;

  const indiaAverageKg = indiaAverages.annual_per_capita_co2e_tonnes * 1000;
  const globalAverageKg = indiaAverages.global_average_annual_co2e_tonnes * 1000;

  const comparedToIndiaAverage =
    indiaAverageKg > 0
      ? parseFloat(((annualKgCO2e / indiaAverageKg) * 100).toFixed(1))
      : 100;

  const comparedToGlobalAverage =
    globalAverageKg > 0
      ? parseFloat(((annualKgCO2e / globalAverageKg) * 100).toFixed(1))
      : 100;

  const equivalencies = calculateEquivalencies(annualKgCO2e);
  const reductionMilestones = calculateReductionMilestones(breakdown, annualKgCO2e);

  return {
    annualKgCO2e,
    annualTonnesCO2e: parseFloat(annualTonnesCO2e.toFixed(2)),
    breakdown,
    comparedToIndiaAverage,
    comparedToGlobalAverage,
    equivalencies,
    reductionMilestones,
  };
}

// ============================================================
// Helper: Get state emission factor
// ============================================================

export function getStateEmissionFactor(state: IndianState): number {
  return (
    electricityFactors.states[state] ?? electricityFactors.national_average
  );
}

// ============================================================
// Helper: Get transport factor label
// ============================================================

export function getTransportLabel(mode: TransportMode): string {
  return transportFactors.modes[mode as string]?.label ?? mode;
}

// ============================================================
// Helper: Get cooking fuel label
// ============================================================

export function getCookingFuelLabel(fuel: CookingFuel): string {
  return cookingFactors.fuels[fuel as string]?.label ?? fuel;
}
