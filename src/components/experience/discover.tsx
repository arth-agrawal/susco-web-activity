"use client";
import Link from "next/link";
import { useState } from "react";
import { SlidersHorizontal, X } from "lucide-react";
import { useRouter } from "next/navigation";
import type { ProductSummary } from "@/lib/data/product-summary";
import { EditorialProductCard } from "./product-card";
import { EmptyState } from "./shared";

type Props = {
  products: ProductSummary[];
  total: number;
  page: number;
  pages: number;
  params: Record<string, string>;
  groupName?: string;
};
const filterLabels: Record<string, string> = {
  rating: "Rating",
  confidence: "Confidence",
  platform: "Store",
  department: "Department",
};
export function DiscoverExperience({
  products,
  total,
  page,
  pages,
  params,
  groupName,
}: Props) {
  const [filtersOpen, setFiltersOpen] = useState(false);
  const router = useRouter();
  const url = (key: string, value: string) => {
    const p = new URLSearchParams(params);
    if (value) p.set(key, value);
    else p.delete(key);
    if (key !== "page") p.delete("page");
    return `/search?${p}`;
  };
  const showDepartments = !params.category || params.category === "Beauty";
  const filters = [
    ...(showDepartments
      ? [
          [
            "department",
            "Department",
            ["All", "Skincare", "Haircare", "Bath & body", "Makeup"],
          ],
        ]
      : []),
    [
      "rating",
      "Sustainability",
      [
        "All",
        "Excellent",
        "Strong",
        "Moderate",
        "Weak",
        "Insufficient Evidence",
      ],
    ],
    ["confidence", "Evidence confidence", ["All", "High", "Medium", "Low"]],
    [
      "platform",
      "Shop at",
      ["All", "Brand Site", "Tata 1mg", "Amazon", "Myntra", "Nykaa", "Flipkart"],
    ],
  ];
  const active = Object.entries(params).filter(
    ([key, value]) =>
      [
        "rating",
        "confidence",
        "platform",
        "maxPrice",
        "minPrice",
        "department",
        "group",
      ].includes(key) &&
      value &&
      value !== "All",
  );
  return (
    <div className="wrap page-section">
      <div className="discover-top">
        <div>
          <p className="eyebrow">A MORE CONSIDERED EVERYDAY</p>
          <h1>
            {groupName
              ? groupName
              : params.q
                ? "Let’s take a closer look."
                : "Your next good find."}
          </h1>
          <p>
            {groupName
              ? "Every listing in this comparison group, side by side."
              : params.q
                ? `Exploring “${params.q}”`
                : "Explore the things you love. Understand what goes into them."}
          </p>
        </div>
        <p className="discovery-tip">
          The product is only half the story.
          <br />
          <strong>Get to know the other half.</strong>
        </p>
      </div>
      <button
        className="mobile-filter-toggle"
        aria-expanded={filtersOpen}
        aria-controls="discovery-filters"
        onClick={() => setFiltersOpen(!filtersOpen)}
      >
        <span>
          Refine your finds {active.length > 0 ? `(${active.length})` : ""}
        </span>
        <SlidersHorizontal size={16} />
      </button>
      <div className="discovery-layout">
        <aside
          id="discovery-filters"
          className={`filter-panel ${filtersOpen ? "open" : "closed"}`}
        >
          <div className="filter-heading">
            <strong>Refine your finds</strong>
            <Link href="/search">Reset all</Link>
          </div>
          <form action="/search" key={JSON.stringify(params)}>
            {params.q && <input type="hidden" name="q" value={params.q} />}
            {params.group && (
              <input type="hidden" name="group" value={params.group} />
            )}
            <input
              type="hidden"
              name="category"
              value={params.category || ""}
            />
            <input
              type="hidden"
              name="sort"
              value={params.sort || "relevance"}
            />
            {filters.map(([key, label, values]) => (
              <fieldset key={key as string}>
                <legend>{label}</legend>
                {(values as string[]).map((value) => (
                  value === "All" ? (
                    <label key={value}>
                      <input
                        type="radio"
                        name={key as string}
                        value=""
                        defaultChecked={!params[key as string] || params[key as string] === "All"}
                      />
                      Any
                    </label>
                  ) : (
                  <label key={value}>
                    <input
                      type="radio"
                      name={key as string}
                      value={value}
                      defaultChecked={
                        (params[key as string] || "All") === value
                      }
                    />
                    {value === "Insufficient Evidence" ? "Not enough evidence" : value}
                  </label>
                  )
                ))}
              </fieldset>
            ))}
            <fieldset>
              <legend>Budget</legend>
              <label htmlFor="max-price">Up to ₹</label>
              <input
                type="number"
                id="max-price"
                name="maxPrice"
                min="0"
                step="1"
                placeholder="No limit"
                defaultValue={params.maxPrice}
              />
            </fieldset>
            <button className="primary-button" type="submit">
              Apply filters
            </button>
          </form>
        </aside>
        <section aria-label="Product results">
          <div className="results-toolbar">
            <span className="result-count">
              <strong>{total}</strong>{" "}
              {total === 1 ? "discovery" : "discoveries"}
              {pages > 1 && ` · page ${page} of ${pages}`}
            </span>
            <label>
              <span className="sr-only">Sort products</span>
              <select
                value={params.sort || "relevance"}
                onChange={(e) => router.push(url("sort", e.target.value))}
              >
                <option value="relevance">Sort: Best match</option>
                <option value="sustainability">Best evidence first</option>
                <option value="confidence">Evidence confidence</option>
                <option value="price_low">Price: Low to high</option>
                <option value="price_high">Price: High to low</option>
              </select>
            </label>
          </div>
          {active.length > 0 && (
            <div className="filter-tags">
              {active.map(([key, value]) => (
                <Link
                  key={key}
                  aria-label={`Remove ${key} filter`}
                  href={url(key, "")}
                >
                  {key === "maxPrice"
                    ? `Under ₹${value}`
                    : key === "minPrice"
                      ? `From ₹${value}`
                      : key === "group"
                        ? groupName ?? "Comparison group"
                        : `${filterLabels[key] ?? key}: ${value === "Insufficient Evidence" ? "Not enough evidence" : value}`}
                  <X size={11} />
                </Link>
              ))}
            </div>
          )}
          {products.length > 0 ? (
            <div className="product-grid results-grid">
              {products.map((product, i) => (
                <EditorialProductCard
                  key={product.id}
                  product={product}
                  priority={i < 3}
                />
              ))}
            </div>
          ) : (
            <EmptyState
              title="A little too specific?"
              description="Nothing matches yet. Try sunscreen, shampoo or lip, or give your filters a little breathing room."
              action="Explore all products"
            />
          )}
          {pages > 1 && (
            <nav className="results-pagination" aria-label="Result pages">
              <Link
                href={url("page", String(page - 1))}
                aria-disabled={page <= 1}
                tabIndex={page <= 1 ? -1 : undefined}
              >
                Previous
              </Link>
              <span>
                Page {page} of {pages}
              </span>
              <Link
                href={url("page", String(page + 1))}
                aria-disabled={page >= pages}
                tabIndex={page >= pages ? -1 : undefined}
              >
                Next
              </Link>
            </nav>
          )}
          <p className="catalog-note">
            A rating tells one part of the story. Confidence tells you how much
            evidence supports it.{" "}
            <Link href="/about#ratings" style={{ textDecoration: "underline" }}>
              Understand the difference ↗
            </Link>
          </p>
        </section>
      </div>
    </div>
  );
}
