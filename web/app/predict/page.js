// Protected Predict page that verifies the user session on the server
// and renders the shared Navbar and client-side telemetry PredictForm.
import { Suspense } from "react";
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/session";
import Navbar from "@/components/Navbar";
import PredictForm from "@/components/PredictForm";
import Warmup from "@/components/Warmup";
import { Card } from "@/components/ui";

// Reads cookies() inside a Suspense boundary as required by Next.js 16 Cache Components.
async function PredictContent() {
  const user = await getCurrentUser();

  if (!user) {
    redirect("/login");
  }

  return (
    <>
      <Warmup />
      <Navbar userName={user.name} userRole={user.role} />
      <PredictForm />
    </>
  );
}

export default function PredictPage() {
  return (
    <main className="flex min-h-screen flex-1 flex-col bg-background font-sans text-text">
      <Suspense
        fallback={
          <div className="mx-auto w-full max-w-5xl space-y-6 px-4 py-6 sm:py-8">
            <Card className="p-6 text-center text-sm text-muted sm:p-8">
              <div className="mx-auto mb-3 h-3 w-44 animate-pulse rounded bg-border motion-reduce:animate-none" />
              Loading prediction workspace...
            </Card>
          </div>
        }
      >
        <PredictContent />
      </Suspense>
    </main>
  );
}
