import { AppLogoLoader } from "@/components/app/app-logo-loader";
import { DashboardSkeleton } from "@/components/console/query-state";

export default function AppLoading() {
  return (
    <div className="space-y-6">
      <AppLogoLoader label="Loading dashboard" className="py-6" />
      <DashboardSkeleton />
    </div>
  );
}
