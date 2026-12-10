"use client";
import { useState } from "react";
import { Download } from "lucide-react";
import { toggleChoice, removeChoice } from "@/lib/tracker/tracker-store";
import { useProductSummaries } from "@/hooks/use-product-summaries";
import type { ProductSummary } from "@/lib/data/product-summary";
import { EditorialProductCard } from "./product-card";
import { EmptyState } from "./shared";
import { notify, persist, useChoices } from "./state";
import type { UserChoiceAction } from "@/lib/types/tracker";
export function CollectionExperience() {
  const choices = useChoices();
  const [tab, setTab] = useState<UserChoiceAction>("saved");
  const { products: all, error } = useProductSummaries(choices.length > 0);
  const hasChoices = choices.some((choice) => choice.action === tab);
  const products = (all ?? []).filter((p) =>
    choices.some((c) => c.productId === p.id && c.action === tab),
  );
  const bought = choices.filter((c) => c.action === "bought");
  const considered = new Set(choices.map((c) => c.productId)).size;
  function log(product: ProductSummary, action: UserChoiceAction) {
    persist(() => {
      const added = toggleChoice(product.id, action, product.rating);
      if (added)
        removeChoice(product.id, action === "bought" ? "avoided" : "bought");
      notify(
        added
          ? action === "bought"
            ? "Logged as chosen — you can undo this anytime."
            : "Logged as passed on — you can undo this anytime."
          : "Choice removed from your log.",
      );
    });
  }
  function download() {
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="1080" height="1080" viewBox="0 0 1080 1080"><rect width="1080" height="1080" fill="#173f35"/><text x="90" y="145" fill="#dfecab" font-size="56" font-family="sans-serif">susco.</text><text x="90" y="305" fill="#f7f7f0" font-size="63" font-family="Georgia">A little more considered.</text><text x="90" y="455" fill="#dfecab" font-size="110" font-family="Georgia">${considered}</text><text x="90" y="510" fill="#f7f7f0" font-size="30" font-family="sans-serif">products in my story</text><text x="90" y="660" fill="#dfecab" font-size="90" font-family="Georgia">${bought.length}</text><text x="90" y="715" fill="#f7f7f0" font-size="30" font-family="sans-serif">choices I manually logged</text><path d="M90 845h900" stroke="#78917a"/><text x="90" y="920" fill="#f7f7f0" font-size="24" font-family="sans-serif">Personal log · no impact claims</text><text x="90" y="977" fill="#b7c9a6" font-size="22" font-family="sans-serif">${new Date().toLocaleDateString("en-IN")}</text></svg>`;
    const url = URL.createObjectURL(new Blob([svg], { type: "image/svg+xml" }));
    const link = document.createElement("a");
    link.href = url;
    link.download = "my-susco-story.svg";
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    notify("Your personal story card is ready to download.");
  }
  return (
    <section className="activity-card activity-saved">
      <h1>Saved products</h1>
      <p className="activity-copy text-stone-600">Your saved finds and notes stay on this device.</p>
      <div
        className="collection-tabs"
        role="tablist"
        aria-label="Collection views"
      >
        {[
          ["saved", "Saved finds"],
          ["bought", "Chosen notes"],
          ["avoided", "Passed notes"],
        ].map(([value, label]) => (
          <button
            key={value}
            role="tab"
            id={`tab-${value}`}
            aria-controls="collection-products"
            aria-selected={tab === value}
            tabIndex={tab === value ? 0 : -1}
            onKeyDown={(event) => {
              const values: UserChoiceAction[] = ["saved", "bought", "avoided"];
              const index = values.indexOf(tab);
              const next =
                event.key === "ArrowRight"
                  ? (index + 1) % 3
                  : event.key === "ArrowLeft"
                    ? (index + 2) % 3
                    : event.key === "Home"
                      ? 0
                      : event.key === "End"
                        ? 2
                        : -1;
              if (next < 0) return;
              event.preventDefault();
              setTab(values[next]);
              (
                event.currentTarget.parentElement?.querySelectorAll("button")[
                  next
                ] as HTMLButtonElement | undefined
              )?.focus();
            }}
            onClick={() => setTab(value as UserChoiceAction)}
          >
            {label}{" "}
            <span className="small-label">
              {choices.filter((c) => c.action === value).length}
            </span>
          </button>
        ))}
      </div>
      <div
        role="tabpanel"
        id="collection-products"
        aria-labelledby={`tab-${tab}`}
      >
        {hasChoices && !all ? (
          <p className="activity-copy text-stone-600" role="status">
            {error ? "Products couldn’t load. Refresh to try again." : "Loading your products…"}
          </p>
        ) : products.length === 0 ? (
          <EmptyState
            title={
              tab === "saved"
                ? "Your next good find belongs here."
                : tab === "bought"
                  ? "Every considered choice starts somewhere."
                  : "Room for what feels right."
            }
            description={
              tab === "saved"
                ? "Tap the heart on a product to save it. Come back when you’re ready to take a closer look."
                : "Open Device notes on a saved product to record a choice."
            }
          />
        ) : (
          <div className="product-grid">
            {products.map((product) => (
              <div key={product.id}>
                <EditorialProductCard product={product} />
                <details className="activity-options mt-2">
                  <summary>Device notes</summary>
                  <div className="collection-item-actions">
                    <button
                      aria-pressed={choices.some(
                        (c) => c.productId === product.id && c.action === "bought",
                      )}
                      onClick={() => log(product, "bought")}
                    >
                      ✓ Chose it
                    </button>
                    <button
                      aria-pressed={choices.some(
                        (c) => c.productId === product.id && c.action === "avoided",
                      )}
                      onClick={() => log(product, "avoided")}
                    >
                      − Passed on it
                    </button>
                  </div>
                </details>
              </div>
            ))}
          </div>
        )}
      </div>
      {considered > 0 && (
        <details className="activity-options mt-5">
          <summary>Device collection export</summary>
          <button className="activity-button secondary mt-3" onClick={download}>
            <Download size={16} /> Download device story
          </button>
        </details>
      )}
    </section>
  );
}
