import Link from "next/link";
import { Trophy } from "lucide-react";
import type { Leader } from "@/lib/activity/store";

export function Leaderboard({ leaders, handle, participating }: { leaders: Leader[]; handle: string; participating: boolean }) {
  return (
    <section className="activity-card" aria-labelledby="weekly-leaderboard">
      <div className="flex items-start gap-3">
        <span className="activity-icon"><Trophy size={20} /></span>
        <div><h2 className="activity-title" id="weekly-leaderboard">Weekly leaderboard</h2><p className="text-sm text-stone-600">Resets Monday, India time</p></div>
      </div>
      {leaders.length ? (
        <ol className="mt-5 grid gap-1">
          {leaders.map((leader) => (
            <li key={leader.handle} className={leader.handle === handle ? "activity-leader active" : "activity-leader"}>
              <strong className="text-emerald-900">{leader.rank}</strong>
              <Link href={"/u/" + leader.handle} className="min-w-0">
                <strong className="block truncate">{leader.display_name}</strong><small className="text-stone-600">@{leader.handle}</small>
              </Link>
              <span className="whitespace-nowrap text-sm font-semibold">{leader.swaps} {leader.swaps === 1 ? "switch" : "switches"}</span>
            </li>
          ))}
        </ol>
      ) : <p className="activity-selected mt-5 text-sm">The first eligible switches will appear here.</p>}
      <p className="mt-4 text-sm leading-relaxed text-stone-600">One point per product group you switch in a week. Purchases are self-reported.</p>
      {!participating && <Link className="activity-back mt-4" href="/account">Join from account settings</Link>}
    </section>
  );
}
