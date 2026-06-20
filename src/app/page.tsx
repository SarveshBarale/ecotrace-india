import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, Leaf, BarChart2, Map, Calendar, ShieldCheck, Zap } from "lucide-react";

export const metadata: Metadata = {
  title: "EcoTrace India — Track Your Carbon Footprint",
  description:
    "India's most accurate personal carbon footprint tracker. Get state-specific emission calculations for electricity, transport, cooking, and diet. Start your net-zero journey today.",
};

const FEATURES = [
  {
    icon: BarChart2,
    title: "India-Specific Calculations",
    description:
      "Emission factors calibrated for India's grid, LPG cylinders, CNG autos, Indian Railways, and dietary habits — not generic global averages.",
    color: "text-emerald-600 bg-emerald-50 dark:bg-emerald-950",
  },
  {
    icon: Map,
    title: "Route Carbon Comparison",
    description:
      "Compare carbon cost of your daily commute by car vs metro/bus using live Google Maps routing and Indian transit data.",
    color: "text-blue-600 bg-blue-50 dark:bg-blue-950",
  },
  {
    icon: Calendar,
    title: "Eco Reminders via Calendar",
    description:
      "Schedule monthly energy audits, vehicle checks, and green habit reminders directly to your Google Calendar.",
    color: "text-purple-600 bg-purple-50 dark:bg-purple-950",
  },
  {
    icon: ShieldCheck,
    title: "Secure & Private",
    description:
      "Your data is protected by Firebase security rules tied to your Google account. Firestore rules ensure zero cross-user access.",
    color: "text-rose-600 bg-rose-50 dark:bg-rose-950",
  },
  {
    icon: Zap,
    title: "Personalized Roadmap",
    description:
      "Get a step-by-step mitigation plan with short, mid, and long-term actions mapped to your specific emission profile.",
    color: "text-amber-600 bg-amber-50 dark:bg-amber-950",
  },
  {
    icon: Leaf,
    title: "Real Equivalencies",
    description:
      "Translate your CO₂e into trees in the Western Ghats, Mumbai–Delhi flights, or LPG cylinders burned — numbers that resonate.",
    color: "text-teal-600 bg-teal-50 dark:bg-teal-950",
  },
];

const INDIA_STATS = [
  {
    value: "1.9",
    unit: "tonnes",
    label: "India's per capita CO₂e per year",
    context: "Global average is 4.7 tonnes",
  },
  {
    value: "0.82",
    unit: "kg/kWh",
    label: "National grid emission factor",
    context: "Varies from 0.18 (HP) to 1.04 (CG)",
  },
  {
    value: "36.4",
    unit: "kg CO₂e",
    label: "Per LPG cylinder (14.2 kg)",
    context: "Most common Indian cooking fuel",
  },
  {
    value: "0.011",
    unit: "kg/km",
    label: "Metro rail emission factor",
    context: "vs 0.171 for a petrol car",
  },
];

export default function HomePage(): React.JSX.Element {
  return (
    <div className="bg-gradient-eco min-h-screen">
      {/* Hero Section */}
      <section
        className="relative overflow-hidden pt-20 pb-24 px-4 sm:px-6 lg:px-8"
        aria-labelledby="hero-heading"
      >
        <div className="max-w-4xl mx-auto text-center">
          <div
            className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-emerald-100 dark:bg-emerald-900 text-emerald-800 dark:text-emerald-200 text-sm font-medium mb-8"
            role="note"
            aria-label="Platform badge"
          >
            <Leaf className="w-3.5 h-3.5" aria-hidden="true" />
            India&apos;s Carbon Footprint Platform
          </div>

          <h1
            id="hero-heading"
            className="text-4xl sm:text-5xl lg:text-6xl font-extrabold text-gray-900 dark:text-gray-50 leading-tight tracking-tight"
          >
            Your carbon footprint,{" "}
            <span className="text-gradient-green">
              mapped to India
            </span>
          </h1>

          <p className="mt-6 text-xl text-gray-600 dark:text-gray-400 max-w-2xl mx-auto leading-relaxed">
            State-specific emission factors for electricity, CNG autos, LPG
            cylinders, Indian Railways, and local diets. Understand your impact.
            Build your net-zero path.
          </p>

          <div className="mt-10 flex flex-col sm:flex-row gap-4 justify-center items-center">
            <Link
              href="/onboarding"
              className="btn-primary text-base px-8 py-4"
              aria-label="Start your carbon footprint assessment with the onboarding wizard"
            >
              Calculate My Footprint
              <ArrowRight className="w-5 h-5" aria-hidden="true" />
            </Link>
            <Link
              href="/glossary"
              className="btn-secondary text-base px-8 py-4"
              aria-label="Learn about carbon footprint concepts in the eco glossary"
            >
              Explore Eco Glossary
            </Link>
          </div>
        </div>

        {/* Decorative background elements */}
        <div
          className="absolute inset-0 -z-10 overflow-hidden pointer-events-none"
          aria-hidden="true"
        >
          <div className="absolute top-10 left-1/4 w-72 h-72 bg-emerald-100 dark:bg-emerald-900 rounded-full opacity-30 blur-3xl" />
          <div className="absolute bottom-10 right-1/4 w-96 h-96 bg-green-100 dark:bg-green-900 rounded-full opacity-20 blur-3xl" />
        </div>
      </section>

      {/* India Stats Band */}
      <section
        className="bg-emerald-700 dark:bg-emerald-900 py-12"
        aria-labelledby="stats-heading"
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <h2 id="stats-heading" className="sr-only">
            Key India emission statistics
          </h2>
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-8">
            {INDIA_STATS.map((stat) => (
              <div key={stat.label} className="text-center">
                <div className="text-3xl sm:text-4xl font-extrabold text-white">
                  {stat.value}
                  <span className="text-emerald-300 text-lg font-medium ml-1">
                    {stat.unit}
                  </span>
                </div>
                <div className="mt-1 text-sm font-semibold text-emerald-100">
                  {stat.label}
                </div>
                <div className="mt-0.5 text-xs text-emerald-300">
                  {stat.context}
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Features Grid */}
      <section
        className="py-20 px-4 sm:px-6 lg:px-8"
        aria-labelledby="features-heading"
      >
        <div className="max-w-7xl mx-auto">
          <div className="text-center mb-14">
            <h2
              id="features-heading"
              className="section-heading"
            >
              Built for India. Accurate for you.
            </h2>
            <p className="mt-4 text-gray-600 dark:text-gray-400 max-w-xl mx-auto">
              Unlike global tools, EcoTrace India uses data from CEA, MoEFCC,
              and IPCC AR6 — calibrated for how Indians actually live, travel,
              cook, and eat.
            </p>
          </div>

          <ul className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6" role="list">
            {FEATURES.map((feature) => {
              const Icon = feature.icon;
              return (
                <li
                  key={feature.title}
                  className="eco-card p-6 hover:shadow-md transition-shadow duration-200"
                >
                  <div
                    className={`inline-flex p-3 rounded-xl ${feature.color} mb-4`}
                    aria-hidden="true"
                  >
                    <Icon className="w-6 h-6" />
                  </div>
                  <h3 className="text-lg font-semibold text-gray-900 dark:text-gray-50 mb-2">
                    {feature.title}
                  </h3>
                  <p className="text-gray-600 dark:text-gray-400 text-sm leading-relaxed">
                    {feature.description}
                  </p>
                </li>
              );
            })}
          </ul>
        </div>
      </section>

      {/* CTA Section */}
      <section
        className="py-20 px-4 sm:px-6 lg:px-8 bg-gray-900 dark:bg-gray-950"
        aria-labelledby="cta-heading"
      >
        <div className="max-w-3xl mx-auto text-center">
          <h2
            id="cta-heading"
            className="text-3xl sm:text-4xl font-extrabold text-white"
          >
            Ready to trace your impact?
          </h2>
          <p className="mt-4 text-gray-400 text-lg">
            It takes 5 minutes. Get your personalized carbon profile and the
            steps to reduce it — starting today.
          </p>
          <div className="mt-8 flex flex-col sm:flex-row gap-4 justify-center">
            <Link
              href="/onboarding"
              className="inline-flex items-center justify-center gap-2 px-8 py-4 bg-emerald-500 hover:bg-emerald-400 text-gray-900 font-bold rounded-xl transition-colors text-base focus-visible:ring-2 focus-visible:ring-emerald-400 focus-visible:ring-offset-2 focus-visible:ring-offset-gray-900"
            >
              Start Free Assessment
              <ArrowRight className="w-5 h-5" aria-hidden="true" />
            </Link>
          </div>
          <p className="mt-4 text-sm text-gray-500">
            No account required for calculation. Sign in to save your history.
          </p>
        </div>
      </section>
    </div>
  );
}
