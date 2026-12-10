import type { ReactNode } from "react";
import { ActivityNavigation } from "@/components/activity/activity-navigation";

export default function ActivityLayout({ children }: { children: ReactNode }) {
  return (
    <div className="activity-wrap activity-space">
      <ActivityNavigation />
      {children}
    </div>
  );
}
