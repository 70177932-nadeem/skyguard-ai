// Handles GET /api/admin/stats to return platform-wide totals and chart metrics.
import { unstable_rethrow } from "next/navigation";
import { verifyAdminApiAccess } from "@/lib/admin";
import { connectDB } from "@/lib/db";
import Drone from "@/models/Drone";
import Prediction from "@/models/Prediction";
import User from "@/models/User";

const DAY_FORMATTER = new Intl.DateTimeFormat("en-US", {
  month: "short",
  day: "numeric",
  timeZone: "UTC",
});

/**
 * Builds an ordered list of the last 7 UTC calendar days (oldest to newest),
 * filling in 0 for any day that has no predictions.
 */
function buildLastSevenDays(rawCounts) {
  const countByDate = new Map(
    rawCounts.map((entry) => [entry._id, entry.count])
  );

  const todayUtc = new Date();
  todayUtc.setUTCHours(0, 0, 0, 0);

  const days = [];
  for (let offset = 6; offset >= 0; offset -= 1) {
    const dayDate = new Date(todayUtc);
    dayDate.setUTCDate(todayUtc.getUTCDate() - offset);
    const isoDate = dayDate.toISOString().slice(0, 10);

    days.push({
      date: isoDate,
      label: DAY_FORMATTER.format(dayDate),
      count: countByDate.get(isoDate) || 0,
    });
  }

  return days;
}

export async function GET() {
  try {
    const access = await verifyAdminApiAccess();
    if (access.errorResponse) {
      return access.errorResponse;
    }

    await connectDB();

    // Start of the 7-day window (6 days before today at 00:00 UTC).
    const sevenDaysStart = new Date();
    sevenDaysStart.setUTCHours(0, 0, 0, 0);
    sevenDaysStart.setUTCDate(sevenDaysStart.getUTCDate() - 6);

    const [
      totalUsers,
      totalDrones,
      totalPredictions,
      avgScoreResult,
      classCountsRaw,
      dailyCountsRaw,
    ] = await Promise.all([
      User.countDocuments(),
      Drone.countDocuments(),
      Prediction.countDocuments(),
      Prediction.aggregate([
        {
          $group: {
            _id: null,
            averageHealthScore: { $avg: "$healthScore" },
          },
        },
      ]),
      Prediction.aggregate([
        {
          $group: {
            _id: "$prediction",
            count: { $sum: 1 },
          },
        },
        { $sort: { count: -1, _id: 1 } },
      ]),
      Prediction.aggregate([
        {
          $match: {
            createdAt: { $gte: sevenDaysStart },
          },
        },
        {
          $group: {
            _id: {
              $dateToString: { format: "%Y-%m-%d", date: "$createdAt" },
            },
            count: { $sum: 1 },
          },
        },
      ]),
    ]);

    const rawAverage = avgScoreResult[0]?.averageHealthScore;
    const averageHealthScore =
      typeof rawAverage === "number" ? Math.round(rawAverage * 10) / 10 : 0;

    const predictionClassCounts = classCountsRaw.map((item) => ({
      label: item._id || "Unknown",
      count: item.count,
    }));

    const predictionsPerDay = buildLastSevenDays(dailyCountsRaw);

    return Response.json(
      {
        totalUsers,
        totalDrones,
        totalPredictions,
        averageHealthScore,
        predictionClassCounts,
        predictionsPerDay,
      },
      { status: 200 }
    );
  } catch (error) {
    unstable_rethrow(error);
    console.error("GET /api/admin/stats error:", error);
    return Response.json(
      { error: "Unable to load admin statistics right now." },
      { status: 500 }
    );
  }
}
