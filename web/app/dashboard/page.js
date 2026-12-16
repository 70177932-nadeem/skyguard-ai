// Protected dashboard Server Component that checks the user's session,
// loads their drone count, and redirects unauthenticated visitors to /login.
import { Suspense } from "react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { connectDB } from "@/lib/db";
import { getCurrentUser } from "@/lib/session";
import Drone from "@/models/Drone";
import Navbar from "@/components/Navbar";

// Reads cookies() inside a Suspense boundary as required by Next.js 16 Cache Components.
async function DashboardContent() {
  const user = await getCurrentUser();

  if (!user) {
    redirect("/login");
  }

  // Count only the drones owned by the logged-in user.
  await connectDB();
  const droneCount = await Drone.countDocuments({ userId: user.id });

  return (
    <>
      <Navbar userName={user.name} userRole={user.role} />

      <div className="mx-auto w-full max-w-5xl space-y-6 px-4 py-6 sm:py-10">
        {/* Welcome card */}
        <section className="rounded-2xl border border-slate-800 bg-[#0d1b36] p-6 shadow-2xl sm:p-8">
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-cyan-400">
            SkyGuard AI Dashboard
          </p>
          <h1 className="mt-2 break-words text-2xl font-bold text-white sm:text-3xl">
            Welcome, {user.name}
          </h1>
          <p className="mt-1 truncate text-sm text-slate-400">{user.email}</p>

          <div className="mt-6 flex flex-col gap-4 rounded-xl border border-slate-800 bg-[#071124] p-4 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-sm text-slate-300">
              Your account is signed in and ready for drone flight health monitoring.
            </p>
            <Link
              href="/predict"
              className="inline-flex w-full shrink-0 items-center justify-center rounded-xl bg-cyan-400 px-5 py-3 text-sm font-semibold text-slate-950 transition hover:bg-cyan-300 sm:w-auto"
            >
              New Prediction
            </Link>
          </div>
        </section>

        {/* Drone fleet summary card */}
        <section className="rounded-2xl border border-slate-800 bg-[#0d1b36] p-6 shadow-2xl sm:p-8">
          <div className="flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.2em] text-cyan-400">
                Fleet Overview
              </p>
              <h2 className="mt-1.5 text-lg font-semibold text-white">
                Total Drones
              </h2>
              <p className="mt-2 text-4xl font-bold tracking-tight text-cyan-400">
                {droneCount}
              </p>
              <p className="mt-1 text-sm text-slate-400">
                {droneCount === 1
                  ? "1 drone registered in your fleet"
                  : `${droneCount} drones registered in your fleet`}
              </p>
            </div>

            <Link
              href="/drones"
              className="inline-flex w-full items-center justify-center rounded-xl bg-cyan-400 px-5 py-3 text-sm font-semibold text-slate-950 transition hover:bg-cyan-300 sm:w-auto"
            >
              Manage drones
            </Link>
          </div>
        </section>
      </div>
    </>
  );
}

export default function DashboardPage() {
  return (
    <main className="flex min-h-screen flex-1 flex-col bg-[#071124] text-slate-100 font-sans">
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
