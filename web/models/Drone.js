// Defines the Mongoose schema and model for drones owned by SkyGuard AI users.
import mongoose from "mongoose";

const droneSchema = new mongoose.Schema({
  // Reference to the user who owns this drone (indexed for fast per-user queries).
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "User",
    required: true,
    index: true,
  },
  // Display name of the drone (required).
  name: {
    type: String,
    required: true,
    trim: true,
  },
  // Optional hardware model name (e.g., "DJI Matrice 350").
  model: {
    type: String,
    trim: true,
    default: "",
  },
  // Optional maintenance or flight notes.
  notes: {
    type: String,
    trim: true,
    default: "",
  },
  // Timestamp when the drone was added.
  createdAt: {
    type: Date,
    default: Date.now,
  },
});

// Reuse the existing model during Next.js hot reloads to avoid OverwriteModelError.
const Drone = mongoose.models.Drone || mongoose.model("Drone", droneSchema);

export default Drone;
