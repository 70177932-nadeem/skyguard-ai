// Handles GET, PUT, and DELETE for a single drone owned by the logged-in user.
import { unstable_rethrow } from "next/navigation";
import { connectDB } from "@/lib/db";
import { isValidObjectId, serializeDrone } from "@/lib/drones";
import { getCurrentUser } from "@/lib/session";
import { droneSchema } from "@/lib/validators";
import Drone from "@/models/Drone";

/**
 * Verifies the user session and checks that the route id is a valid ObjectId.
 * Returns either { user, id } or a ready-to-send Response error.
 */
async function validateDroneAccess(params) {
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
 * Fetches one drone if it exists and belongs to the logged-in user.
 */
export async function GET(request, { params }) {
  try {
    const access = await validateDroneAccess(params);
    if (access.errorResponse) {
      return access.errorResponse;
    }

    await connectDB();

    // Filter by both _id and userId so users cannot read someone else's drone.
    const drone = await Drone.findOne({
      _id: access.id,
      userId: access.user.id,
    }).lean();

    if (!drone) {
      return Response.json({ error: "Not found" }, { status: 404 });
    }

    return Response.json({ drone: serializeDrone(drone) }, { status: 200 });
  } catch (error) {
    unstable_rethrow(error);
    console.error("GET /api/drones/[id] error:", error);
    return Response.json(
      { error: "Unable to load drone right now." },
      { status: 500 }
    );
  }
}

/**
 * Updates one drone if it exists and belongs to the logged-in user.
 */
export async function PUT(request, { params }) {
  try {
    const access = await validateDroneAccess(params);
    if (access.errorResponse) {
      return access.errorResponse;
    }

    let body;
    try {
      body = await request.json();
    } catch {
      return Response.json({ error: "Invalid request body" }, { status: 400 });
    }

    const parsed = droneSchema.safeParse(body);
    if (!parsed.success) {
      const message = parsed.error.issues[0]?.message || "Invalid drone data";
      return Response.json({ error: message }, { status: 400 });
    }

    await connectDB();

    const { name, model, notes } = parsed.data;
    // Filter by both _id and userId so users can only update their own drones.
    const updatedDrone = await Drone.findOneAndUpdate(
      { _id: access.id, userId: access.user.id },
      { name, model, notes },
      { returnDocument: "after", runValidators: true }
    ).lean();

    if (!updatedDrone) {
      return Response.json({ error: "Not found" }, { status: 404 });
    }

    return Response.json(
      { drone: serializeDrone(updatedDrone) },
      { status: 200 }
    );
  } catch (error) {
    unstable_rethrow(error);
    console.error("PUT /api/drones/[id] error:", error);
    return Response.json(
      { error: "Unable to update drone right now." },
      { status: 500 }
    );
  }
}

/**
 * Deletes one drone if it exists and belongs to the logged-in user.
 */
export async function DELETE(request, { params }) {
  try {
    const access = await validateDroneAccess(params);
    if (access.errorResponse) {
      return access.errorResponse;
    }

    await connectDB();

    // Filter by both _id and userId so users can only delete their own drones.
    const deletedDrone = await Drone.findOneAndDelete({
      _id: access.id,
      userId: access.user.id,
    }).lean();

    if (!deletedDrone) {
      return Response.json({ error: "Not found" }, { status: 404 });
    }

    return Response.json({ message: "Drone deleted" }, { status: 200 });
  } catch (error) {
    unstable_rethrow(error);
    console.error("DELETE /api/drones/[id] error:", error);
    return Response.json(
      { error: "Unable to delete drone right now." },
      { status: 500 }
    );
  }
}
