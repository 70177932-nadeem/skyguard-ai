// Handles GET and DELETE for a single prediction owned by the logged-in user.
import { unstable_rethrow } from "next/navigation";
import { connectDB } from "@/lib/db";
import { isValidObjectId } from "@/lib/drones";
import { serializePrediction } from "@/lib/predictions";
import { getCurrentUser } from "@/lib/session";
import Drone from "@/models/Drone";
import Prediction from "@/models/Prediction";

/**
 * Verifies the user session and checks that the route id is a valid ObjectId.
 * Returns either { user, id } or a ready-to-send Response error.
 */
async function validatePredictionAccess(params) {
  const user = await getCurrentUser();
  if (!user) {
    return {
      errorResponse: Response.json({ error: "Unauthorized" }, { status: 401 }),
    };
  }

  const { id } = await params;
  if (!isValidObjectId(id)) {
    return {
      errorResponse: Response.json({ error: "Not found" }, { status: 404 }),
    };
  }

  return { user, id };
}

/**
 * Fetches one prediction if it exists and belongs to the logged-in user.
 */
export async function GET(request, { params }) {
  try {
    const access = await validatePredictionAccess(params);
    if (access.errorResponse) {
      return access.errorResponse;
    }

    await connectDB();

    // Filter by both _id and userId so users cannot read someone else's prediction.
    const prediction = await Prediction.findOne({
      _id: access.id,
      userId: access.user.id,
    })
      .populate({ path: "droneId", model: Drone, select: "name" })
      .lean();

    if (!prediction) {
      return Response.json({ error: "Not found" }, { status: 404 });
    }

    return Response.json(serializePrediction(prediction), { status: 200 });
  } catch (error) {
    unstable_rethrow(error);
    console.error("GET /api/predictions/[id] error:", error);
    return Response.json(
      { error: "Unable to load prediction right now." },
      { status: 500 }
    );
  }
}

/**
 * Deletes one prediction if it exists and belongs to the logged-in user.
 */
export async function DELETE(request, { params }) {
  try {
    const access = await validatePredictionAccess(params);
    if (access.errorResponse) {
      return access.errorResponse;
    }

    await connectDB();

    // Filter by both _id and userId so users can only delete their own predictions.
    const deletedPrediction = await Prediction.findOneAndDelete({
      _id: access.id,
      userId: access.user.id,
    }).lean();

    if (!deletedPrediction) {
      return Response.json({ error: "Not found" }, { status: 404 });
    }

    return Response.json({ message: "Prediction deleted" }, { status: 200 });
  } catch (error) {
    unstable_rethrow(error);
    console.error("DELETE /api/predictions/[id] error:", error);
    return Response.json(
      { error: "Unable to delete prediction right now." },
      { status: 500 }
    );
  }
}
