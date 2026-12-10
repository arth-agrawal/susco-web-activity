import Link from "next/link";
import { notFound } from "next/navigation";
import { Activity, Camera } from "lucide-react";
import { activityEnabled } from "@/lib/activity/database";
import { findPublicAccount, readWeek } from "@/lib/activity/store";

export const dynamic = "force-dynamic";
export const metadata = { title: "Public activity", robots: { index: false } };

export default async function MemberPage({ params }: { params: Promise<{ handle: string }> }) {
  const { handle } = await params;
  if (!activityEnabled || !/^[a-z0-9_]{3,24}$/.test(handle)) notFound();
  const account = await findPublicAccount(handle);
  if (!account) notFound();
  const { stats } = await readWeek(account.id);
  return (
    <div className="activity-wrap activity-narrow">
      <section className="activity-hero">
        <Activity className="text-[#c5ffbc]" size={36} />
        <h1 className="activity-heading break-words">{account.display_name}</h1>
        <p className="activity-copy text-[#c5ffbc]">@{account.handle}</p>
        <div className="activity-metrics mt-8">
          <div><small>This week</small><strong>{stats.swaps}</strong><p>Product groups switched</p></div>
        </div>
        {account.instagram && <a href={"https://www.instagram.com/" + account.instagram + "/"} target="_blank" rel="noreferrer" className="activity-button hero-outline mt-5">
          <Camera size={17} /> @{account.instagram}
        </a>}
      </section>
      <p className="activity-copy text-sm text-stone-600">Switches are self-reported. The week resets each Monday in India.</p>
      <Link href="/activity" className="activity-back mt-4">My SusCo activity</Link>
    </div>
  );
}
