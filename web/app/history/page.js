// Protected History page that verifies the user session on the server
// and renders the shared Navbar and client-side HistoryManager.
import { Suspense } from "react";
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/session";
import HistoryManager from "@/components/HistoryManager";
import Navbar from "@/components/Navbar";

// Reads cookies() inside a Suspense boundary as required by Next.js 16 Cache Components.
async function HistoryContent() {
  const user = await getCurrentUser();

  if (!user) {
    redirect("/login");
  }

  return (
    <>
      <Navbar userName={user.name} userRole={user.role} />
      <HistoryManager />
    </>
  );
}

export default function HistoryPage() {
  return (
    <main className="flex min-h-screen flex-1 flex-col bg-[#071124] font-sans text-slate-100">
      <Suspense
        fallback={
          <div className="mx-auto mt-10 w-full max-w-xl px-4">
            <div className="rounded-2xl border border-slate-800 bg-[#0d1b36] p-6 text-center text-sm text-slate-400 shadow-2xl">
              Loading prediction history...
            </div>
          </div>
        }
      >
        <HistoryContent />
      </Suspense>
    </main>
  );
}
