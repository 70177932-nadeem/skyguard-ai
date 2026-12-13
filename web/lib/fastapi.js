// Client helper for calling the SkyGuard FastAPI prediction microservice.
import { z } from "zod";

const FASTAPI_TIMEOUT_MS = 45_000;

// Zod schema that validates the JSON returned by FastAPI POST /predict.
const fastApiResponseSchema = z.object({
  prediction: z.string().min(1, "Prediction label is missing"),
  health_score: z
    .number()
    .int("Health score must be a whole number")
    .min(0, "Health score must be between 0 and 100")
    .max(100, "Health score must be between 0 and 100"),
  risk_level: z.enum(["Low", "Medium", "High"]),
  probabilities: z.record(z.string(), z.number()),
  recommendation: z.string().min(1, "Recommendation is missing"),
});

/**
 * Sends telemetry readings to the FastAPI /predict endpoint with a 45-second timeout
 * and validates the response structure before returning it.
 */
export async function predictTelemetry(readings) {
  const baseUrl = process.env.FASTAPI_URL?.trim().replace(/\/+$/, "");
  if (!baseUrl) {
    throw new Error("FASTAPI_URL environment variable is not configured.");
  }

  // Cancel the request automatically if FastAPI takes longer than 45 seconds.
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), FASTAPI_TIMEOUT_MS);

  let response;
  try {
    response = await fetch(`${baseUrl}/predict`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        vibration: readings.vibration,
        temperature: readings.temperature,
        voltage: readings.voltage,
        current: readings.current,
        rpm: readings.rpm,
      }),
      signal: controller.signal,
    });
  } catch (error) {
    if (error?.name === "AbortError") {
      throw new Error("Prediction service timed out after 45 seconds.");
    }
    throw new Error(`Failed to reach prediction service: ${error.message}`);
  } finally {
    clearTimeout(timeoutId);
  }

  if (!response.ok) {
    throw new Error(
      `Prediction service returned an error (HTTP ${response.status}).`
    );
  }

  // Parse the JSON body safely before running schema checks.
  let data;
  try {
    data = await response.json();
  } catch {
    throw new Error("Prediction service returned invalid JSON.");
  }

  const parsed = fastApiResponseSchema.safeParse(data);
  if (!parsed.success) {
    const firstIssue = parsed.error.issues[0];
    const detail = firstIssue
      ? `${firstIssue.path.join(".") || "response"}: ${firstIssue.message}`
      : "unexpected format";
    throw new Error(`Invalid prediction service response (${detail}).`);
  }

  return parsed.data;
}
