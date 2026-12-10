import Link from "next/link";
import { Activity, ArrowLeft, ArrowRight, LockKeyhole, Sparkles } from "lucide-react";
import { AccountForm, ProfileForm } from "@/components/activity/account-forms";
import { currentAccount } from "@/lib/activity/session";
import { findCatalogItem } from "@/lib/activity/catalog";
import { activityEnabled } from "@/lib/activity/database";

export const metadata = { title: "Your account", robots: { index: false } };
export const dynamic = "force-dynamic";

export default async function AccountPage({ searchParams }: { searchParams: Promise<{ product?: string; next?: string }> }) {
  if (!activityEnabled) return (
    <div className="activity-wrap activity-narrow">
      <section className="activity-card">
        <h1>Accounts are getting ready.</h1>
        <p className="activity-copy">You can still save products and keep a collection on this device.</p>
        <Link href="/activity/saved" className="activity-button mt-5">Open saved products <ArrowRight size={17} /></Link>
      </section>
    </div>
  );
  const account = await currentAccount();
  const { product, next } = await searchParams;
  if (account) return (
    <div className="activity-wrap activity-narrow">
      <Link href="/activity" className="activity-back"><ArrowLeft size={16} /> My activity</Link>
      <h1 className="activity-heading">Account settings</h1>
      <p className="activity-account-handle">@{account.handle}</p>
      <ProfileForm account={{
        display_name: account.display_name,
        instagram: account.instagram,
        is_public: account.is_public,
        on_leaderboard: account.on_leaderboard,
      }} />
    </div>
  );
  return (
    <div className="activity-wrap">
      <div className="grid items-stretch gap-5 md:grid-cols-[1.15fr_1fr]">
        <div className="activity-hero flex flex-col justify-center">
          <Activity className="text-[#e7fa95]" size={37} />
          <h2 className="activity-heading max-w-md">See how your routine changes.</h2>
          <p className="activity-copy max-w-sm text-lg text-[#e2e9ce]">Log the products you buy. Every switch comes with its own before and after.</p>
          <div className="mt-9 flex flex-wrap gap-x-6 gap-y-3 text-sm font-medium text-[#e7fa95]">
            <span className="flex items-center gap-2"><LockKeyhole size={17} /> Private by default</span>
            <span className="flex items-center gap-2"><Sparkles size={17} /> Share when you choose</span>
          </div>
        </div>
        <AccountForm product={typeof product === "string" && findCatalogItem(product) ? product : ""} leaderboard={next === "leaderboard"} />
      </div>
    </div>
  );
}
