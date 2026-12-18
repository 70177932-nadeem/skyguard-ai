// Protected dashboard Server Component that verifies the user's session
// and renders the shared Navbar and client-side DashboardOverview.
import { Suspense } from "react";
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/session";
import DashboardOverview from "@/components/DashboardOverview";
import Navbar from "@/components/Navbar";
import { Card } from "@/components/ui";

// Reads cookies() inside a Suspense boundary as required by Next.js 16 Cache Components.
async function DashboardContent() {
  const user = await getCurrentUser();

  if (!user) {
    redirect("/login");
  }

  return (
    <>
      <Navbar userName={user.name} userRole={user.role} />
      <DashboardOverview userName={user.name} userEmail={user.email} />
    </>
  );
}

export default function DashboardPage() {
  return (
    <main className="flex min-h-screen flex-1 flex-col bg-background font-sans text-text">
      <Suspense
        fallback={
          <div className="mx-auto w-full max-w-5xl space-y-6 px-4 py-6 sm:py-10">
            <Card className="p-6 text-center text-sm text-muted sm:p-8">
              <div className="mx-auto mb-3 h-3 w-40 animate-pulse rounded bg-border motion-reduce:animate-none" />
              Loading your dashboard...
            </Card>
          </div>
        }
      >
        <DashboardContent />
      </Suspense>
    </main>
  );
}
