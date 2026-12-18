// Route-level skeleton loading UI for /history.
import {
  PageSkeletonShell,
  SkeletonBlock,
  SkeletonHeaderCard,
} from "@/components/PageSkeleton";
import { Card } from "@/components/ui";

export default function HistoryLoading() {
  return (
    <PageSkeletonShell label="Loading prediction history">
      <SkeletonHeaderCard />

      <Card className="space-y-4 p-5 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <SkeletonBlock className="h-10 w-56 rounded-xl" />
          <SkeletonBlock className="h-4 w-32" />
        </div>

        <div className="space-y-3">
          {[1, 2, 3, 4, 5].map((row) => (
            <div
              key={row}
              className="flex items-center justify-between gap-3 rounded-xl border border-border bg-background/60 px-4 py-3.5"
            >
              <div className="space-y-2">
                <SkeletonBlock className="h-4 w-36" />
                <SkeletonBlock className="h-3 w-24" />
              </div>
              <div className="flex items-center gap-3">
                <SkeletonBlock className="h-6 w-16 rounded-full" />
                <SkeletonBlock className="h-6 w-12" />
              </div>
            </div>
          ))}
        </div>
      </Card>
    </PageSkeletonShell>
  );
}
