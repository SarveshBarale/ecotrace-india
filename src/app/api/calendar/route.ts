import { type NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { ecoReminderSchema } from "@/lib/validations/carbonSchema";

// ============================================================
// Request body schema — extends ecoReminderSchema with auth token
// ============================================================

const calendarRequestSchema = z.object({
  reminder: ecoReminderSchema,
  accessToken: z.string().min(1, "Google OAuth access token is required"),
});

// ============================================================
// Recurrence rule builder
// ============================================================

function buildRRule(recurrence: "weekly" | "monthly" | "quarterly"): string {
  switch (recurrence) {
    case "weekly":
      return "RRULE:FREQ=WEEKLY";
    case "monthly":
      return "RRULE:FREQ=MONTHLY";
    case "quarterly":
      return "RRULE:FREQ=MONTHLY;INTERVAL=3";
  }
}

// ============================================================
// Category emoji prefix
// ============================================================

function categoryEmoji(category: "energy" | "transport" | "diet" | "general"): string {
  switch (category) {
    case "energy":
      return "⚡";
    case "transport":
      return "🚲";
    case "diet":
      return "🥗";
    case "general":
      return "🌿";
  }
}

// ============================================================
// POST /api/calendar — Create a Google Calendar event
// ============================================================

export async function POST(request: NextRequest): Promise<NextResponse> {
  // Parse and validate request body
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { error: "Invalid JSON in request body" },
      { status: 400 }
    );
  }

  const parseResult = calendarRequestSchema.safeParse(body);
  if (!parseResult.success) {
    return NextResponse.json(
      {
        error: "Validation failed",
        details: parseResult.error.flatten().fieldErrors,
      },
      { status: 422 }
    );
  }

  const { reminder, accessToken } = parseResult.data;

  // Build Google Calendar event payload
  const startDate = new Date(reminder.startDate);
  if (isNaN(startDate.getTime())) {
    return NextResponse.json(
      { error: "Invalid start date format" },
      { status: 400 }
    );
  }

  const endDate = new Date(startDate);
  endDate.setHours(startDate.getHours() + 1);

  const emoji = categoryEmoji(reminder.category);
  const eventPayload = {
    summary: `${emoji} ${reminder.title}`,
    description: `${reminder.description}\n\n---\nScheduled via EcoTrace India 🌿\nCategory: ${reminder.category}\nHelp India reach net-zero — one action at a time.`,
    start: {
      dateTime: startDate.toISOString(),
      timeZone: "Asia/Kolkata",
    },
    end: {
      dateTime: endDate.toISOString(),
      timeZone: "Asia/Kolkata",
    },
    recurrence: [buildRRule(reminder.recurrence)],
    reminders: {
      useDefault: false,
      overrides: [
        { method: "popup", minutes: 60 },
        { method: "email", minutes: 1440 },
      ],
    },
    colorId: "2", // Sage green in Google Calendar
  };

  // Call Google Calendar API
  try {
    const calendarResponse = await fetch(
      "https://www.googleapis.com/calendar/v3/calendars/primary/events",
      {
        method: "POST",
        headers: {
          Authorization: `Bearer ${accessToken}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify(eventPayload),
      }
    );

    if (!calendarResponse.ok) {
      const errorData = await calendarResponse.json() as { error?: { message?: string } };
      const googleError = errorData?.error?.message ?? "Google Calendar API error";

      if (calendarResponse.status === 401) {
        return NextResponse.json(
          { error: "Google authentication expired. Please sign in again." },
          { status: 401 }
        );
      }

      if (calendarResponse.status === 403) {
        return NextResponse.json(
          { error: "Calendar access denied. Please grant calendar permissions." },
          { status: 403 }
        );
      }

      return NextResponse.json(
        { error: googleError },
        { status: calendarResponse.status }
      );
    }

    const createdEvent = await calendarResponse.json() as { id: string; htmlLink: string };

    return NextResponse.json(
      {
        success: true,
        eventId: createdEvent.id,
        calendarLink: createdEvent.htmlLink,
        message: `Eco reminder "${reminder.title}" added to your Google Calendar.`,
      },
      { status: 201 }
    );
  } catch (networkError) {
    console.error("Calendar API network error:", networkError);
    return NextResponse.json(
      { error: "Failed to connect to Google Calendar. Please try again." },
      { status: 503 }
    );
  }
}

// ============================================================
// GET — Not allowed on this route
// ============================================================

export function GET(): NextResponse {
  return NextResponse.json(
    { error: "Method not allowed. Use POST to create calendar events." },
    { status: 405 }
  );
}
