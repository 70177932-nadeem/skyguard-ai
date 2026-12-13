// Handles POST /api/auth/logout to clear the user's session cookie.
import { destroySession } from "@/lib/session";

export async function POST() {
  try {
    await destroySession();
    return Response.json({ message: "Logged out successfully" }, { status: 200 });
  } catch (error) {
    console.error("Logout route error:", error);
    return Response.json(
      { error: "Unable to log out right now. Please try again." },
      { status: 500 }
    );
  }
}
