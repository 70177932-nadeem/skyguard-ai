// Handles POST /api/auth/register to validate input, create a new user, and start a session.
import bcrypt from "bcryptjs";
import { isAdminEmail } from "@/lib/admin";
import { connectDB } from "@/lib/db";
import { createSession } from "@/lib/session";
import { registerSchema } from "@/lib/validators";
import User from "@/models/User";

export async function POST(request) {
  let body;
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "Invalid request body" }, { status: 400 });
  }

  // Validate registration fields with Zod before touching the database.
  const parsed = registerSchema.safeParse(body);
  if (!parsed.success) {
    const message = parsed.error.issues[0]?.message || "Invalid input";
    return Response.json({ error: message }, { status: 400 });
  }

  const { name, email, password } = parsed.data;

  try {
    await connectDB();

    // Reject duplicate email registrations with a clear message.
    const existingUser = await User.findOne({ email }).select("_id").lean();
    if (existingUser) {
      return Response.json(
        { error: "An account with this email already exists" },
        { status: 409 }
      );
    }

    // Hash the password using bcryptjs with a cost factor of 10.
    const passwordHash = await bcrypt.hash(password, 10);

    const user = await User.create({
      name,
      email,
      passwordHash,
    });

    // Assign the admin role on the server only if the email matches ADMIN_EMAILS.
    if (isAdminEmail(user.email)) {
      user.role = "admin";
      await user.save();
    }

    // Issue the signed session cookie for the newly created user.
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
      { status: 201 }
    );
  } catch (error) {
    // Handle concurrent duplicate-key race conditions cleanly.
    if (error?.code === 11000) {
      return Response.json(
        { error: "An account with this email already exists" },
        { status: 409 }
      );
    }

    console.error("Register route error:", error);
    return Response.json(
      { error: "Unable to create account right now. Please try again." },
      { status: 500 }
    );
  }
}
