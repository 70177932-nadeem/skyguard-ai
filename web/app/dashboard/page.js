// Protected dashboard Server Component that checks the user's session
// and redirects unauthenticated visitors to /login.
import { Suspense } from "react";
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/session";
import LogoutButton from "@/components/LogoutButton";

// Reads cookies() inside a Suspense boundary as required by Next.js 16 Cache Components.
async function DashboardContent() {
  const user = await getCurrentUser();

  if (!user) {
    redirect("/login");
  }

  return (
    <div className="w-full max-w-xl rounded-2xl border border-slate-800 bg-[#0d1b36] p-6 shadow-2xl sm:p-8">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="min-w-0">
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-cyan-400">
            SkyGuard AI Dashboard
          </p>
          <h1 className="mt-2 break-words text-2xl font-bold text-white sm:text-3xl">
            Welcome, {user.name}
          </h1>
          <p className="mt-1 truncate text-sm text-slate-400">{user.email}</p>
        </div>
        <LogoutButton />
      </div>

      <div className="mt-6 rounded-xl border border-slate-800 bg-[#071124] p-4">
        <p className="text-sm text-slate-300">
          Your account is signed in and ready for drone flight health monitoring.
        </p>
      </div>
    </div>
  );
}

export default function DashboardPage() {
  return (
    <main className="flex min-h-screen flex-1 flex-col items-center justify-center bg-[#071124] px-4 py-8 text-slate-100 font-sans">
      <Suspense
        fallback={
          <div className="w-full max-w-xl rounded-2xl border border-slate-800 bg-[#0d1b36] p-6 text-center text-sm text-slate-400 shadow-2xl sm:p-8">
            Loading your dashboard...
          </div>
        }
      >
        <DashboardContent />
      </Suspense>
    </main>
  );
}
