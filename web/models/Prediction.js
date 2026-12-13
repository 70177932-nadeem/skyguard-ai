// Defines the Mongoose schema and model for AI telemetry predictions in SkyGuard AI.
import mongoose from "mongoose";

const predictionSchema = new mongoose.Schema({
  // Reference to the user who ran this prediction.
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "User",
    required: true,
  },
  // Optional reference to the drone this telemetry belongs to.
  droneId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "Drone",
    required: false,
    default: null,
  },
  // Input telemetry sensor readings.
  vibration: {
    type: Number,
    required: true,
  },
  temperature: {
    type: Number,
    required: true,
  },
  voltage: {
    type: Number,
    required: true,
  },
  current: {
    type: Number,
    required: true,
  },
  rpm: {
    type: Number,
    required: true,
  },
  // Prediction results returned by the FastAPI AI service.
  prediction: {
    type: String,
    required: true,
    trim: true,
  },
  healthScore: {
    type: Number,
    required: true,
  },
  riskLevel: {
    type: String,
    required: true,
    enum: ["Low", "Medium", "High"],
  },
  probabilities: {
    type: mongoose.Schema.Types.Mixed,
    required: true,
  },
  recommendation: {
    type: String,
    required: true,
    trim: true,
  },
  // Records how the prediction was submitted (default is manual form entry).
  source: {
    type: String,
    default: "manual",
    trim: true,
  },
  // Timestamp when the prediction was saved.
  createdAt: {
    type: Date,
    default: Date.now,
  },
});

// Index userId and createdAt for fast user history lookups and daily limit checks.
predictionSchema.index({ userId: 1, createdAt: -1 });

// Reuse the existing model during Next.js hot reloads to avoid OverwriteModelError.
const Prediction =
  mongoose.models.Prediction || mongoose.model("Prediction", predictionSchema);

export default Prediction;
