"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { closeSession, currentAccount, digest, hashPassword, openSession, verifyPassword } from "@/lib/activity/session";
import { allowAuthAttempt, createAccount, findCredentials, savePreferences } from "@/lib/activity/store";
import { findCatalogItem } from "@/lib/activity/catalog";
import { activityEnabled } from "@/lib/activity/database";

function field(data: FormData, name: string) {
  const value = data.get(name);
  return typeof value === "string" ? value : "";
}

export type FormResult = { error?: string; success?: string };

export async function authenticate(_state: FormResult, data: FormData): Promise<FormResult> {
  if (!activityEnabled) return { error: "Accounts are unavailable on this deployment." };
  const email = field(data, "email").trim().toLowerCase();
  const password = field(data, "password");
  const signup = field(data, "mode") === "signup";
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 254 || password.length > 128 || !password) {
    return { error: "Enter a valid email and password." };
  }
  const handle = field(data, "handle").trim().toLowerCase();
  const name = field(data, "name").trim();
  if (signup && (password.length < 12 || !/^[a-z0-9_]{3,24}$/.test(handle) || handle === "aanya" || !name || name.length > 50)) {
    return { error: "Use a name, an available handle (3–24 letters, numbers or underscores), and a password of at least 12 characters." };
  }
  if (!await allowAuthAttempt(digest(email))) {
    return { error: "Too many attempts. Try again in a few minutes." };
  }
  let accountId: string;
  if (signup) {
    const id = await createAccount(email, handle, name, await hashPassword(password));
    if (!id) return { error: "That email or handle is already in use. Try signing in or choose a different handle." };
    accountId = id;
  } else {
    const account = await findCredentials(email);
    if (!await verifyPassword(password, account?.password_hash) || !account) {
      return { error: "The email or password does not match." };
    }
    accountId = account.id;
  }
  await openSession(accountId);
  const item = field(data, "product");
  if (findCatalogItem(item)) redirect("/activity?product=" + encodeURIComponent(item) + "#log");
  redirect(field(data, "next") === "leaderboard" ? "/activity/leaderboard" : "/activity");
}

export async function saveProfile(_state: FormResult, data: FormData): Promise<FormResult> {
  const account = await currentAccount();
  if (!account) redirect("/account");
  const name = field(data, "name").trim();
  const instagram = field(data, "instagram").trim().replace(/^@/, "");
  if (!name || name.length > 50 || (instagram && !/^(?!\.)(?!.*\.\.)(?!.*\.$)[A-Za-z0-9._]{1,30}$/.test(instagram))) {
    return { error: "Enter your display name and an Instagram handle such as @yourname." };
  }
  await savePreferences(account.id, name, instagram, data.has("public"), data.has("leaderboard"));
  revalidatePath("/account");
  revalidatePath("/activity");
  revalidatePath("/activity/leaderboard");
  revalidatePath("/u/" + account.handle);
  return { success: "Profile saved." };
}

export async function signOut() {
  await closeSession();
  // Re-render /account in place: redirecting to the URL the form is already on
  // leaves the action pending (seen with Next.js 16.2).
  revalidatePath("/account");
}
