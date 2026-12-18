// Public GET /api/warmup route that wakes the FastAPI AI service before predictions.
import { unstable_rethrow } from "next/navigation";
import { connection } from "next/server";

const WARMUP_TIMEOUT_MS = 8_000;

export async function GET() {
  try {
    await connection();

    const baseUrl = (process.env.FASTAPI_URL || "").trim().replace(/\/+$/, "");
    if (!baseUrl) {
      return Response.json({ ok: false }, { status: 200 });
    }

    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), WARMUP_TIMEOUT_MS);

    try {
      const response = await fetch(`${baseUrl}/health`, {
        method: "GET",
        cache: "no-store",
        signal: controller.signal,
      });

      return Response.json({ ok: response.ok }, { status: 200 });
    } finally {
      clearTimeout(timeoutId);
    }
  } catch (error) {
    unstable_rethrow(error);
    return Response.json({ ok: false }, { status: 200 });
  }
}
