// Handles POST /api/auth/login to verify user credentials and issue a session cookie.
import bcrypt from "bcryptjs";
import { isAdminEmail } from "@/lib/admin";
import { connectDB } from "@/lib/db";
import { createSession } from "@/lib/session";
import { loginSchema } from "@/lib/validators";
import User from "@/models/User";

const INVALID_CREDENTIALS_MESSAGE = "Invalid email or password";

export async function POST(request) {
  let body;
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "Invalid request body" }, { status: 400 });
  }

  // Always return the same generic 401 message on invalid login credentials.
  const parsed = loginSchema.safeParse(body);
  if (!parsed.success) {
    return Response.json(
      { error: INVALID_CREDENTIALS_MESSAGE },
      { status: 401 }
    );
  }

  const { email, password } = parsed.data;

  try {
    await connectDB();

    const user = await User.findOne({ email });
    if (!user) {
      return Response.json(
        { error: INVALID_CREDENTIALS_MESSAGE },
        { status: 401 }
      );
    }

    const passwordMatches = await bcrypt.compare(password, user.passwordHash);
    if (!passwordMatches) {
      return Response.json(
        { error: INVALID_CREDENTIALS_MESSAGE },
        { status: 401 }
      );
    }

    // Promote the user to admin on login if their email is listed in ADMIN_EMAILS.
    if (isAdminEmail(user.email) && user.role !== "admin") {
      user.role = "admin";
      await user.save();
    }

    // Store a signed 7-day session cookie for the authenticated user.
    await createSession(user._id.toString());

    return Response.json(
      {
        user: {
          id: user._id.toString(),
          name: user.name,
          email: user.email,
          role: user.role || "user",
          createdAt: user.createdAt,
        },
      },
      { status: 200 }
    );
  } catch (error) {
    console.error("Login route error:", error);
    return Response.json(
      { error: "Unable to sign in right now. Please try again." },
      { status: 500 }
    );
  }
}
