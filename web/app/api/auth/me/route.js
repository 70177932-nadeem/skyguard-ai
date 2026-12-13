// Handles GET /api/auth/me to return the currently authenticated user or 401.
import { unstable_rethrow } from "next/navigation";
import { getCurrentUser } from "@/lib/session";

export async function GET() {
  try {
    const user = await getCurrentUser();

    if (!user) {
      return Response.json({ error: "Unauthorized" }, { status: 401 });
    }

    return Response.json({ user }, { status: 200 });
  } catch (error) {
    // Allow Next.js internal prerender/request-time control-flow errors to propagate.
    unstable_rethrow(error);
    console.error("Current user route error:", error);
    return Response.json(
      { error: "Unable to verify session right now." },
      { status: 500 }
    );
  }
}
