// Manages signed JWT session cookies using jose and Next.js cookies().
import { SignJWT, jwtVerify } from "jose";
import { cookies } from "next/headers";
import { connectDB } from "@/lib/db";
import User from "@/models/User";

const SESSION_COOKIE_NAME = "skyguard_session";
const SESSION_MAX_AGE_SECONDS = 60 * 60 * 24 * 7; // 7 days

// Encodes AUTH_SECRET into bytes required by jose's HS256 signing and verification.
function getSecretKey() {
  const secret = process.env.AUTH_SECRET;
  if (!secret) {
    throw new Error("Missing AUTH_SECRET environment variable.");
  }
  return new TextEncoder().encode(secret);
}

// Shared cookie security settings so create and destroy always match.
function getCookieOptions(maxAge) {
  return {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge,
  };
}

/**
 * Signs a 7-day JWT for the given user ID and stores it in an httpOnly cookie.
 */
export async function createSession(userId) {
  const token = await new SignJWT({ userId: String(userId) })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime("7d")
    .sign(getSecretKey());

  const cookieStore = await cookies();
  cookieStore.set(
    SESSION_COOKIE_NAME,
    token,
    getCookieOptions(SESSION_MAX_AGE_SECONDS)
  );
}

/**
 * Reads and verifies the session cookie, returning the user (without passwordHash)
 * or null if the cookie is missing, invalid, or the user no longer exists.
 */
export async function getCurrentUser() {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE_NAME)?.value;

  if (!token) {
    return null;
  }

  let payload;
  try {
    const verified = await jwtVerify(token, getSecretKey(), {
      algorithms: ["HS256"],
    });
    payload = verified.payload;
  } catch {
    // Return null if the JWT is expired, tampered with, or malformed.
    return null;
  }

  if (!payload?.userId) {
    return null;
  }

  try {
    await connectDB();
    const user = await User.findById(payload.userId)
      .select("-passwordHash")
      .lean();

    if (!user) {
      return null;
    }

    // Return a plain serializable object safe for Client Components and JSON responses.
    return {
      id: user._id.toString(),
      name: user.name,
      email: user.email,
      role: user.role || "user",
      createdAt: user.createdAt,
    };
  } catch (error) {
    console.error("Failed to load current user:", error);
    return null;
  }
}

/**
 * Clears the session cookie to log the current user out.
 */
export async function destroySession() {
  const cookieStore = await cookies();
  cookieStore.set(SESSION_COOKIE_NAME, "", getCookieOptions(0));
}
