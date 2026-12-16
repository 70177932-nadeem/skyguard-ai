// Handles DELETE /api/admin/predictions/[id] so admins can remove a prediction record.
import { unstable_rethrow } from "next/navigation";
import { verifyAdminApiAccess } from "@/lib/admin";
import { connectDB } from "@/lib/db";
import { isValidObjectId } from "@/lib/drones";
import Prediction from "@/models/Prediction";

export async function DELETE(request, { params }) {
  try {
    const access = await verifyAdminApiAccess();
    if (access.errorResponse) {
      return access.errorResponse;
    }

    const { id } = await params;
    if (!isValidObjectId(id)) {
      return Response.json(
        { error: "Invalid prediction ID" },
        { status: 400 }
      );
    }

    await connectDB();

    const deletedPrediction = await Prediction.findByIdAndDelete(id).lean();
    if (!deletedPrediction) {
      return Response.json(
        { error: "Prediction not found" },
        { status: 404 }
      );
    }

    return Response.json({ message: "Prediction deleted" }, { status: 200 });
  } catch (error) {
    unstable_rethrow(error);
    console.error("DELETE /api/admin/predictions/[id] error:", error);
    return Response.json(
      { error: "Unable to delete prediction right now." },
      { status: 500 }
    );
  }
}
