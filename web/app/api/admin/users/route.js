// Handles GET /api/admin/users to list paginated users and their prediction counts.
import { unstable_rethrow } from "next/navigation";
import { verifyAdminApiAccess } from "@/lib/admin";
import { connectDB } from "@/lib/db";
import Prediction from "@/models/Prediction";
import User from "@/models/User";

const USERS_PER_PAGE = 10;

export async function GET(request) {
  try {
    const access = await verifyAdminApiAccess();
    if (access.errorResponse) {
      return access.errorResponse;
    }

    const pageParam = request.nextUrl.searchParams.get("page");
    const parsedPage = Number.parseInt(pageParam || "1", 10);
    const page = Number.isFinite(parsedPage) && parsedPage >= 1 ? parsedPage : 1;
    const skip = (page - 1) * USERS_PER_PAGE;

    await connectDB();

    const [totalUsers, usersAgg] = await Promise.all([
      User.countDocuments(),
      // Aggregate users with their prediction counts while never projecting passwordHash.
      User.aggregate([
        { $sort: { createdAt: -1, _id: -1 } },
        { $skip: skip },
        { $limit: USERS_PER_PAGE },
        {
          $lookup: {
            from: Prediction.collection.name,
            let: { userId: "$_id" },
            pipeline: [
              { $match: { $expr: { $eq: ["$userId", "$$userId"] } } },
              { $count: "count" },
            ],
            as: "predictionStats",
          },
        },
        {
          $project: {
            _id: 1,
            name: 1,
            email: 1,
            role: { $ifNull: ["$role", "user"] },
            createdAt: 1,
            predictionCount: {
              $ifNull: [{ $arrayElemAt: ["$predictionStats.count", 0] }, 0],
            },
          },
        },
      ]),
    ]);

    const users = usersAgg.map((user) => ({
      id: user._id.toString(),
      name: user.name,
      email: user.email,
      role: user.role || "user",
      createdAt: user.createdAt ? new Date(user.createdAt).toISOString() : null,
      predictionCount: user.predictionCount || 0,
    }));

    const totalPages = Math.max(1, Math.ceil(totalUsers / USERS_PER_PAGE));

    return Response.json(
      {
        users,
        pagination: {
          page,
          limit: USERS_PER_PAGE,
          total: totalUsers,
          totalPages,
        },
      },
      { status: 200 }
    );
  } catch (error) {
    unstable_rethrow(error);
    console.error("GET /api/admin/users error:", error);
    return Response.json(
      { error: "Unable to load users right now." },
      { status: 500 }
    );
  }
}
