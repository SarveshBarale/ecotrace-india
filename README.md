# 🌿 EcoTrace India

**India's most accurate personal carbon footprint tracking and mitigation platform.**

EcoTrace India calculates your carbon footprint using state-specific emission factors calibrated for Indian electricity grids, LPG cylinders, CNG auto-rickshaws, Indian Railways, and local dietary patterns. It then generates a personalised, actionable net-zero roadmap.

[![Next.js](https://img.shields.io/badge/Next.js-14.2-black)](https://nextjs.org)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.4-blue)](https://typescriptlang.org)
[![Firebase](https://img.shields.io/badge/Firebase-10.11-orange)](https://firebase.google.com)
[![Tailwind CSS](https://img.shields.io/badge/TailwindCSS-3.4-38bdf8)](https://tailwindcss.com)
[![WCAG 2.1 AA](https://img.shields.io/badge/Accessibility-WCAG%202.1%20AA-green)](https://www.w3.org/WAI/WCAG21/)

---

## 🏗️ Architecture Overview

```
ecotrace-india/
├── src/
│   ├── app/                      # Next.js App Router (Server Components by default)
│   │   ├── layout.tsx            # Root layout with AuthProvider and Navigation
│   │   ├── page.tsx              # Homepage (Server Component)
│   │   ├── onboarding/page.tsx   # Multi-step assessment wizard
│   │   ├── calculator/page.tsx   # Results display (Client Component, session-driven)
│   │   ├── dashboard/            # Protected user dashboard with tabs
│   │   │   ├── page.tsx          # Server wrapper with Suspense
│   │   │   └── DashboardClient.tsx  # Tabbed client dashboard
│   │   ├── glossary/page.tsx     # Eco terminology + myth-buster (Server Component)
│   │   └── api/
│   │       └── calendar/route.ts # Google Calendar API route handler
│   ├── components/
│   │   ├── ui/Navigation.tsx     # Sticky accessible nav with Google Sign-In
│   │   ├── onboarding/OnboardingWizard.tsx  # 4-step form wizard
│   │   ├── calculator/
│   │   │   ├── CalculatorResults.tsx  # Full results + roadmap display
│   │   │   └── BreakdownChart.tsx     # Recharts pie chart (lazy-loaded)
│   │   ├── dashboard/
│   │   │   ├── HistoryChart.tsx       # Line chart of historical footprints
│   │   │   └── EcoCalendarReminders.tsx  # Google Calendar integration UI
│   │   └── maps/RouteComparison.tsx   # Google Maps route carbon comparison
│   ├── contexts/AuthContext.tsx  # Firebase Auth React context
│   ├── data/
│   │   └── emissionFactors.json  # All India-specific emission factors
│   ├── lib/
│   │   ├── firebase/
│   │   │   ├── config.ts         # Firebase app singleton
│   │   │   └── db.ts             # Firestore CRUD operations
│   │   ├── utils/
│   │   │   └── calculator.ts     # Core carbon calculation engine
│   │   └── validations/
│   │       └── carbonSchema.ts   # Zod schema validation
│   ├── types/index.ts            # All TypeScript interfaces
│   ├── __tests__/
│   │   └── calculator.test.ts    # Jest + RTL test suite (AAA pattern)
│   └── env.ts                    # Runtime environment variable validation
├── firestore.rules               # Firestore security rules
├── next.config.js                # Security headers + bundle optimisation
├── tailwind.config.ts            # Custom design tokens
└── jest.config.ts                # Testing configuration
```

---

## 📊 Emission Calculation Formulas

### Electricity
```
Annual_Electricity_kg = (Monthly_kWh × 12 × State_Grid_Factor) / Household_Size
```
State grid factors sourced from **CEA India CO₂ Baseline Database v18 (2023)**.  
Range: Himachal Pradesh = 0.18 kg/kWh → Chhattisgarh = 1.04 kg/kWh.

### Transport
```
Annual_Transport_kg = Σ(Distance_km/day × Days/week × 52 × Mode_Factor)
```
Emission factors per km for 17 Indian transport modes, including:
- Electric 2-wheelers: 0.008 kg/km (on India grid)
- CNG Auto-rickshaw: 0.037 kg/km
- Metro Rail: 0.011 kg/km
- Car Petrol: 0.171 kg/km

### Cooking
```
Annual_Cooking_kg = Σ(Monthly_Units × 12 × Fuel_Factor)
```
LPG 14.2 kg cylinder = **36.4 kg CO₂e** per cylinder (combustion + upstream).  
PNG piped gas = **2.04 kg CO₂e per SCM**.

### Diet
```
Annual_Diet_kg = Daily_Factor × 365
```
Factors calibrated for Indian eating patterns:
| Diet | kg CO₂e/day | Annual kg |
|------|------------|-----------|
| Strict Jain/Vegan | 1.2 | 438 |
| Lacto-Vegetarian | 1.7 | 621 |
| Eggetarian | 2.1 | 767 |
| Non-Veg (Occasional) | 3.2 | 1,168 |
| Non-Veg (Regular) | 4.1 | 1,497 |
| Non-Veg (Heavy/Daily) | 5.6 | 2,044 |

### Per-Capita Allocation
Electricity and cooking emissions are shared across household members:
```
Per_Capita_Electricity = Total_Electricity / Household_Size
Per_Capita_Cooking = Total_Cooking / Household_Size
```
Transport and diet are inherently personal and not divided.

---

## 🚀 Setup & Installation

### Prerequisites
- Node.js 20+
- A Firebase project with Authentication and Firestore enabled
- Google Cloud project with Maps JavaScript API and Calendar API enabled

### 1. Clone and Install

```bash
git clone https://github.com/your-org/ecotrace-india.git
cd ecotrace-india
npm install
```

### 2. Environment Variables

Create `.env.local`:

```env
# Firebase Configuration
NEXT_PUBLIC_FIREBASE_API_KEY=your_firebase_api_key
NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN=your_project.firebaseapp.com
NEXT_PUBLIC_FIREBASE_PROJECT_ID=your_project_id
NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET=your_project.appspot.com
NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID=your_sender_id
NEXT_PUBLIC_FIREBASE_APP_ID=1:your_app_id:web:your_hash

# Google APIs
NEXT_PUBLIC_GOOGLE_MAPS_API_KEY=your_maps_api_key
GOOGLE_CALENDAR_CLIENT_ID=your_calendar_client_id
GOOGLE_CALENDAR_CLIENT_SECRET=your_calendar_client_secret

# App
NEXT_PUBLIC_APP_URL=http://localhost:3000
NODE_ENV=development
```

Environment variables are validated at runtime using **Zod** (`src/env.ts`). The app throws a descriptive error on startup if any required variable is missing or malformed.

### 3. Firebase Setup

**Enable Authentication:**
1. Firebase Console → Authentication → Sign-in method
2. Enable **Google** provider
3. Add authorised domain: `localhost`

**Enable Firestore:**
1. Firebase Console → Firestore → Create database
2. Start in production mode
3. Deploy security rules: `firebase deploy --only firestore:rules`

**Firestore Security Rules** (`firestore.rules`):
- Users can only read/write their own documents (`request.auth.uid == userId`)
- Input validation enforced at the database rule level
- No cross-user data access permitted

### 4. Run Development Server

```bash
npm run dev
# Open http://localhost:3000
```

### 5. Run Tests

```bash
npm test                    # Run all tests with coverage
npm run test:watch          # Watch mode
npm run test:ci             # CI mode with strict coverage thresholds
```

### 6. Build for Production

```bash
npm run build
npm start
```

---

## 🔒 Security Architecture

### Input Validation (Three-Layer)
1. **Client-side**: React Hook Form + Zod schema validation before submission
2. **API Route**: Zod re-validation of all `/api/*` request bodies
3. **Firestore Rules**: Server-side validation before any database write

### Security Headers
All responses include:
- `Content-Security-Policy` — whitelists Google APIs, Firebase, and Maps
- `Strict-Transport-Security` — HSTS with preload
- `X-Frame-Options: SAMEORIGIN` — clickjacking protection
- `X-Content-Type-Options: nosniff` — MIME sniffing prevention
- `Referrer-Policy: strict-origin-when-cross-origin`
- `Permissions-Policy` — restricts camera/microphone/geolocation

### XSS Prevention
- React's default HTML escaping applied throughout
- No `dangerouslySetInnerHTML` usage
- Input sanitisation via Zod `.trim()` on all string fields
- Strict CSP blocks inline scripts from untrusted sources

---

## ♿ Accessibility (WCAG 2.1 AA)

- **Semantic HTML**: `<nav>`, `<main>`, `<header>`, `<footer>`, `<article>`, `<section>` used throughout
- **ARIA labels**: Every interactive element has descriptive `aria-label`
- **Live regions**: `aria-live="polite"` and `role="status"` on dynamic content updates
- **Keyboard navigation**: Full tab order with `focus-visible:ring-2 focus-visible:ring-emerald-500`
- **Skip link**: "Skip to main content" visible on focus for screen reader users
- **Screen reader charts**: Every Recharts visualisation has a hidden `<table>` data fallback
- **Colour contrast**: All text passes WCAG AA contrast ratios (4.5:1 minimum)
- **Reduced motion**: `@media (prefers-reduced-motion: reduce)` disables all animations
- **Form accessibility**: `aria-invalid`, `aria-describedby`, `aria-required` on all form inputs
- **Tab panels**: `role="tab"`, `role="tabpanel"`, `aria-selected`, `aria-controls` pattern

---

## ⚡ Performance Optimisation

### Code Splitting
All heavy UI components are lazy-loaded via `next/dynamic`:
- `BreakdownChart` (Recharts) — ~120KB
- `HistoryChart` (Recharts)
- `RouteComparison` (Google Maps JS API)
- `EcoCalendarReminders`

### Core Web Vitals
- **CLS = 0**: All images and chart containers have explicit `width`/`height` constraints
- **LCP optimised**: Hero section uses system fonts; no blocking resources
- **FID/INP**: Event handlers are lightweight; Firebase operations are async
- **Compression**: `compress: true` in `next.config.js`

### Bundle Optimisation
- `experimental.optimizePackageImports` for `lucide-react`, `recharts`, `framer-motion`
- Server Components used for static content (homepage, glossary)
- Client Components isolated to interactive layers only

---

## 🧪 Testing

Tests follow the **AAA pattern (Arrange, Act, Assert)**:

```typescript
it("should calculate petrol car emissions correctly", () => {
  // Arrange
  const transports = [{ mode: "car_petrol", distanceKmPerDay: 30, daysPerWeek: 5 }];

  // Act
  const result = calculateTransportEmissions(transports);

  // Assert
  expect(result).toBeCloseTo(1335.9, 0); // 30 × 5 × 52 × 0.171
});
```

**Coverage matrix:**
| Module | Tests | Covers |
|--------|-------|--------|
| `calculateElectricityEmissions` | 8 tests | State factors, zero, negative, NaN, Infinity |
| `calculateTransportEmissions` | 9 tests | Multi-mode, EV vs petrol, invalid days, zero |
| `calculateCookingEmissions` | 5 tests | LPG, PNG, biogas, multi-fuel |
| `calculateDietEmissions` | 4 tests | All 6 diet types, ordering |
| `calculateCarbonFootprint` | 12 tests | Integration, edge cases, household scaling |
| `calculateEquivalencies` | 4 tests | Tree count, zero input, required IDs |
| `calculateReductionMilestones` | 4 tests | 3 milestones, ordering, action items |
| Helper functions | 5 tests | State factors, labels |

---

## 📡 Google Services Integration

### Google Sign-In (Firebase Auth)
Users authenticate via OAuth 2.0. On sign-in:
1. Firebase creates/updates user in Authentication
2. `createUserProfile()` writes to `users/{uid}` in Firestore
3. Calendar access scope (`calendar.events`) is requested at sign-in

### Google Calendar API
**Route**: `POST /api/calendar`  
**Request**:
```json
{
  "reminder": {
    "title": "Monthly Energy Audit",
    "description": "Check electricity bill...",
    "category": "energy",
    "recurrence": "monthly",
    "startDate": "2024-02-01"
  },
  "accessToken": "ya29.Google_OAuth_Token"
}
```
**Response**:
```json
{
  "success": true,
  "eventId": "google_event_id",
  "calendarLink": "https://www.google.com/calendar/event?eid=...",
  "message": "Eco reminder added to your Google Calendar."
}
```
Events are created in `Asia/Kolkata` timezone with popup + email reminders.

### Google Maps JavaScript API
The `RouteComparison` component uses:
- `DirectionsService` — renders the route on map
- `DistanceMatrixService` — calculates real route distance in km
- Distance is then multiplied by emission factors for each transport mode

---

## 🌍 Emission Data Sources

| Data Type | Source | Year |
|-----------|--------|------|
| State Grid Factors | Central Electricity Authority (CEA) India | 2023 |
| LPG/PNG Emission Factors | MoEFCC GHG Platform India | 2022 |
| Transport Emission Factors | IPCC AR6 + Indian Transport Ministry | 2021–2023 |
| Dietary Emission Indices | FAO + Indian Council of Medical Research | 2020 |
| Tree Sequestration (Tropical) | FSI India Forest Survey | 2021 |
| Per Capita Benchmarks | World Bank, IEA | 2023 |

---

## 📄 Licence

MIT License — © 2024 EcoTrace India

---

*Built with 💚 for India's net-zero journey.*
