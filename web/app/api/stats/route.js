// Handles GET /api/stats to return personal fleet and prediction chart metrics for the logged-in user.
import mongoose from "mongoose";
import { unstable_rethrow } from "next/navigation";
import { connectDB } from "@/lib/db";
import { getCurrentUser } from "@/lib/session";
import Drone from "@/models/Drone";
import Prediction from "@/models/Prediction";

export async function GET() {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return Response.json({ error: "Unauthorized" }, { status: 401 });
    }

    await connectDB();

    // MongoDB aggregate $match does not auto-cast strings, so convert user.id to ObjectId.
    const userObjectId = new mongoose.Types.ObjectId(user.id);

    const [
      totalDrones,
      totalPredictions,
      avgScoreResult,
      classCountsRaw,
      recentDesc,
    ] = await Promise.all([
      Drone.countDocuments({ userId: user.id }),
      Prediction.countDocuments({ userId: user.id }),
      Prediction.aggregate([
        { $match: { userId: userObjectId } },
        {
          $group: {
            _id: null,
            averageHealthScore: { $avg: "$healthScore" },
          },
        },
      ]),
      Prediction.aggregate([
        { $match: { userId: userObjectId } },
        {
          $group: {
            _id: "$prediction",
            count: { $sum: 1 },
          },
        },
        { $sort: { count: -1, _id: 1 } },
      ]),
      Prediction.find({ userId: user.id })
        .sort({ createdAt: -1, _id: -1 })
        .limit(20)
        .select("healthScore createdAt")
        .lean(),
    ]);

    const rawAverage = avgScoreResult[0]?.averageHealthScore;
    const averageHealthScore =
      typeof rawAverage === "number" ? Math.round(rawAverage * 10) / 10 : 0;

    const lastHealthScore =
      recentDesc.length > 0 ? recentDesc[0].healthScore : null;

    const predictionClassCounts = classCountsRaw.map((item) => ({
      label: item._id || "Unknown",
      count: item.count,
    }));

    // Reverse the newest-first slice so the chart plots oldest to newest in time order.
    const recentHealthScores = [...recentDesc].reverse().map((item) => ({
      healthScore: item.healthScore,
      createdAt: item.createdAt ? new Date(item.createdAt).toISOString() : null,
    }));

    return Response.json(
      {
        totalDrones,
        totalPredictions,
        averageHealthScore,
        lastHealthScore,
        predictionClassCounts,
        recentHealthScores,
      },
      { status: 200 }
    );
  } catch (error) {
    unstable_rethrow(error);
    console.error("GET /api/stats error:", error);
    return Response.json(
      { error: "Unable to load statistics right now." },
      { status: 500 }
    );
  }
}
