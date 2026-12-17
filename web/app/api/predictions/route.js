// Handles GET and POST /api/predictions for the logged-in user's telemetry predictions.
import { unstable_rethrow } from "next/navigation";
import { connectDB } from "@/lib/db";
import { isValidObjectId } from "@/lib/drones";
import { predictTelemetry } from "@/lib/fastapi";
import { serializePrediction } from "@/lib/predictions";
import { getCurrentUser } from "@/lib/session";
import { telemetrySchema } from "@/lib/validators";
import Drone from "@/models/Drone";
import Prediction from "@/models/Prediction";

const DAILY_PREDICTION_LIMIT = 20;
const DEFAULT_PAGE_LIMIT = 10;
const MAX_PAGE_LIMIT = 50;

/**
 * Lists paginated predictions belonging only to the logged-in user, newest first.
 * Supports ?page=1&limit=10 and optional ?droneId=... filtering.
 */
export async function GET(request) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return Response.json({ error: "Unauthorized" }, { status: 401 });
    }

    // Parse pagination query parameters with safe defaults and bounds.
    const searchParams = request.nextUrl.searchParams;
    const parsedPage = Number.parseInt(searchParams.get("page") || "1", 10);
    const page = Number.isFinite(parsedPage) && parsedPage >= 1 ? parsedPage : 1;

    const parsedLimit = Number.parseInt(
      searchParams.get("limit") || String(DEFAULT_PAGE_LIMIT),
      10
    );
    const limit =
      Number.isFinite(parsedLimit) && parsedLimit >= 1
        ? Math.min(parsedLimit, MAX_PAGE_LIMIT)
        : DEFAULT_PAGE_LIMIT;

    const droneId = (searchParams.get("droneId") || "").trim();

    // If a droneId filter is given but is not a valid ObjectId, return an empty page safely.
    if (droneId && !isValidObjectId(droneId)) {
      return Response.json(
        { items: [], total: 0, page, pages: 1 },
        { status: 200 }
      );
    }

    await connectDB();

    // Always filter by userId so users only ever see their own predictions.
    const filter = { userId: user.id };
    if (droneId) {
      filter.droneId = droneId;
    }

    const skip = (page - 1) * limit;

    const [total, rows] = await Promise.all([
      Prediction.countDocuments(filter),
      Prediction.find(filter)
        .sort({ createdAt: -1, _id: -1 })
        .skip(skip)
        .limit(limit)
        .populate({ path: "droneId", model: Drone, select: "name" })
        .lean(),
    ]);

    const pages = Math.max(1, Math.ceil(total / limit));
    const items = rows.map(serializePrediction);

    return Response.json({ items, total, page, pages }, { status: 200 });
  } catch (error) {
    unstable_rethrow(error);
    console.error("GET /api/predictions error:", error);
    return Response.json(
      { error: "Unable to load predictions right now." },
      { status: 500 }
    );
  }
}

/**
 * Authenticates the user, validates telemetry, enforces the 20/day limit,
 * calls FastAPI /predict, and persists the prediction in MongoDB.
 */
export async function POST(request) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return Response.json({ error: "Unauthorized" }, { status: 401 });
    }

    let body;
    try {
      body = await request.json();
    } catch {
      return Response.json({ error: "Invalid request body" }, { status: 400 });
    }

    const parsed = telemetrySchema.safeParse(body);
    if (!parsed.success) {
      const message =
        parsed.error.issues[0]?.message || "Invalid telemetry readings";
      return Response.json({ error: message }, { status: 400 });
    }

    const { vibration, temperature, voltage, current, rpm, source } = parsed.data;
    const rawDroneId = parsed.data.droneId || "";

    await connectDB();

    // If a droneId was provided, verify that it is valid and owned by this user.
    let verifiedDroneId = null;
    if (rawDroneId) {
      if (!isValidObjectId(rawDroneId)) {
        return Response.json({ error: "Drone not found" }, { status: 404 });
      }

      const ownedDrone = await Drone.findOne({
        _id: rawDroneId,
        userId: user.id,
      })
        .select("_id")
        .lean();

      if (!ownedDrone) {
        return Response.json({ error: "Drone not found" }, { status: 404 });
      }

      verifiedDroneId = ownedDrone._id;
    }

    // Enforce a daily cap of 20 predictions per user (UTC day).
    const startOfDay = new Date();
    startOfDay.setUTCHours(0, 0, 0, 0);

    const todayCount = await Prediction.countDocuments({
      userId: user.id,
      createdAt: { $gte: startOfDay },
    });

    if (todayCount >= DAILY_PREDICTION_LIMIT) {
      return Response.json({ error: "Daily limit reached" }, { status: 429 });
    }

    // Call the FastAPI AI model and return a friendly 502 if anything fails.
    let aiResult;
    try {
      aiResult = await predictTelemetry({
        vibration,
        temperature,
        voltage,
        current,
        rpm,
      });
    } catch (error) {
      console.error("FastAPI prediction error:", error);
      return Response.json(
        { error: "The prediction service is busy. Please try again in a moment." },
        { status: 502 }
      );
    }

    // Store the telemetry and AI output in MongoDB using camelCase field names.
    const savedPrediction = await Prediction.create({
      userId: user.id,
      droneId: verifiedDroneId,
      vibration,
      temperature,
      voltage,
      current,
      rpm,
      prediction: aiResult.prediction,
      healthScore: aiResult.health_score,
      riskLevel: aiResult.risk_level,
      probabilities: aiResult.probabilities,
      recommendation: aiResult.recommendation,
      source: source === "beginner" ? "beginner" : "manual",
    });

    return Response.json(serializePrediction(savedPrediction), { status: 201 });
  } catch (error) {
    unstable_rethrow(error);
    console.error("POST /api/predictions error:", error);
    return Response.json(
      { error: "Unable to process prediction right now." },
      { status: 500 }
    );
  }
}
