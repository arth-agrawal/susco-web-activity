"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { UserRound } from "lucide-react";

const views = [
  { href: "/activity", title: "Overview" },
  { href: "/activity/leaderboard", title: "Leaderboard" },
  { href: "/activity/saved", title: "Saved" },
];

export function ActivityNavigation() {
  const pathname = usePathname();
  return (
    <nav className="activity-navigation" aria-label="Activity views">
      <div>
        {views.map(({ href, title }) => (
          <Link key={href} href={href}
            id={pathname === "/activity" && href === "/activity/leaderboard" ? "weekly-leaderboard" : undefined}
            aria-current={pathname === href ? "page" : undefined}>
            {title}
          </Link>
        ))}
      </div>
      <Link href="/account" className="activity-settings">
        <UserRound size={16} aria-hidden="true" /> Account
      </Link>
    </nav>
  );
}
