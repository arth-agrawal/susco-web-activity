import Link from "next/link";
import { ArrowRight, Trophy } from "lucide-react";
import { currentAccount } from "@/lib/activity/session";
import { readLeaderboard, readWeek } from "@/lib/activity/store";
import { indiaTime } from "@/lib/activity/model";
import { Leaderboard } from "@/components/activity/leaderboard";

export const metadata = { title: "Weekly leaderboard", robots: { index: false } };

const dateFormat = new Intl.DateTimeFormat("en-IN", { day: "numeric", month: "short", timeZone: indiaTime });

export default async function LeaderboardPage() {
  const account = await currentAccount();
  if (!account) return (
    <section className="activity-hero">
      <Trophy size={30} className="text-[#e7fa95]" />
      <h1 className="activity-heading">Weekly leaderboard</h1>
      <p className="activity-copy max-w-lg text-[#e2e9ce]">See who switched up their routine this week.</p>
      <Link href="/account?next=leaderboard" className="activity-button lime mt-5">Sign in <ArrowRight size={17} /></Link>
    </section>
  );
  const { now, start, stats } = await readWeek(account.id);
  const leaders = await readLeaderboard(now, account.handle);
  const ownRank = leaders.find((leader) => leader.handle === account.handle)?.rank;

  return (
    <div id="weekly-leaderboard" className="scroll-mt-5">
      <section className="activity-hero activity-board-hero">
        <div>
          <p className="activity-period">Week of {dateFormat.format(start)}</p>
          <h1 className="activity-heading">Weekly leaderboard</h1>
          <p className="activity-copy text-[#e2e9ce]">One point for each product group you switch. Resets Monday, India time.</p>
        </div>
        <div className="activity-board-stat">
          <Trophy size={22} />
          <strong>{ownRank ? "#" + ownRank : stats.swaps}</strong>
          <span>{ownRank ? "Your rank" : stats.swaps === 1 ? "Your switch" : "Your switches"}</span>
        </div>
      </section>
      <Leaderboard leaders={leaders} handle={account.handle} participating={Boolean(account.on_leaderboard)} />
    </div>
  );
}
