// Zod validation schemas for authentication and drone management payloads.
import { z } from "zod";

// Validates sign-up input: name (2-50 chars), valid email, password (8-72 chars).
export const registerSchema = z.object({
  name: z
    .string({ message: "Name is required" })
    .trim()
    .min(2, "Name must be at least 2 characters")
    .max(50, "Name must be at most 50 characters"),
  email: z
    .string({ message: "Email is required" })
    .trim()
    .toLowerCase()
    .email("Please enter a valid email address"),
  password: z
    .string({ message: "Password is required" })
    .min(8, "Password must be at least 8 characters")
    .max(72, "Password must be at most 72 characters"),
});

// Validates login input: email and password.
export const loginSchema = z.object({
  email: z
    .string({ message: "Email is required" })
    .trim()
    .toLowerCase()
    .email("Please enter a valid email address"),
  password: z
    .string({ message: "Password is required" })
    .min(1, "Password is required")
    .max(72, "Password must be at most 72 characters"),
});

// Validates create/update drone input: required name (2-60 chars), optional model and notes.
export const droneSchema = z.object({
  name: z
    .string({ message: "Drone name is required" })
    .trim()
    .min(2, "Drone name must be at least 2 characters")
    .max(60, "Drone name must be at most 60 characters"),
  model: z
    .string({ message: "Model must be text" })
    .trim()
    .max(60, "Model must be at most 60 characters")
    .optional()
    .default(""),
  notes: z
    .string({ message: "Notes must be text" })
    .trim()
    .max(300, "Notes must be at most 300 characters")
    .optional()
    .default(""),
});

// Validates manual telemetry readings and an optional droneId for AI predictions.
export const telemetrySchema = z.object({
  vibration: z
    .number({ message: "Vibration must be a number" })
    .min(0, "Vibration must be between 0 and 20")
    .max(20, "Vibration must be between 0 and 20"),
  temperature: z
    .number({ message: "Temperature must be a number" })
    .min(-20, "Temperature must be between -20 and 150")
    .max(150, "Temperature must be between -20 and 150"),
  voltage: z
    .number({ message: "Voltage must be a number" })
    .min(0, "Voltage must be between 0 and 30")
    .max(30, "Voltage must be between 0 and 30"),
  current: z
    .number({ message: "Current must be a number" })
    .min(0, "Current must be between 0 and 100")
    .max(100, "Current must be between 0 and 100"),
  rpm: z
    .number({ message: "RPM must be a number" })
    .min(0, "RPM must be between 0 and 15000")
    .max(15000, "RPM must be between 0 and 15000"),
  droneId: z
    .string({ message: "Drone ID must be text" })
    .trim()
    .nullish(),
  // Optional submission source; unknown values are ignored and default to "manual".
  source: z.enum(["manual", "beginner"]).catch("manual"),
});
