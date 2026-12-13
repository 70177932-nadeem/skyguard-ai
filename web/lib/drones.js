// Shared helpers for formatting drone records and checking MongoDB ObjectIds.
import mongoose from "mongoose";

/**
 * Checks that a route parameter is a valid 24-character MongoDB ObjectId string.
 */
export function isValidObjectId(id) {
  return (
    typeof id === "string" &&
    /^[0-9a-fA-F]{24}$/.test(id) &&
    mongoose.Types.ObjectId.isValid(id)
  );
}

/**
 * Converts a Mongoose drone document into a plain JSON-safe object for API responses.
 */
export function serializeDrone(drone) {
  return {
    id: drone._id.toString(),
    name: drone.name,
    model: drone.model || "",
    notes: drone.notes || "",
    createdAt: drone.createdAt ? new Date(drone.createdAt).toISOString() : null,
  };
}
