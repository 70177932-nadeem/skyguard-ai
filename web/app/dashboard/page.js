// Protected dashboard Server Component that verifies the user's session
// and renders the shared Navbar and client-side DashboardOverview.
import { Suspense } from "react";
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/session";
import DashboardOverview from "@/components/DashboardOverview";
import Navbar from "@/components/Navbar";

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
    <main className="flex min-h-screen flex-1 flex-col bg-[#071124] font-sans text-slate-100">
      <Suspense
        fallback={
          <div className="mx-auto mt-10 w-full max-w-xl px-4">
            <div className="rounded-2xl border border-slate-800 bg-[#0d1b36] p-6 text-center text-sm text-slate-400 shadow-2xl sm:p-8">
              Loading your dashboard...
            </div>
          </div>
        }
      >
        <DashboardContent />
      </Suspense>
    </main>
  );
}
