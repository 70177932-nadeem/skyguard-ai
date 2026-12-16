// Shared helper for formatting Prediction documents into plain JSON-safe objects.

/**
 * Converts a Mongoose Prediction document into a clean JSON-safe object.
 * Supports both unpopulated droneId (ObjectId) and populated droneId ({ _id, name, model }).
 */
export function serializePrediction(doc) {
  let droneId = null;
  let droneName = null;

  if (doc.droneId && typeof doc.droneId === "object" && doc.droneId._id) {
    droneId = doc.droneId._id.toString();
    droneName = doc.droneId.name || null;
  } else if (doc.droneId) {
    droneId = doc.droneId.toString();
  }

  return {
    id: doc._id.toString(),
    userId: doc.userId.toString(),
    droneId,
    droneName,
    vibration: doc.vibration,
    temperature: doc.temperature,
    voltage: doc.voltage,
    current: doc.current,
    rpm: doc.rpm,
    prediction: doc.prediction,
    healthScore: doc.healthScore,
    riskLevel: doc.riskLevel,
    probabilities: doc.probabilities,
    recommendation: doc.recommendation,
    source: doc.source || "manual",
    createdAt: doc.createdAt ? new Date(doc.createdAt).toISOString() : null,
  };
}
