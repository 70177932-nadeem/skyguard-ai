// Handles GET /api/drones (list user's drones) and POST /api/drones (create a drone).
import { unstable_rethrow } from "next/navigation";
import { connectDB } from "@/lib/db";
import { serializeDrone } from "@/lib/drones";
import { getCurrentUser } from "@/lib/session";
import { droneSchema } from "@/lib/validators";
import Drone from "@/models/Drone";

/**
 * Returns all drones belonging to the logged-in user, newest first.
 */
export async function GET() {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return Response.json({ error: "Unauthorized" }, { status: 401 });
    }

    await connectDB();

    // Filter strictly by userId and sort newest first.
    const drones = await Drone.find({ userId: user.id })
      .sort({ createdAt: -1, _id: -1 })
      .lean();

    return Response.json(
      { drones: drones.map(serializeDrone) },
      { status: 200 }
    );
  } catch (error) {
    unstable_rethrow(error);
    console.error("GET /api/drones error:", error);
    return Response.json(
      { error: "Unable to load drones right now." },
      { status: 500 }
    );
  }
}

/**
 * Validates input with Zod and creates a new drone for the logged-in user.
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

    const parsed = droneSchema.safeParse(body);
    if (!parsed.success) {
      const message = parsed.error.issues[0]?.message || "Invalid drone data";
      return Response.json({ error: message }, { status: 400 });
    }

    await connectDB();

    const { name, model, notes } = parsed.data;
    const drone = await Drone.create({
      userId: user.id,
      name,
      model,
      notes,
    });

    return Response.json(
      { drone: serializeDrone(drone) },
      { status: 201 }
    );
  } catch (error) {
    unstable_rethrow(error);
    console.error("POST /api/drones error:", error);
    return Response.json(
      { error: "Unable to create drone right now." },
      { status: 500 }
    );
  }
}
