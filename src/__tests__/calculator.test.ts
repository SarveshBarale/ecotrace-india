/**
 * EcoTrace India — Carbon Calculator Test Suite
 * Pattern: AAA (Arrange, Act, Assert)
 * Coverage: Boundaries, Edge Cases, Missing Data, Extreme Values
 */

import {
  calculateCarbonFootprint,
  calculateElectricityEmissions,
  calculateTransportEmissions,
  calculateCookingEmissions,
  calculateDietEmissions,
  calculateEquivalencies,
  calculateReductionMilestones,
  getStateEmissionFactor,
  getTransportLabel,
  getCookingFuelLabel,
} from "@/lib/utils/calculator";

import type {
  CarbonFootprintInput,
  TransportEntry,
  CookingEntry,
  EmissionBreakdown,
} from "@/types";

// ============================================================
// Test Data Factories
// ============================================================

function makeDefaultInput(
  overrides: Partial<CarbonFootprintInput> = {}
): CarbonFootprintInput {
  return {
    state: "Maharashtra",
    householdSize: 4,
    monthlyElectricityKwh: 200,
    transport: [
      {
        mode: "two_wheeler_petrol",
        distanceKmPerDay: 15,
        daysPerWeek: 5,
      },
    ],
    cooking: [
      {
        fuel: "lpg_cylinder_14kg",
        unitsPerMonth: 1,
      },
    ],
    appliances: [],
    diet: "lacto_vegetarian",
    ...overrides,
  };
}

// ============================================================
// calculateElectricityEmissions
// ============================================================

describe("calculateElectricityEmissions", () => {
  it("should return correct annual emissions for Maharashtra (0.81 factor)", () => {
    // Arrange
    const state = "Maharashtra" as const;
    const monthlyKwh = 100;

    // Act
    const result = calculateElectricityEmissions(state, monthlyKwh);

    // Assert: 100 kWh/month × 12 months × 0.81 factor = 972 kg CO2e
    expect(result).toBeCloseTo(972, 0);
  });

  it("should return correct annual emissions for Karnataka (0.63 factor)", () => {
    // Arrange
    const state = "Karnataka" as const;
    const monthlyKwh = 150;

    // Act
    const result = calculateElectricityEmissions(state, monthlyKwh);

    // Assert: 150 × 12 × 0.63 = 1134
    expect(result).toBeCloseTo(1134, 0);
  });

  it("should return correct emissions for low-emission state Himachal Pradesh (0.18)", () => {
    // Arrange
    const state = "Himachal Pradesh" as const;
    const monthlyKwh = 200;

    // Act
    const result = calculateElectricityEmissions(state, monthlyKwh);

    // Assert: 200 × 12 × 0.18 = 432
    expect(result).toBeCloseTo(432, 0);
  });

  it("should return 0 for zero electricity consumption", () => {
    // Arrange
    const state = "Delhi" as const;
    const monthlyKwh = 0;

    // Act
    const result = calculateElectricityEmissions(state, monthlyKwh);

    // Assert
    expect(result).toBe(0);
  });

  it("should return 0 for negative electricity consumption (boundary guard)", () => {
    // Arrange
    const state = "Delhi" as const;
    const monthlyKwh = -50;

    // Act
    const result = calculateElectricityEmissions(state, monthlyKwh);

    // Assert
    expect(result).toBe(0);
  });

  it("should return 0 for NaN electricity input", () => {
    // Arrange
    const state = "Uttar Pradesh" as const;
    const monthlyKwh = NaN;

    // Act
    const result = calculateElectricityEmissions(state, monthlyKwh);

    // Assert
    expect(result).toBe(0);
  });

  it("should return 0 for Infinity electricity input", () => {
    // Arrange
    const state = "Bihar" as const;
    const monthlyKwh = Infinity;

    // Act
    const result = calculateElectricityEmissions(state, monthlyKwh);

    // Assert
    expect(result).toBe(0);
  });

  it("should use national average (0.82) for unknown state gracefully", () => {
    // Arrange — bypass type system for edge case testing
    const state = "Unknown State" as Parameters<typeof calculateElectricityEmissions>[0];
    const monthlyKwh = 100;

    // Act
    const result = calculateElectricityEmissions(state, monthlyKwh);

    // Assert: uses national_average = 0.82
    expect(result).toBeCloseTo(984, 0);
  });
});

// ============================================================
// calculateTransportEmissions
// ============================================================

describe("calculateTransportEmissions", () => {
  it("should calculate petrol two-wheeler emissions correctly", () => {
    // Arrange
    const transports: TransportEntry[] = [
      { mode: "two_wheeler_petrol", distanceKmPerDay: 20, daysPerWeek: 5 },
    ];

    // Act
    const result = calculateTransportEmissions(transports);

    // Assert: 20 km/day × 5 days/week × 52 weeks × 0.049 = 254.8 kg
    expect(result).toBeCloseTo(254.8, 0);
  });

  it("should return 0 for electric two-wheeler on zero-emission calculation", () => {
    // Arrange
    const transports: TransportEntry[] = [
      { mode: "cycle", distanceKmPerDay: 10, daysPerWeek: 7 },
    ];

    // Act
    const result = calculateTransportEmissions(transports);

    // Assert: cycling has 0 emission factor
    expect(result).toBe(0);
  });

  it("should handle multiple transport modes summed correctly", () => {
    // Arrange
    const transports: TransportEntry[] = [
      { mode: "two_wheeler_petrol", distanceKmPerDay: 10, daysPerWeek: 5 },
      { mode: "metro_rail", distanceKmPerDay: 5, daysPerWeek: 5 },
    ];

    // Act
    const result = calculateTransportEmissions(transports);

    // Assert:
    // Petrol 2W: 10 × 5 × 52 × 0.049 = 127.4
    // Metro: 5 × 5 × 52 × 0.011 = 14.3
    // Total ≈ 141.7
    expect(result).toBeCloseTo(141.7, 0);
  });

  it("should return 0 for empty transport array", () => {
    // Arrange
    const transports: TransportEntry[] = [];

    // Act
    const result = calculateTransportEmissions(transports);

    // Assert
    expect(result).toBe(0);
  });

  it("should return 0 for negative distance (boundary guard)", () => {
    // Arrange
    const transports: TransportEntry[] = [
      { mode: "car_petrol", distanceKmPerDay: -10, daysPerWeek: 5 },
    ];

    // Act
    const result = calculateTransportEmissions(transports);

    // Assert
    expect(result).toBe(0);
  });

  it("should skip entries with invalid daysPerWeek > 7", () => {
    // Arrange
    const transports: TransportEntry[] = [
      { mode: "car_petrol", distanceKmPerDay: 20, daysPerWeek: 8 },
    ];

    // Act
    const result = calculateTransportEmissions(transports);

    // Assert: invalid entry is skipped
    expect(result).toBe(0);
  });

  it("should return 0 for NaN distance", () => {
    // Arrange
    const transports: TransportEntry[] = [
      { mode: "car_diesel", distanceKmPerDay: NaN, daysPerWeek: 5 },
    ];

    // Act
    const result = calculateTransportEmissions(transports);

    // Assert
    expect(result).toBe(0);
  });

  it("should correctly calculate EV car emissions (lower than petrol)", () => {
    // Arrange
    const evTransport: TransportEntry[] = [
      { mode: "car_ev", distanceKmPerDay: 30, daysPerWeek: 5 },
    ];
    const petrolTransport: TransportEntry[] = [
      { mode: "car_petrol", distanceKmPerDay: 30, daysPerWeek: 5 },
    ];

    // Act
    const evResult = calculateTransportEmissions(evTransport);
    const petrolResult = calculateTransportEmissions(petrolTransport);

    // Assert: EV should always produce lower emissions than petrol
    expect(evResult).toBeLessThan(petrolResult);
  });

  it("should return 0 for walking mode", () => {
    // Arrange
    const transports: TransportEntry[] = [
      { mode: "walking", distanceKmPerDay: 3, daysPerWeek: 7 },
    ];

    // Act
    const result = calculateTransportEmissions(transports);

    // Assert
    expect(result).toBe(0);
  });
});

// ============================================================
// calculateCookingEmissions
// ============================================================

describe("calculateCookingEmissions", () => {
  it("should calculate LPG cylinder emissions correctly", () => {
    // Arrange: 2 cylinders per month
    const cooking: CookingEntry[] = [
      { fuel: "lpg_cylinder_14kg", unitsPerMonth: 2 },
    ];

    // Act
    const result = calculateCookingEmissions(cooking);

    // Assert: 2 × 36.4 × 12 = 873.6 kg
    expect(result).toBeCloseTo(873.6, 0);
  });

  it("should return near-zero for biogas (renewable)", () => {
    // Arrange
    const cooking: CookingEntry[] = [
      { fuel: "biogas", unitsPerMonth: 10 },
    ];

    // Act
    const result = calculateCookingEmissions(cooking);

    // Assert: biogas has factor 0
    expect(result).toBe(0);
  });

  it("should return 0 for empty cooking array", () => {
    // Arrange
    const cooking: CookingEntry[] = [];

    // Act
    const result = calculateCookingEmissions(cooking);

    // Assert
    expect(result).toBe(0);
  });

  it("should return 0 for negative units (boundary guard)", () => {
    // Arrange
    const cooking: CookingEntry[] = [
      { fuel: "lpg_cylinder_14kg", unitsPerMonth: -1 },
    ];

    // Act
    const result = calculateCookingEmissions(cooking);

    // Assert
    expect(result).toBe(0);
  });

  it("should calculate PNG correctly", () => {
    // Arrange: 30 SCM per month
    const cooking: CookingEntry[] = [
      { fuel: "png_piped_gas", unitsPerMonth: 30 },
    ];

    // Act
    const result = calculateCookingEmissions(cooking);

    // Assert: 30 × 2.04 × 12 = 734.4 kg
    expect(result).toBeCloseTo(734.4, 0);
  });

  it("should sum multiple fuel types correctly", () => {
    // Arrange: both LPG and PNG
    const cooking: CookingEntry[] = [
      { fuel: "lpg_cylinder_14kg", unitsPerMonth: 1 },
      { fuel: "png_piped_gas", unitsPerMonth: 10 },
    ];

    // Act
    const result = calculateCookingEmissions(cooking);

    // Assert: (1×36.4×12) + (10×2.04×12) = 436.8 + 244.8 = 681.6
    expect(result).toBeCloseTo(681.6, 0);
  });
});

// ============================================================
// calculateDietEmissions
// ============================================================

describe("calculateDietEmissions", () => {
  it("should calculate lacto-vegetarian diet emissions correctly", () => {
    // Arrange
    const diet = "lacto_vegetarian" as const;

    // Act
    const result = calculateDietEmissions(diet);

    // Assert: 1.7 kg/day × 365 days = 620.5 kg
    expect(result).toBeCloseTo(620.5, 0);
  });

  it("should calculate strict jain/vegan as lowest emission diet", () => {
    // Arrange
    const jainDiet = "strict_jain_vegan" as const;
    const heavyMeatDiet = "non_vegetarian_heavy" as const;

    // Act
    const jainResult = calculateDietEmissions(jainDiet);
    const heavyResult = calculateDietEmissions(heavyMeatDiet);

    // Assert: Jain diet should emit far less than heavy meat diet
    expect(jainResult).toBeLessThan(heavyResult);
    expect(jainResult).toBeCloseTo(438, 0); // 1.2 × 365
  });

  it("should calculate heavy non-vegetarian as highest emission diet", () => {
    // Arrange
    const diet = "non_vegetarian_heavy" as const;

    // Act
    const result = calculateDietEmissions(diet);

    // Assert: 5.6 × 365 = 2044 kg
    expect(result).toBeCloseTo(2044, 0);
  });

  it("should maintain diet emission ordering: jain < lacto < eggetarian < occasional < regular < heavy", () => {
    // Arrange & Act
    const jain = calculateDietEmissions("strict_jain_vegan");
    const lacto = calculateDietEmissions("lacto_vegetarian");
    const eggetarian = calculateDietEmissions("lacto_ovo_vegetarian");
    const occasional = calculateDietEmissions("non_vegetarian_occasional");
    const regular = calculateDietEmissions("non_vegetarian_regular");
    const heavy = calculateDietEmissions("non_vegetarian_heavy");

    // Assert: Monotonically increasing
    expect(jain).toBeLessThan(lacto);
    expect(lacto).toBeLessThan(eggetarian);
    expect(eggetarian).toBeLessThan(occasional);
    expect(occasional).toBeLessThan(regular);
    expect(regular).toBeLessThan(heavy);
  });
});

// ============================================================
// calculateCarbonFootprint (Integration Tests)
// ============================================================

describe("calculateCarbonFootprint", () => {
  it("should return a complete result object with all required fields", () => {
    // Arrange
    const input = makeDefaultInput();

    // Act
    const result = calculateCarbonFootprint(input);

    // Assert
    expect(result).toHaveProperty("annualKgCO2e");
    expect(result).toHaveProperty("annualTonnesCO2e");
    expect(result).toHaveProperty("breakdown");
    expect(result).toHaveProperty("comparedToIndiaAverage");
    expect(result).toHaveProperty("comparedToGlobalAverage");
    expect(result).toHaveProperty("equivalencies");
    expect(result).toHaveProperty("reductionMilestones");
  });

  it("should return non-negative total emissions for valid input", () => {
    // Arrange
    const input = makeDefaultInput();

    // Act
    const result = calculateCarbonFootprint(input);

    // Assert
    expect(result.annualKgCO2e).toBeGreaterThanOrEqual(0);
    expect(result.annualTonnesCO2e).toBeGreaterThanOrEqual(0);
  });

  it("should compute breakdown total equal to sum of components", () => {
    // Arrange
    const input = makeDefaultInput();

    // Act
    const result = calculateCarbonFootprint(input);
    const { electricity, transport, cooking, diet, total } = result.breakdown;

    // Assert
    expect(total).toBe(electricity + transport + cooking + diet);
  });

  it("should produce higher emissions for heavy meat eater vs vegan with same other inputs", () => {
    // Arrange
    const veganInput = makeDefaultInput({ diet: "strict_jain_vegan" });
    const heavyMeatInput = makeDefaultInput({ diet: "non_vegetarian_heavy" });

    // Act
    const veganResult = calculateCarbonFootprint(veganInput);
    const heavyMeatResult = calculateCarbonFootprint(heavyMeatInput);

    // Assert
    expect(heavyMeatResult.annualKgCO2e).toBeGreaterThan(veganResult.annualKgCO2e);
  });

  it("should produce higher emissions for car user vs public transport user", () => {
    // Arrange
    const carInput = makeDefaultInput({
      transport: [{ mode: "car_petrol", distanceKmPerDay: 30, daysPerWeek: 5 }],
    });
    const busInput = makeDefaultInput({
      transport: [{ mode: "metro_rail", distanceKmPerDay: 30, daysPerWeek: 5 }],
    });

    // Act
    const carResult = calculateCarbonFootprint(carInput);
    const busResult = calculateCarbonFootprint(busInput);

    // Assert
    expect(carResult.annualKgCO2e).toBeGreaterThan(busResult.annualKgCO2e);
  });

  it("should handle zero electricity input gracefully", () => {
    // Arrange
    const input = makeDefaultInput({ monthlyElectricityKwh: 0 });

    // Act
    const result = calculateCarbonFootprint(input);

    // Assert
    expect(result.breakdown.electricity).toBe(0);
    expect(result.annualKgCO2e).toBeGreaterThan(0); // other sources still contribute
  });

  it("should handle empty transport array gracefully", () => {
    // Arrange
    const input = makeDefaultInput({ transport: [] });

    // Act
    const result = calculateCarbonFootprint(input);

    // Assert
    expect(result.breakdown.transport).toBe(0);
    expect(result.annualKgCO2e).toBeGreaterThan(0);
  });

  it("should handle empty cooking array gracefully", () => {
    // Arrange
    const input = makeDefaultInput({ cooking: [] });

    // Act
    const result = calculateCarbonFootprint(input);

    // Assert
    expect(result.breakdown.cooking).toBe(0);
  });

  it("should generate exactly 3 reduction milestones", () => {
    // Arrange
    const input = makeDefaultInput();

    // Act
    const result = calculateCarbonFootprint(input);

    // Assert
    expect(result.reductionMilestones).toHaveLength(3);
  });

  it("should generate at least 4 equivalencies", () => {
    // Arrange
    const input = makeDefaultInput();

    // Act
    const result = calculateCarbonFootprint(input);

    // Assert
    expect(result.equivalencies.length).toBeGreaterThanOrEqual(4);
  });

  it("should scale electricity per capita correctly", () => {
    // Arrange: household of 4 vs household of 1 with same electricity usage
    const household4 = makeDefaultInput({ householdSize: 4, transport: [], cooking: [], diet: "lacto_vegetarian" });
    const household1 = makeDefaultInput({ householdSize: 1, transport: [], cooking: [], diet: "lacto_vegetarian" });

    // Act
    const result4 = calculateCarbonFootprint(household4);
    const result1 = calculateCarbonFootprint(household1);

    // Assert: Per-capita electricity for household of 4 should be much lower
    expect(result4.breakdown.electricity).toBeLessThan(result1.breakdown.electricity);
  });

  it("should return higher total for coal-heavy state vs clean energy state", () => {
    // Arrange
    const coalState = makeDefaultInput({
      state: "Chhattisgarh",
      transport: [],
      cooking: [],
    });
    const cleanState = makeDefaultInput({
      state: "Himachal Pradesh",
      transport: [],
      cooking: [],
    });

    // Act
    const coalResult = calculateCarbonFootprint(coalState);
    const cleanResult = calculateCarbonFootprint(cleanState);

    // Assert
    expect(coalResult.breakdown.electricity).toBeGreaterThan(
      cleanResult.breakdown.electricity
    );
  });

  it("should have annualTonnesCO2e = annualKgCO2e / 1000 with 2 decimal precision", () => {
    // Arrange
    const input = makeDefaultInput();

    // Act
    const result = calculateCarbonFootprint(input);

    // Assert
    const expectedTonnes = parseFloat((result.annualKgCO2e / 1000).toFixed(2));
    expect(result.annualTonnesCO2e).toBe(expectedTonnes);
  });

  it("should produce comparedToIndiaAverage as a positive number", () => {
    // Arrange
    const input = makeDefaultInput();

    // Act
    const result = calculateCarbonFootprint(input);

    // Assert
    expect(result.comparedToIndiaAverage).toBeGreaterThan(0);
    expect(Number.isFinite(result.comparedToIndiaAverage)).toBe(true);
  });
});

// ============================================================
// calculateEquivalencies
// ============================================================

describe("calculateEquivalencies", () => {
  it("should return 5 equivalencies for valid emissions value", () => {
    // Arrange
    const annualKgCO2e = 2000;

    // Act
    const result = calculateEquivalencies(annualKgCO2e);

    // Assert
    expect(result).toHaveLength(5);
  });

  it("should calculate trees needed correctly for 2000 kg CO2e", () => {
    // Arrange: 2000 kg / 21.7 kg per tree = ~93 trees
    const annualKgCO2e = 2000;

    // Act
    const result = calculateEquivalencies(annualKgCO2e);
    const treesEntry = result.find((e) => e.id === "trees_western_ghats");

    // Assert
    expect(treesEntry).toBeDefined();
    expect(treesEntry?.value).toBe(Math.ceil(2000 / 21.7));
  });

  it("should return 0 trees for 0 emissions", () => {
    // Arrange
    const annualKgCO2e = 0;

    // Act
    const result = calculateEquivalencies(annualKgCO2e);
    const treesEntry = result.find((e) => e.id === "trees_western_ghats");

    // Assert
    expect(treesEntry?.value).toBe(0);
  });

  it("should include required equivalency IDs", () => {
    // Arrange
    const annualKgCO2e = 1500;

    // Act
    const result = calculateEquivalencies(annualKgCO2e);
    const ids = result.map((e) => e.id);

    // Assert
    expect(ids).toContain("trees_western_ghats");
    expect(ids).toContain("mumbai_delhi_flights");
    expect(ids).toContain("lpg_cylinders");
    expect(ids).toContain("petrol_car_km");
  });
});

// ============================================================
// calculateReductionMilestones
// ============================================================

describe("calculateReductionMilestones", () => {
  it("should return exactly 3 milestones", () => {
    // Arrange
    const breakdown: EmissionBreakdown = {
      electricity: 500,
      transport: 800,
      cooking: 300,
      diet: 620,
      total: 2220,
    };

    // Act
    const result = calculateReductionMilestones(breakdown, 2220);

    // Assert
    expect(result).toHaveLength(3);
  });

  it("should have milestones in correct timeframe order", () => {
    // Arrange
    const breakdown: EmissionBreakdown = {
      electricity: 400,
      transport: 600,
      cooking: 200,
      diet: 620,
      total: 1820,
    };

    // Act
    const result = calculateReductionMilestones(breakdown, 1820);
    const labels = result.map((m) => m.timeframeLabel);

    // Assert: short → mid → long
    expect(labels[0]).toBe("Short-term");
    expect(labels[1]).toBe("Mid-term");
    expect(labels[2]).toBe("Long-term");
  });

  it("should have increasing reduction percentages across milestones", () => {
    // Arrange
    const breakdown: EmissionBreakdown = {
      electricity: 600,
      transport: 1000,
      cooking: 400,
      diet: 620,
      total: 2620,
    };

    // Act
    const result = calculateReductionMilestones(breakdown, 2620);

    // Assert
    expect(result[0]!.targetReductionPercent).toBeLessThan(
      result[1]!.targetReductionPercent
    );
    expect(result[1]!.targetReductionPercent).toBeLessThan(
      result[2]!.targetReductionPercent
    );
  });

  it("should include action items for each milestone", () => {
    // Arrange
    const breakdown: EmissionBreakdown = {
      electricity: 800,
      transport: 1200,
      cooking: 300,
      diet: 620,
      total: 2920,
    };

    // Act
    const result = calculateReductionMilestones(breakdown, 2920);

    // Assert: every milestone has at least 1 action item
    result.forEach((milestone) => {
      expect(milestone.actionItems.length).toBeGreaterThan(0);
    });
  });
});

// ============================================================
// Helper Functions
// ============================================================

describe("getStateEmissionFactor", () => {
  it("should return correct factor for Chhattisgarh (coal-heavy)", () => {
    // Arrange & Act
    const factor = getStateEmissionFactor("Chhattisgarh");

    // Assert
    expect(factor).toBe(1.04);
  });

  it("should return correct factor for Himachal Pradesh (hydro-rich)", () => {
    // Arrange & Act
    const factor = getStateEmissionFactor("Himachal Pradesh");

    // Assert
    expect(factor).toBe(0.18);
  });

  it("should return national average for unknown state", () => {
    // Arrange & Act
    const factor = getStateEmissionFactor("Unknown" as Parameters<typeof getStateEmissionFactor>[0]);

    // Assert
    expect(factor).toBe(0.82);
  });
});

describe("getTransportLabel", () => {
  it("should return readable label for two_wheeler_petrol", () => {
    // Arrange & Act
    const label = getTransportLabel("two_wheeler_petrol");

    // Assert
    expect(label).toBe("2-Wheeler (Petrol/ICE)");
  });

  it("should return readable label for metro_rail", () => {
    // Arrange & Act
    const label = getTransportLabel("metro_rail");

    // Assert
    expect(label).toBe("Metro Rail");
  });
});

describe("getCookingFuelLabel", () => {
  it("should return readable label for lpg_cylinder_14kg", () => {
    // Arrange & Act
    const label = getCookingFuelLabel("lpg_cylinder_14kg");

    // Assert
    expect(label).toBe("LPG Cylinder (14.2 kg)");
  });

  it("should return readable label for png_piped_gas", () => {
    // Arrange & Act
    const label = getCookingFuelLabel("png_piped_gas");

    // Assert
    expect(label).toBe("Piped Natural Gas (PNG)");
  });
});
