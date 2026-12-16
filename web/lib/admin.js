// Server-only helpers for checking admin emails and protecting admin routes.
import { getCurrentUser } from "@/lib/session";

/**
 * Checks whether an email address is listed in process.env.ADMIN_EMAILS
 * (comma-separated, compared after trimming and lowercasing).
 */
export function isAdminEmail(email) {
  if (!email || typeof email !== "string") {
    return false;
  }

  const normalizedEmail = email.trim().toLowerCase();
  const rawAdminEmails = process.env.ADMIN_EMAILS || "";

  const adminList = rawAdminEmails
    .split(",")
    .map((entry) => entry.trim().toLowerCase())
    .filter(Boolean);

  return adminList.includes(normalizedEmail);
}

/**
 * Returns the currently signed-in user only if their role is "admin".
 * Returns null if not logged in or if the user is not an admin.
 */
export async function requireAdmin() {
  const user = await getCurrentUser();
  if (!user || user.role !== "admin") {
    return null;
  }

  return user;
}

/**
 * Checks admin access for API Route Handlers.
 * Returns { user } on success, or { errorResponse } with 401/403 JSON on failure.
 */
export async function verifyAdminApiAccess() {
  const user = await getCurrentUser();
  if (!user) {
    return {
      errorResponse: Response.json({ error: "Unauthorized" }, { status: 401 }),
    };
  }

  if (user.role !== "admin") {
    return {
      errorResponse: Response.json({ error: "Admins only" }, { status: 403 }),
    };
  }

  return { user };
}
