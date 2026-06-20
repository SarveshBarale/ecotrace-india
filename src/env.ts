import { z } from "zod";

const envSchema = z.object({
  // Firebase
  NEXT_PUBLIC_FIREBASE_API_KEY: z
    .string()
    .min(1, "Firebase API key is required"),
  NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN: z
    .string()
    .min(1, "Firebase auth domain is required"),
  NEXT_PUBLIC_FIREBASE_PROJECT_ID: z
    .string()
    .min(1, "Firebase project ID is required"),
  NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET: z
    .string()
    .min(1, "Firebase storage bucket is required"),
  NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID: z
    .string()
    .min(1, "Firebase messaging sender ID is required"),
  NEXT_PUBLIC_FIREBASE_APP_ID: z
    .string()
    .min(1, "Firebase app ID is required"),

  // Google APIs
  NEXT_PUBLIC_GOOGLE_MAPS_API_KEY: z
    .string()
    .min(1, "Google Maps API key is required"),
  GOOGLE_CALENDAR_CLIENT_ID: z
    .string()
    .min(1, "Google Calendar client ID is required"),
  GOOGLE_CALENDAR_CLIENT_SECRET: z
    .string()
    .min(1, "Google Calendar client secret is required"),

  // App
  NEXT_PUBLIC_APP_URL: z.string().url("App URL must be a valid URL"),
  NODE_ENV: z
    .enum(["development", "production", "test"])
    .default("development"),
});

type Env = z.infer<typeof envSchema>;

function validateEnv(): Env {
  const parsed = envSchema.safeParse(process.env);

  if (!parsed.success) {
    const fieldErrors = parsed.error.flatten().fieldErrors;
    const missingVars = Object.entries(fieldErrors)
      .map(([key, errors]) => `  ${key}: ${errors?.join(", ") ?? "unknown error"}`)
      .join("\n");

    throw new Error(
      `❌ Invalid environment variables:\n${missingVars}\n\nPlease check your .env.local file.`
    );
  }

  return parsed.data;
}

// Only validate in non-test environments or when explicitly called
export const env: Env =
  process.env["NODE_ENV"] === "test"
    ? ({
        NEXT_PUBLIC_FIREBASE_API_KEY: "test-key",
        NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN: "test.firebaseapp.com",
        NEXT_PUBLIC_FIREBASE_PROJECT_ID: "test-project",
        NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET: "test.appspot.com",
        NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID: "123456789",
        NEXT_PUBLIC_FIREBASE_APP_ID: "1:123456789:web:abcdef",
        NEXT_PUBLIC_GOOGLE_MAPS_API_KEY: "test-maps-key",
        GOOGLE_CALENDAR_CLIENT_ID: "test-client-id",
        GOOGLE_CALENDAR_CLIENT_SECRET: "test-client-secret",
        NEXT_PUBLIC_APP_URL: "http://localhost:3000",
        NODE_ENV: "test",
      } as Env)
    : validateEnv();
