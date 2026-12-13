// Connects to MongoDB using Mongoose and caches the connection globally
// so serverless functions and hot reloads reuse the same connection.
import mongoose from "mongoose";

// Store the cached connection and pending promise on the global object.
let cached = globalThis.mongooseCache;

if (!cached) {
  cached = globalThis.mongooseCache = { conn: null, promise: null };
}

/**
 * Returns an active Mongoose connection, reusing a cached one if available.
 */
export async function connectDB() {
  const uri = process.env.MONGODB_URI;
  if (!uri) {
    throw new Error("Missing MONGODB_URI environment variable.");
  }

  // Return the existing connection immediately if already connected.
  if (cached.conn) {
    return cached.conn;
  }

  // Start a new connection attempt if one is not already in progress.
  if (!cached.promise) {
    cached.promise = mongoose
      .connect(uri, {
        bufferCommands: false, // Fail fast instead of queuing commands when disconnected
      })
      .then((mongooseInstance) => mongooseInstance);
  }

  try {
    cached.conn = await cached.promise;
  } catch (error) {
    // Clear the failed promise so future requests can retry connecting.
    cached.promise = null;
    throw error;
  }

  return cached.conn;
}
