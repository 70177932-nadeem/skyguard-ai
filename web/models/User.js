// Defines the Mongoose schema and model for SkyGuard AI user accounts.
import mongoose from "mongoose";

const userSchema = new mongoose.Schema({
  name: {
    type: String,
    required: true,
    trim: true,
  },
  email: {
    type: String,
    required: true,
    unique: true,
    lowercase: true,
    trim: true,
  },
  passwordHash: {
    type: String,
    required: true,
  },
  // Role is assigned on the server only ("user" or "admin").
  role: {
    type: String,
    enum: ["user", "admin"],
    default: "user",
  },
  createdAt: {
    type: Date,
    default: Date.now,
  },
});

// Reuse the existing model during Next.js hot reloads to avoid OverwriteModelError.
const User = mongoose.models.User || mongoose.model("User", userSchema);

export default User;
