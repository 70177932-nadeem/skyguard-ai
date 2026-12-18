// Route-level skeleton loading UI for /admin.
import {
  PageSkeletonShell,
  SkeletonBlock,
  SkeletonHeaderCard,
} from "@/components/PageSkeleton";
import { Card } from "@/components/ui";

export default function AdminLoading() {
  return (
    <PageSkeletonShell label="Loading admin workspace">
      <SkeletonHeaderCard />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {[1, 2, 3, 4].map((item) => (
          <Card key={item} className="space-y-3 p-5">
            <SkeletonBlock className="h-3 w-24" />
            <SkeletonBlock className="h-8 w-16" />
          </Card>
        ))}
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {[1, 2].map((panel) => (
          <Card key={panel} className="space-y-3 p-5 sm:p-6">
            <SkeletonBlock className="h-3 w-28" />
            <SkeletonBlock className="h-5 w-44" />
            <SkeletonBlock className="h-44 w-full rounded-xl" />
          </Card>
        ))}
      </div>

      <Card className="space-y-3 p-5 sm:p-6">
        <SkeletonBlock className="h-5 w-36" />
        {[1, 2, 3, 4].map((row) => (
          <SkeletonBlock key={row} className="h-12 w-full rounded-xl" />
        ))}
      </Card>
    </PageSkeletonShell>
  );
}
