// Route-level skeleton loading UI for /drones.
import {
  PageSkeletonShell,
  SkeletonBlock,
  SkeletonHeaderCard,
} from "@/components/PageSkeleton";
import { Card } from "@/components/ui";

export default function DronesLoading() {
  return (
    <PageSkeletonShell label="Loading drones">
      <SkeletonHeaderCard />

      <div className="grid gap-6 lg:grid-cols-12 lg:items-start">
        <Card className="space-y-4 p-5 sm:p-6 lg:col-span-5">
          <SkeletonBlock className="h-6 w-28" />
          <SkeletonBlock className="h-10 w-full rounded-xl" />
          <SkeletonBlock className="h-10 w-full rounded-xl" />
          <SkeletonBlock className="h-24 w-full rounded-xl" />
          <SkeletonBlock className="h-10 w-full rounded-full" />
        </Card>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:col-span-7">
          {[1, 2, 3, 4].map((card) => (
            <Card key={card} className="space-y-3 p-5">
              <div className="flex items-center justify-between gap-2">
                <SkeletonBlock className="h-5 w-32" />
                <SkeletonBlock className="h-5 w-16 rounded-full" />
              </div>
              <SkeletonBlock className="h-4 w-40" />
              <SkeletonBlock className="h-12 w-full rounded-lg" />
              <div className="flex gap-2 pt-1">
                <SkeletonBlock className="h-8 w-20 rounded-full" />
                <SkeletonBlock className="h-8 w-20 rounded-full" />
              </div>
            </Card>
          ))}
        </div>
      </div>
    </PageSkeletonShell>
  );
}
