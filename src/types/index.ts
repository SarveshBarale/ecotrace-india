// ============================================================
// Core Domain Types for EcoTrace India
// ============================================================

export type TransportMode =
  | "two_wheeler_petrol"
  | "two_wheeler_ev"
  | "three_wheeler_auto_cng"
  | "three_wheeler_auto_petrol"
  | "three_wheeler_ev"
  | "car_petrol"
  | "car_diesel"
  | "car_cng"
  | "car_ev"
  | "city_bus"
  | "metro_rail"
  | "suburban_train"
  | "intercity_train"
  | "intercity_train_ac"
  | "domestic_flight"
  | "cycle"
  | "walking";

export type DietType =
  | "strict_jain_vegan"
  | "lacto_vegetarian"
  | "lacto_ovo_vegetarian"
  | "non_vegetarian_occasional"
  | "non_vegetarian_regular"
  | "non_vegetarian_heavy";

export type CookingFuel =
  | "lpg_cylinder_14kg"
  | "lpg_cylinder_5kg"
  | "png_piped_gas"
  | "kerosene"
  | "firewood_biomass"
  | "cow_dung_cake"
  | "electric_induction"
  | "biogas";

export type IndianState =
  | "Andhra Pradesh"
  | "Arunachal Pradesh"
  | "Assam"
  | "Bihar"
  | "Chhattisgarh"
  | "Goa"
  | "Gujarat"
  | "Haryana"
  | "Himachal Pradesh"
  | "Jharkhand"
  | "Karnataka"
  | "Kerala"
  | "Madhya Pradesh"
  | "Maharashtra"
  | "Manipur"
  | "Meghalaya"
  | "Mizoram"
  | "Nagaland"
  | "Odisha"
  | "Punjab"
  | "Rajasthan"
  | "Sikkim"
  | "Tamil Nadu"
  | "Telangana"
  | "Tripura"
  | "Uttar Pradesh"
  | "Uttarakhand"
  | "West Bengal"
  | "Delhi"
  | "Jammu and Kashmir"
  | "Ladakh"
  | "Puducherry"
  | "Chandigarh"
  | "Andaman and Nicobar Islands"
  | "Dadra and Nagar Haveli"
  | "Lakshadweep";

// ============================================================
// Carbon Calculation Input Interfaces
// ============================================================

export interface TransportEntry {
  mode: TransportMode;
  distanceKmPerDay: number;
  daysPerWeek: number;
}

export interface CookingEntry {
  fuel: CookingFuel;
  unitsPerMonth: number;
}

export interface ApplianceEntry {
  applianceKey: string;
  hoursPerDay: number;
  count: number;
}

export interface CarbonFootprintInput {
  state: IndianState;
  householdSize: number;
  monthlyElectricityKwh: number;
  transport: TransportEntry[];
  cooking: CookingEntry[];
  appliances: ApplianceEntry[];
  diet: DietType;
  longDistanceTravelKmPerYear?: number;
  longDistanceTravelMode?: TransportMode;
}

// ============================================================
// Carbon Calculation Output Interfaces
// ============================================================

export interface EmissionBreakdown {
  electricity: number;
  transport: number;
  cooking: number;
  diet: number;
  total: number;
}

export interface CarbonFootprintResult {
  annualKgCO2e: number;
  annualTonnesCO2e: number;
  breakdown: EmissionBreakdown;
  comparedToIndiaAverage: number;
  comparedToGlobalAverage: number;
  equivalencies: CarbonEquivalency[];
  reductionMilestones: ReductionMilestone[];
}

export interface CarbonEquivalency {
  id: string;
  label: string;
  value: number;
  unit: string;
  icon: string;
  description: string;
}

export interface ReductionMilestone {
  id: string;
  title: string;
  targetReductionPercent: number;
  timeframeLabel: "Short-term" | "Mid-term" | "Long-term";
  timeframeDays: number;
  actionItems: string[];
  potentialSavingKgCO2e: number;
}

// ============================================================
// Firestore Document Interfaces
// ============================================================

export interface FirestoreUserProfile {
  uid: string;
  displayName: string | null;
  email: string | null;
  photoURL: string | null;
  state: IndianState | null;
  householdSize: number;
  onboardingCompleted: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface FirestoreFootprintEntry {
  id: string;
  userId: string;
  input: CarbonFootprintInput;
  result: CarbonFootprintResult;
  recordedAt: string;
  month: string;
  year: number;
}

export interface FirestoreOffsetEntry {
  id: string;
  userId: string;
  offsetType: string;
  units: number;
  kgCO2eOffset: number;
  date: string;
  notes: string;
}

// ============================================================
// Onboarding State Types
// ============================================================

export type OnboardingStep =
  | "location"
  | "household"
  | "transport"
  | "energy"
  | "cooking"
  | "diet"
  | "review";

export interface OnboardingState {
  currentStep: OnboardingStep;
  completedSteps: OnboardingStep[];
  data: Partial<CarbonFootprintInput>;
}

// ============================================================
// Google Calendar Types
// ============================================================

export interface EcoReminder {
  id: string;
  title: string;
  description: string;
  recurrence: "weekly" | "monthly" | "quarterly";
  category: "energy" | "transport" | "diet" | "general";
  startDate: string;
}

// ============================================================
// Maps Route Types
// ============================================================

export interface RouteComparisonInput {
  origin: string;
  destination: string;
  privateMode: TransportMode;
  publicMode: TransportMode;
}

export interface RouteComparisonResult {
  distanceKm: number;
  privateCarbonKg: number;
  publicCarbonKg: number;
  savingKg: number;
  savingPercent: number;
}

// ============================================================
// UI State Types
// ============================================================

export interface ToastMessage {
  id: string;
  type: "success" | "error" | "warning" | "info";
  title: string;
  message: string;
  durationMs?: number;
}

export interface AuthState {
  user: FirebaseUser | null;
  loading: boolean;
  error: string | null;
}

export interface FirebaseUser {
  uid: string;
  email: string | null;
  displayName: string | null;
  photoURL: string | null;
  emailVerified: boolean;
}
