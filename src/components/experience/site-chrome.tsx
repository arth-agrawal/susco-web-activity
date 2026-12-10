"use client";

import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import { Suspense } from "react";
import {
  ArrowRight,
  ArrowUpRight,
  Check,
  Sprout,
  X,
  Grid2X2,
  Droplets,
  Shirt,
  Coffee,
} from "lucide-react";
import { clearCompare, removeFromCompare } from "@/lib/compare/compare-store";
import { pickByIds, useProductSummaries } from "@/hooks/use-product-summaries";
import { Notices, persist, useCompare } from "./state";
import { BrandLogo } from "./brand";
import { SearchBox } from "./shared";

function HeaderSearch() {
  const params = useSearchParams();
  return (
    <SearchBox
      key={`${params.get("q")}-${params.get("category")}`}
      value={params.get("q") || ""}
      category={params.get("category") || ""}
      label="Site search"
    />
  );
}

function CurrentBrowseRail() {
  const params = useSearchParams();
  const path = usePathname();
  const active = path === "/" ? "all" : path === "/search" ? params.get("category") || "all" : "";
  return <BrowseRail active={active} />;
}
function BrowseRail({ active }: { active: string }) {
  return (
    <nav className="browse-rail" aria-label="Browse categories">
      <div className="rail-items">
        <Link
          href="/search"
          className={active === "all" ? "active" : ""}
          aria-current={active === "all" ? "page" : undefined}
        >
          <Grid2X2 size={16} />
          For you
        </Link>
        <Link
          href="/search?category=Beauty"
          className={active === "Beauty" ? "active" : ""}
          aria-current={active === "Beauty" ? "page" : undefined}
        >
          <Droplets size={16} />
          Beauty & care
        </Link>
        <Link
          href="/search?category=Fashion"
          className={active === "Fashion" ? "active" : ""}
          aria-current={active === "Fashion" ? "page" : undefined}
        >
          <Shirt size={16} />
          Fashion
        </Link>
        <Link
          href="/search?category=Food"
          className={active === "Food" ? "active" : ""}
          aria-current={active === "Food" ? "page" : undefined}
        >
          <Coffee size={16} />
          Food & drink
        </Link>
      </div>
      <Link className="rail-approach" href="/about">
        How we rate
        <ArrowUpRight size={15} />
      </Link>
    </nav>
  );
}

export function SiteChrome({
  children,
  snapshotLabel,
}: {
  children: React.ReactNode;
  /** Date of the beauty price snapshot, e.g. "8 Dec 2026". */
  snapshotLabel: string;
}) {
  const path = usePathname();
  const activity = /^\/(?:activity|account|tracker|u|profile)(?:\/|$)/.test(path);
  const ids = useCompare();
  const showTray = !activity && path !== "/compare" && ids.length > 0;
  const { products: summaries } = useProductSummaries(showTray);
  const products = showTray ? pickByIds(summaries, ids) : [];
  return (
    <div className={activity ? "susco-experience susco-experience--activity" : "susco-experience"}>
      <a className="skip-link" href="#main-content">
        Skip to content
      </a>
      <header className={activity ? "site-header site-header--activity" : "site-header"}>
        <Link className="wordmark" href="/" aria-label="SusCo home">
          <BrandLogo />
        </Link>
        {!activity && (
          <div className="header-search">
            <Suspense fallback={<SearchBox label="Site search" />}>
              <HeaderSearch />
            </Suspense>
          </div>
        )}
        <nav className="section-switch" aria-label="Main navigation">
          <Link href="/" aria-current={!activity ? "true" : undefined}>Discover</Link>
          <Link href="/activity" aria-current={activity ? "true" : undefined}>Activity</Link>
        </nav>
      </header>
      {!activity && (
        <Suspense fallback={<BrowseRail active={path === "/" ? "all" : ""} />}>
          <CurrentBrowseRail />
        </Suspense>
      )}
      <main id="main-content">{children}</main>
      <footer className="site-footer">
        <div className="footer-top">
          <div>
            <Link href="/" className="wordmark" aria-label="SusCo home">
              <BrandLogo />
            </Link>
          </div>
          <div>
            <p className="eyebrow">DISCOVER</p>
            <Link href="/search">Browse products</Link>
            <Link href="/categories">Categories</Link>
            <Link href="/compare">Compare</Link>
            <Link href="/about">How we rate</Link>
          </div>
          <div>
            <p className="eyebrow">ACTIVITY</p>
            <Link href="/activity">Overview</Link>
            <Link href="/activity/leaderboard">Leaderboard</Link>
            <Link href="/activity/saved">Saved</Link>
            <Link href="/account">Account</Link>
          </div>
        </div>
        <div className="footer-bottom">
          <span>
            © {new Date().getFullYear()} SusCo. Made for more considered living.
          </span>
          <span>
            <Sprout size={14} /> Evidence over green promises.
          </span>
        </div>
      </footer>
      {!activity && (
        <div className={products.length ? "preview-note with-tray" : "preview-note"}>
          <span className="tiny-dot" /> Beauty: real listings, prices as of{" "}
          {snapshotLabel} · Fashion & food: illustrative previews
        </div>
      )}
      {products.length > 0 && (
        <aside
          className="comparison-tray"
          aria-label="Selected comparison products"
        >
          <div className="tray-label">
            <Check size={17} />
            <strong>{products.length}/4</strong>
            <span> selected</span>
          </div>
          <div className="tray-products">
            {products.map((p) => (
              <button
                key={p.id}
                aria-label={`Remove ${p.canonicalName} from comparison`}
                onClick={() => persist(() => removeFromCompare(p.id))}
              >
                {p.productType}
                <X size={13} />
              </button>
            ))}
          </div>
          <button className="tray-clear" onClick={() => persist(clearCompare)}>
            Clear
          </button>
          <Link href="/compare" className="primary-button">
            Compare
            <ArrowRight size={17} />
          </Link>
        </aside>
      )}
      <Notices />
    </div>
  );
}
