import type { Metadata, Viewport } from "next";
import { Inter } from "next/font/google";
import "./globals.css";
import { AuthProvider } from "@/contexts/AuthContext";
import Navigation from "@/components/ui/Navigation";

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  display: "swap",
});

export const metadata: Metadata = {
  title: {
    default: "EcoTrace India — Carbon Footprint Tracker",
    template: "%s | EcoTrace India",
  },
  description:
    "Track, understand, and reduce your carbon footprint with India-specific data on electricity, transport, cooking, and diet. Get your personalized net-zero roadmap.",
  keywords: [
    "carbon footprint",
    "India",
    "climate change",
    "sustainability",
    "emission calculator",
    "net zero",
    "green energy",
    "eco tracker",
  ],
  authors: [{ name: "EcoTrace India" }],
  openGraph: {
    title: "EcoTrace India — Carbon Footprint Tracker",
    description:
      "Personalized carbon tracking and mitigation for Indian lifestyles.",
    type: "website",
    locale: "en_IN",
  },
  robots: {
    index: true,
    follow: true,
  },
  icons: {
    icon: "/favicon.ico",
    apple: "/apple-touch-icon.png",
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 5,
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#10b981" },
    { media: "(prefers-color-scheme: dark)", color: "#047857" },
  ],
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}): React.JSX.Element {
  return (
    <html lang="en" className={inter.variable} suppressHydrationWarning>
      <body className="min-h-screen bg-gray-50 dark:bg-gray-950 text-gray-900 dark:text-gray-50 antialiased">
        <AuthProvider>
          <a
            href="#main-content"
            className="sr-only focus:not-sr-only focus:fixed focus:top-4 focus:left-4 focus:z-50 focus:px-4 focus:py-2 focus:bg-emerald-600 focus:text-white focus:rounded-lg focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500"
          >
            Skip to main content
          </a>
          <Navigation />
          <main id="main-content" tabIndex={-1} className="outline-none">
            {children}
          </main>
          <footer className="border-t border-gray-200 dark:border-gray-800 mt-16 py-8">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
              <div className="flex flex-col sm:flex-row items-center justify-between gap-4">
                <div className="flex items-center gap-2">
                  <span className="text-2xl" aria-hidden="true">🌿</span>
                  <span className="font-semibold text-emerald-700 dark:text-emerald-400">
                    EcoTrace India
                  </span>
                </div>
                <p className="text-sm text-gray-500 dark:text-gray-400 text-center">
                  Emission factors sourced from CEA India, MoEFCC, and IPCC AR6. 
                  Data updated 2024.
                </p>
                <p className="text-sm text-gray-500 dark:text-gray-400">
                  © 2024 EcoTrace India. Committed to a net-zero future.
                </p>
              </div>
            </div>
          </footer>
        </AuthProvider>
      </body>
    </html>
  );
}
