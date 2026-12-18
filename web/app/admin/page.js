// Protected Admin page that redirects unauthenticated users to /login,
// blocks non-admin users with an "Admins only" message, and renders AdminDashboard for admins.
import { Suspense } from "react";
import { redirect } from "next/navigation";
import { requireAdmin } from "@/lib/admin";
import { getCurrentUser } from "@/lib/session";
import AdminDashboard from "@/components/AdminDashboard";
import Navbar from "@/components/Navbar";
import { Button, Card } from "@/components/ui";

// Reads cookies() inside a Suspense boundary as required by Next.js 16 Cache Components.
async function AdminContent() {
  const user = await getCurrentUser();

  if (!user) {
    redirect("/login");
  }

  const adminUser = await requireAdmin();

  if (!adminUser) {
    return (
      <>
        <Navbar userName={user.name} userRole={user.role} />
        <div className="mx-auto mt-10 w-full max-w-lg px-4">
          <Card className="border-danger/35 p-6 text-center sm:p-8">
            <p className="text-xs font-bold uppercase tracking-[0.2em] text-[#C42B2B]">
              Access Restricted
            </p>
            <h1 className="mt-2 text-2xl font-extrabold text-text">
              Admins only
            </h1>
            <p className="mt-2 text-sm text-muted">
              Your account does not have administrator permissions to view this
              page.
            </p>
            <Button
              href="/dashboard"
              variant="primary"
              size="md"
              className="mt-6 w-full sm:w-auto"
            >
              Back to Dashboard
            </Button>
          </Card>
        </div>
      </>
    );
  }

  return (
    <>
      <Navbar userName={adminUser.name} userRole={adminUser.role} />
      <AdminDashboard />
    </>
  );
}

export default function AdminPage() {
  return (
    <main className="flex min-h-screen flex-1 flex-col bg-background font-sans text-text">
      <Suspense
        fallback={
          <div className="mx-auto w-full max-w-5xl space-y-6 px-4 py-6 sm:py-8">
            <Card className="p-6 text-center text-sm text-muted sm:p-8">
              <div className="mx-auto mb-3 h-3 w-40 animate-pulse rounded bg-border motion-reduce:animate-none" />
              Loading admin workspace...
            </Card>
          </div>
        }
      >
        <AdminContent />
      </Suspense>
    </main>
  );
}
