// Route-level skeleton loading UI for /predict.
import {
  PageSkeletonShell,
  SkeletonBlock,
  SkeletonHeaderCard,
} from "@/components/PageSkeleton";
import { Card } from "@/components/ui";

export default function PredictLoading() {
  return (
    <PageSkeletonShell label="Loading prediction workspace">
      <SkeletonHeaderCard />

      <div className="grid gap-6 lg:grid-cols-12 lg:items-start">
        <Card className="space-y-4 p-5 sm:p-6 lg:col-span-7">
          <SkeletonBlock className="h-10 w-full rounded-xl" />
          {[1, 2, 3, 4].map((item) => (
            <div
              key={item}
              className="space-y-2.5 rounded-xl border border-border bg-background/60 p-4"
            >
              <SkeletonBlock className="h-4 w-32" />
              <SkeletonBlock className="h-3.5 w-full rounded-full" />
              <SkeletonBlock className="h-3 w-3/4" />
            </div>
          ))}
          <SkeletonBlock className="h-11 w-full rounded-full" />
        </Card>

        <Card className="space-y-4 p-5 sm:p-6 lg:col-span-5">
          <SkeletonBlock className="h-3 w-28" />
          <SkeletonBlock className="h-7 w-40" />
          <SkeletonBlock className="mx-auto h-36 w-36 rounded-full" />
          <SkeletonBlock className="h-20 w-full rounded-xl" />
        </Card>
      </div>
    </PageSkeletonShell>
  );
}
