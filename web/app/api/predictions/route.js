// Handles POST /api/predictions to run AI telemetry analysis and save results.
import { unstable_rethrow } from "next/navigation";
import { connectDB } from "@/lib/db";
import { isValidObjectId } from "@/lib/drones";
import { predictTelemetry } from "@/lib/fastapi";
import { getCurrentUser } from "@/lib/session";
import { telemetrySchema } from "@/lib/validators";
import Drone from "@/models/Drone";
import Prediction from "@/models/Prediction";

const DAILY_PREDICTION_LIMIT = 20;

/**
 * Converts a saved Prediction document into a plain JSON-safe object.
 */
function serializePrediction(doc) {
  return {
    id: doc._id.toString(),
    userId: doc.userId.toString(),
    droneId: doc.droneId ? doc.droneId.toString() : null,
    vibration: doc.vibration,
    temperature: doc.temperature,
    voltage: doc.voltage,
    current: doc.current,
    rpm: doc.rpm,
    prediction: doc.prediction,
    healthScore: doc.healthScore,
    riskLevel: doc.riskLevel,
    probabilities: doc.probabilities,
    recommendation: doc.recommendation,
    source: doc.source,
    createdAt: doc.createdAt ? new Date(doc.createdAt).toISOString() : null,
  };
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

    const { vibration, temperature, voltage, current, rpm } = parsed.data;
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
      source: "manual",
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
