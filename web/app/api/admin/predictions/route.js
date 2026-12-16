// Handles GET /api/admin/predictions to list paginated predictions across all users.
import { unstable_rethrow } from "next/navigation";
import { verifyAdminApiAccess } from "@/lib/admin";
import { connectDB } from "@/lib/db";
import Drone from "@/models/Drone";
import Prediction from "@/models/Prediction";
import User from "@/models/User";

const DEFAULT_LIMIT = 10;
const MAX_LIMIT = 50;

export async function GET(request) {
  try {
    const access = await verifyAdminApiAccess();
    if (access.errorResponse) {
      return access.errorResponse;
    }

    const pageParam = request.nextUrl.searchParams.get("page");
    const limitParam = request.nextUrl.searchParams.get("limit");

    const parsedPage = Number.parseInt(pageParam || "1", 10);
    const page = Number.isFinite(parsedPage) && parsedPage >= 1 ? parsedPage : 1;

    const parsedLimit = Number.parseInt(limitParam || String(DEFAULT_LIMIT), 10);
    const limit =
      Number.isFinite(parsedLimit) && parsedLimit >= 1
        ? Math.min(parsedLimit, MAX_LIMIT)
        : DEFAULT_LIMIT;

    const skip = (page - 1) * limit;

    await connectDB();

    // Ensure User and Drone models are registered before calling populate().
    const [totalPredictions, rows] = await Promise.all([
      Prediction.countDocuments(),
      Prediction.find({})
        .sort({ createdAt: -1, _id: -1 })
        .skip(skip)
        .limit(limit)
        .populate({ path: "userId", model: User, select: "email" })
        .populate({ path: "droneId", model: Drone, select: "name" })
        .lean(),
    ]);

    const predictions = rows.map((item) => ({
      id: item._id.toString(),
      userEmail: item.userId?.email || "Unknown user",
      droneName: item.droneId?.name || null,
      prediction: item.prediction,
      healthScore: item.healthScore,
      riskLevel: item.riskLevel,
      source: item.source || "manual",
      createdAt: item.createdAt ? new Date(item.createdAt).toISOString() : null,
    }));

    const totalPages = Math.max(1, Math.ceil(totalPredictions / limit));

    return Response.json(
      {
        predictions,
        pagination: {
          page,
          limit,
          total: totalPredictions,
          totalPages,
        },
      },
      { status: 200 }
    );
  } catch (error) {
    unstable_rethrow(error);
    console.error("GET /api/admin/predictions error:", error);
    return Response.json(
      { error: "Unable to load predictions right now." },
      { status: 500 }
    );
  }
}
