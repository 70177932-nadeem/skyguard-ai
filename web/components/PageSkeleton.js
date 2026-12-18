// Shared lightweight skeleton primitives used by route-level loading.js files.
import { Card } from "@/components/ui";

export function SkeletonBlock({ className = "" }) {
  return (
    <div
      aria-hidden="true"
      className={`animate-pulse rounded bg-border motion-reduce:animate-none ${className}`.trim()}
    />
  );
}

export function PageSkeletonShell({ label = "Loading page...", children }) {
  return (
    <main
      aria-busy="true"
      aria-label={label}
      className="flex min-h-screen flex-1 flex-col bg-background font-sans text-text"
    >
      {/* Top navbar skeleton matching Navbar height and container width */}
      <header className="sticky top-0 z-40 w-full border-b border-border bg-surface/95 backdrop-blur-md shadow-[0_6px_24px_rgba(31,26,23,0.06)]">
        <div className="mx-auto flex w-full max-w-5xl items-center justify-between gap-3 px-4 py-3.5">
          <div className="flex items-center gap-2">
            <SkeletonBlock className="h-8 w-8 rounded-full" />
            <SkeletonBlock className="h-5 w-28" />
          </div>
          <div className="hidden items-center gap-2 sm:flex">
            <SkeletonBlock className="h-8 w-24 rounded-full" />
            <SkeletonBlock className="h-8 w-24 rounded-full" />
            <SkeletonBlock className="h-8 w-28 rounded-full" />
            <SkeletonBlock className="h-8 w-20 rounded-full" />
          </div>
          <SkeletonBlock className="h-8 w-20 rounded-full sm:hidden" />
        </div>
      </header>

      <div className="mx-auto w-full max-w-5xl space-y-6 px-4 py-6 sm:py-8">
        {children}
      </div>
    </main>
  );
}

export function SkeletonHeaderCard() {
  return (
    <Card className="p-5 sm:p-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="space-y-2">
          <SkeletonBlock className="h-3 w-24" />
          <SkeletonBlock className="h-7 w-52" />
          <SkeletonBlock className="h-4 w-72 max-w-full" />
        </div>
        <SkeletonBlock className="h-10 w-36 rounded-full" />
      </div>
    </Card>
  );
}
