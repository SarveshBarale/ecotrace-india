import { z } from "zod";

// ============================================================
// Enum Schemas
// ============================================================

export const transportModeSchema = z.enum([
  "two_wheeler_petrol",
  "two_wheeler_ev",
  "three_wheeler_auto_cng",
  "three_wheeler_auto_petrol",
  "three_wheeler_ev",
  "car_petrol",
  "car_diesel",
  "car_cng",
  "car_ev",
  "city_bus",
  "metro_rail",
  "suburban_train",
  "intercity_train",
  "intercity_train_ac",
  "domestic_flight",
  "cycle",
  "walking",
]);

export const dietTypeSchema = z.enum([
  "strict_jain_vegan",
  "lacto_vegetarian",
  "lacto_ovo_vegetarian",
  "non_vegetarian_occasional",
  "non_vegetarian_regular",
  "non_vegetarian_heavy",
]);

export const cookingFuelSchema = z.enum([
  "lpg_cylinder_14kg",
  "lpg_cylinder_5kg",
  "png_piped_gas",
  "kerosene",
  "firewood_biomass",
  "cow_dung_cake",
  "electric_induction",
  "biogas",
]);

export const indianStateSchema = z.enum([
  "Andhra Pradesh",
  "Arunachal Pradesh",
  "Assam",
  "Bihar",
  "Chhattisgarh",
  "Goa",
  "Gujarat",
  "Haryana",
  "Himachal Pradesh",
  "Jharkhand",
  "Karnataka",
  "Kerala",
  "Madhya Pradesh",
  "Maharashtra",
  "Manipur",
  "Meghalaya",
  "Mizoram",
  "Nagaland",
  "Odisha",
  "Punjab",
  "Rajasthan",
  "Sikkim",
  "Tamil Nadu",
  "Telangana",
  "Tripura",
  "Uttar Pradesh",
  "Uttarakhand",
  "West Bengal",
  "Delhi",
  "Jammu and Kashmir",
  "Ladakh",
  "Puducherry",
  "Chandigarh",
  "Andaman and Nicobar Islands",
  "Dadra and Nagar Haveli",
  "Lakshadweep",
]);

// ============================================================
// Entry Schemas
// ============================================================

export const transportEntrySchema = z.object({
  mode: transportModeSchema,
  distanceKmPerDay: z
    .number()
    .nonnegative("Distance cannot be negative")
    .max(1000, "Daily distance cannot exceed 1000 km")
    .finite("Distance must be a finite number"),
  daysPerWeek: z
    .number()
    .int("Days per week must be an integer")
    .min(0, "Days per week cannot be negative")
    .max(7, "Days per week cannot exceed 7"),
});

export const cookingEntrySchema = z.object({
  fuel: cookingFuelSchema,
  unitsPerMonth: z
    .number()
    .nonnegative("Monthly units cannot be negative")
    .max(500, "Monthly units seem unrealistically high")
    .finite("Units must be a finite number"),
});

export const applianceEntrySchema = z.object({
  applianceKey: z
    .string()
    .min(1, "Appliance key is required")
    .max(64, "Appliance key too long")
    .regex(/^[a-z0-9_]+$/, "Appliance key must be lowercase alphanumeric"),
  hoursPerDay: z
    .number()
    .nonnegative("Hours cannot be negative")
    .max(24, "Hours per day cannot exceed 24")
    .finite("Hours must be a finite number"),
  count: z
    .number()
    .int("Count must be an integer")
    .min(0, "Count cannot be negative")
    .max(20, "Appliance count seems unrealistically high"),
});

// ============================================================
// Main Calculator Input Schema
// ============================================================

export const carbonFootprintInputSchema = z.object({
  state: indianStateSchema,
  householdSize: z
    .number()
    .int("Household size must be a whole number")
    .min(1, "Household must have at least 1 member")
    .max(20, "Household size cannot exceed 20"),
  monthlyElectricityKwh: z
    .number()
    .nonnegative("Electricity consumption cannot be negative")
    .max(10000, "Monthly electricity seems unrealistically high")
    .finite("Electricity value must be a finite number"),
  transport: z
    .array(transportEntrySchema)
    .min(0)
    .max(10, "Cannot have more than 10 transport modes"),
  cooking: z
    .array(cookingEntrySchema)
    .min(0)
    .max(5, "Cannot have more than 5 cooking fuel types"),
  appliances: z
    .array(applianceEntrySchema)
    .min(0)
    .max(20, "Cannot have more than 20 appliance entries"),
  diet: dietTypeSchema,
  longDistanceTravelKmPerYear: z
    .number()
    .nonnegative("Travel distance cannot be negative")
    .max(500000, "Annual travel seems unrealistically high")
    .finite("Travel distance must be a finite number")
    .optional(),
  longDistanceTravelMode: transportModeSchema.optional(),
});

// ============================================================
// Onboarding Step Schemas
// ============================================================

export const locationStepSchema = z.object({
  state: indianStateSchema,
  householdSize: z
    .number()
    .int("Must be a whole number")
    .min(1, "At least 1 member")
    .max(20, "Cannot exceed 20 members"),
});

export const transportStepSchema = z.object({
  transport: z
    .array(transportEntrySchema)
    .min(1, "Please add at least one transport mode"),
});

export const energyStepSchema = z.object({
  monthlyElectricityKwh: z
    .number()
    .nonnegative("Cannot be negative")
    .max(10000, "Seems too high")
    .finite("Must be a valid number"),
  appliances: z.array(applianceEntrySchema),
});

export const cookingStepSchema = z.object({
  cooking: z
    .array(cookingEntrySchema)
    .min(1, "Please add at least one cooking fuel"),
});

export const dietStepSchema = z.object({
  diet: dietTypeSchema,
});

// ============================================================
// Route Comparison Schema
// ============================================================

export const routeComparisonSchema = z.object({
  origin: z
    .string()
    .min(3, "Origin must be at least 3 characters")
    .max(200, "Origin address too long")
    .trim(),
  destination: z
    .string()
    .min(3, "Destination must be at least 3 characters")
    .max(200, "Destination address too long")
    .trim(),
  privateMode: transportModeSchema,
  publicMode: transportModeSchema,
});

// ============================================================
// Calendar Reminder Schema
// ============================================================

export const ecoReminderSchema = z.object({
  title: z
    .string()
    .min(3, "Title must be at least 3 characters")
    .max(100, "Title too long")
    .trim(),
  description: z.string().max(500, "Description too long").trim(),
  recurrence: z.enum(["weekly", "monthly", "quarterly"]),
  category: z.enum(["energy", "transport", "diet", "general"]),
  startDate: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/, "Date must be in YYYY-MM-DD format"),
});

// ============================================================
// Type Exports (inferred from schemas)
// ============================================================

export type CarbonFootprintInputSchema = z.infer<typeof carbonFootprintInputSchema>;
export type TransportEntrySchema = z.infer<typeof transportEntrySchema>;
export type CookingEntrySchema = z.infer<typeof cookingEntrySchema>;
export type ApplianceEntrySchema = z.infer<typeof applianceEntrySchema>;
export type LocationStepSchema = z.infer<typeof locationStepSchema>;
export type TransportStepSchema = z.infer<typeof transportStepSchema>;
export type EnergyStepSchema = z.infer<typeof energyStepSchema>;
export type CookingStepSchema = z.infer<typeof cookingStepSchema>;
export type DietStepSchema = z.infer<typeof dietStepSchema>;
export type RouteComparisonSchema = z.infer<typeof routeComparisonSchema>;
export type EcoReminderSchema = z.infer<typeof ecoReminderSchema>;
