import { createHash, randomBytes, scrypt, timingSafeEqual } from "node:crypto";
import { cache } from "react";
import { cookies } from "next/headers";
import { createSession, removeSession, sessionAccount } from "./store";
import { activityEnabled } from "./database";

const cookieName = "susco_profile_session";
const sessionDuration = 14 * 24 * 60 * 60;
const scryptOptions = { N: 2 ** 17, r: 8, p: 1, maxmem: 160 * 1024 * 1024 };
const emptyDigest = "0".repeat(32) + ":" + "0".repeat(128);

export function digest(value: string) {
  return createHash("sha256").update(value).digest("hex");
}

function passwordKey(password: string, salt: string) {
  return new Promise<Buffer>((resolve, reject) => {
    scrypt(password, salt, 64, scryptOptions, (error, key) => {
      if (error) reject(error);
      else resolve(key);
    });
  });
}

export async function hashPassword(password: string) {
  const salt = randomBytes(16).toString("hex");
  return salt + ":" + (await passwordKey(password, salt)).toString("hex");
}

export async function verifyPassword(password: string, stored?: string) {
  const [salt, encoded] = (stored ?? emptyDigest).split(":");
  const key = await passwordKey(password, salt);
  return timingSafeEqual(key, Buffer.from(encoded, "hex")) && Boolean(stored);
}

export const currentAccount = cache(async () => {
  if (!activityEnabled) return undefined;
  const token = (await cookies()).get(cookieName)?.value;
  return token && /^[A-Za-z0-9_-]{43}$/.test(token) ? sessionAccount(digest(token)) : undefined;
});

export async function openSession(accountId: string) {
  const jar = await cookies();
  const prior = jar.get(cookieName)?.value;
  const token = randomBytes(32).toString("base64url");
  await createSession(accountId, digest(token), Date.now() + sessionDuration * 1000, prior ? digest(prior) : undefined);
  jar.set(cookieName, token, {
    httpOnly: true, sameSite: "lax", secure: process.env.NODE_ENV === "production" && process.env.SUSCO_ACTIVITY_LOCAL_HTTP !== "1",
    maxAge: sessionDuration, path: "/",
  });
}

export async function closeSession() {
  const jar = await cookies();
  const token = jar.get(cookieName)?.value;
  if (token && activityEnabled) await removeSession(digest(token));
  jar.delete(cookieName);
}
