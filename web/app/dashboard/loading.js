// Route-level skeleton loading UI for /dashboard.
import {
  PageSkeletonShell,
  SkeletonBlock,
  SkeletonHeaderCard,
} from "@/components/PageSkeleton";
import { Card } from "@/components/ui";

export default function DashboardLoading() {
  return (
    <PageSkeletonShell label="Loading dashboard">
      <SkeletonHeaderCard />

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        <SkeletonBlock className="h-[200px] rounded-2xl lg:col-span-5" />
        <Card className="space-y-4 p-5 sm:p-6 lg:col-span-7">
          <div className="flex items-start justify-between gap-3">
            <div className="space-y-2">
              <SkeletonBlock className="h-3 w-24" />
              <SkeletonBlock className="h-7 w-40" />
            </div>
            <SkeletonBlock className="h-6 w-20 rounded-full" />
          </div>
          <SkeletonBlock className="h-16 w-full rounded-xl" />
        </Card>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {[1, 2, 3, 4].map((item) => (
          <Card key={item} className="space-y-3 p-5">
            <SkeletonBlock className="h-3 w-24" />
            <SkeletonBlock className="h-8 w-16" />
          </Card>
        ))}
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {[1, 2].map((chart) => (
          <Card key={chart} className="space-y-3 p-5 sm:p-6">
            <SkeletonBlock className="h-3 w-24" />
            <SkeletonBlock className="h-5 w-44" />
            <SkeletonBlock className="h-44 w-full rounded-xl" />
          </Card>
        ))}
      </div>
    </PageSkeletonShell>
  );
}
