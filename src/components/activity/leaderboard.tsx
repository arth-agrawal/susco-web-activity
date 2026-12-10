import Link from "next/link";
import type { Leader } from "@/lib/activity/store";

export function Leaderboard({ leaders, handle, participating }: { leaders: Leader[]; handle: string; participating: boolean }) {
  return (
    <section className="activity-card activity-board" aria-label="Rankings">
      {leaders.length ? (
        <ol className="grid gap-1">
          {leaders.map((leader) => (
            <li key={leader.handle} className={leader.handle === handle ? "activity-leader active" : "activity-leader"}>
              <strong className="activity-rank">{leader.rank}</strong>
              <Link href={"/u/" + leader.handle} className="min-w-0">
                <strong className="block truncate">{leader.display_name}</strong><small className="text-stone-600">@{leader.handle}</small>
              </Link>
              <span className="whitespace-nowrap text-sm font-semibold">{leader.swaps} {leader.swaps === 1 ? "switch" : "switches"}</span>
            </li>
          ))}
        </ol>
      ) : <p className="activity-selected text-sm">The first eligible switches will appear here.</p>}
      <p className="activity-copy text-sm text-stone-600">Switches are based on purchases people log themselves.</p>
      {!participating && <Link className="activity-back mt-4" href="/account">Join in account settings</Link>}
    </section>
  );
}
