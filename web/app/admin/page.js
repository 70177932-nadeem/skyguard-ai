// Protected Admin page that redirects unauthenticated users to /login,
// blocks non-admin users with an "Admins only" message, and renders AdminDashboard for admins.
import { Suspense } from "react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { requireAdmin } from "@/lib/admin";
import { getCurrentUser } from "@/lib/session";
import AdminDashboard from "@/components/AdminDashboard";
import Navbar from "@/components/Navbar";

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
          <section className="rounded-2xl border border-red-500/40 bg-[#0d1b36] p-6 text-center shadow-2xl sm:p-8">
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-red-300">
              Access Restricted
            </p>
            <h1 className="mt-2 text-2xl font-bold text-white">Admins only</h1>
            <p className="mt-2 text-sm text-slate-300">
              Your account does not have administrator permissions to view this
              page.
            </p>
            <Link
              href="/dashboard"
              className="mt-6 inline-flex w-full items-center justify-center rounded-xl bg-cyan-400 px-5 py-3 text-sm font-semibold text-slate-950 transition hover:bg-cyan-300 sm:w-auto"
            >
              Back to Dashboard
            </Link>
          </section>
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
    <main className="flex min-h-screen flex-1 flex-col bg-[#071124] text-slate-100 font-sans">
      <Suspense
        fallback={
          <div className="mx-auto mt-10 w-full max-w-xl px-4">
            <div className="rounded-2xl border border-slate-800 bg-[#0d1b36] p-6 text-center text-sm text-slate-400 shadow-2xl">
              Loading admin workspace...
            </div>
          </div>
        }
      >
        <AdminContent />
      </Suspense>
    </main>
  );
}
