import type { ReactNode } from "react";

import { SiteChrome } from "@/components/experience/site-chrome";
import { catalogueSnapshotDate } from "@/lib/data/catalogue";
import { formatIsoDate } from "@/lib/utils/date";

export function AppShell({ children }: { children: ReactNode }) {
  return (
    <SiteChrome snapshotLabel={formatIsoDate(catalogueSnapshotDate)}>
      {children}
    </SiteChrome>
  );
}
