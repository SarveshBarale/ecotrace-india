import type { Metadata } from "next";
import OnboardingWizard from "@/components/onboarding/OnboardingWizard";

export const metadata: Metadata = {
  title: "Carbon Footprint Assessment — Onboarding",
  description:
    "Complete your personalized carbon footprint assessment. Answer questions about your location, transport, cooking, and diet to get an India-specific carbon baseline.",
};

export default function OnboardingPage(): React.JSX.Element {
  return (
    <div className="min-h-screen bg-gradient-eco py-12 px-4 sm:px-6 lg:px-8">
      <div className="max-w-2xl mx-auto">
        {/* Header */}
        <div className="text-center mb-10">
          <div
            className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-emerald-100 dark:bg-emerald-900 text-emerald-800 dark:text-emerald-200 text-sm font-medium mb-4"
            role="note"
          >
            🌿 Personal Carbon Assessment
          </div>
          <h1 className="text-3xl sm:text-4xl font-extrabold text-gray-900 dark:text-gray-50">
            Build your carbon baseline
          </h1>
          <p className="mt-3 text-gray-600 dark:text-gray-400 max-w-md mx-auto">
            Answer a few questions about your lifestyle. We&apos;ll use
            India-specific data to calculate your personal carbon footprint.
          </p>
          <p className="mt-2 text-sm text-gray-500 dark:text-gray-500">
            Takes about 5 minutes · No account required
          </p>
        </div>

        <OnboardingWizard />
      </div>
    </div>
  );
}
