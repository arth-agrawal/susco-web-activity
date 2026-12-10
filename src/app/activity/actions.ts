"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { currentAccount } from "@/lib/activity/session";
import { findCatalogItem } from "@/lib/activity/catalog";
import { recordPurchase, undoMostRecent } from "@/lib/activity/store";
import type { FormResult } from "../account/actions";

export async function logPurchase(_state: FormResult, data: FormData): Promise<FormResult> {
  const account = await currentAccount();
  if (!account) redirect("/account");
  const id = data.get("product");
  const nonce = data.get("request");
  const product = typeof id === "string" ? findCatalogItem(id) : null;
  if (!product || typeof nonce !== "string" || !/^[a-f0-9-]{36}$/.test(nonce)) {
    return { error: "Choose the exact product you bought." };
  }
  if (data.get("confirm") !== "on") return { error: "Confirm that you bought this product." };
  await recordPurchase(account.id, product, nonce);
  revalidatePath("/activity");
  revalidatePath("/activity/leaderboard");
  revalidatePath("/u/" + account.handle);
  // Each log lands on its own URL: a redirect back to the exact URL the form is on
  // leaves the form stuck on "Saving…" (seen with Next.js 16.2).
  redirect("/activity?logged=" + nonce + "#activity");
}

export async function removeLatest(data: FormData) {
  const account = await currentAccount();
  if (!account) redirect("/account");
  const id = data.get("activity");
  if (typeof id !== "string") return;
  await undoMostRecent(account.id, id);
  revalidatePath("/activity");
  revalidatePath("/activity/leaderboard");
  revalidatePath("/u/" + account.handle);
}
