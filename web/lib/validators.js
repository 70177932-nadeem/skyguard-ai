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
