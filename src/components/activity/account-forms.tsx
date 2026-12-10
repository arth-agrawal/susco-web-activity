"use client";

import { useActionState, useState } from "react";
import { ArrowRight, Camera, LockKeyhole } from "lucide-react";
import { authenticate, saveProfile, signOut } from "@/app/account/actions";
import type { Account } from "@/lib/activity/store";

export function AccountForm({ product, leaderboard }: { product: string; leaderboard: boolean }) {
  const [signup, setSignup] = useState(false);
  const [state, action, pending] = useActionState(authenticate, {});
  return (
    <div className="activity-card mx-auto w-full max-w-md">
      <div className="activity-tabs" aria-label="Account action">
        <button type="button" aria-pressed={!signup} onClick={() => setSignup(false)}>Sign in</button>
        <button type="button" aria-pressed={signup} onClick={() => setSignup(true)}>Create account</button>
      </div>
      <h1 className="mt-6 text-3xl font-semibold tracking-tight">{signup ? "Make it yours." : "Welcome back."}</h1>
      <p className="mt-2 text-sm text-stone-600">{signup ? "Start a private record of the products you buy." : "Pick up where you left off in your activity."}</p>
      <form action={action} className="mt-6 grid gap-4">
        <input type="hidden" name="mode" value={signup ? "signup" : "signin"} />
        <input type="hidden" name="product" value={product} />
        {leaderboard && <input type="hidden" name="next" value="leaderboard" />}
        {signup && <>
          <label>Display name<input name="name" autoComplete="name" maxLength={50} required /></label>
          <label>SusCo handle<input name="handle" autoComplete="username" pattern="[a-zA-Z0-9_]{3,24}" required /><small>3–24 letters, numbers, or underscores.</small></label>
        </>}
        <label>Email<input type="email" name="email" autoComplete={signup ? "email" : "username"} required maxLength={254} /></label>
        <label>Password<input type="password" name="password" minLength={signup ? 12 : undefined} autoComplete={signup ? "new-password" : "current-password"} maxLength={128} required />
          {signup && <small>Use 12 characters or more.</small>}
        </label>
        {state.error && <p className="activity-error" role="alert">{state.error}</p>}
        <button type="submit" className="activity-button mt-1 justify-center" disabled={pending}>
          {pending ? "One moment…" : signup ? "Create my account" : "Sign in"}<ArrowRight size={17} />
        </button>
      </form>
    </div>
  );
}

type ProfileSettings = Pick<Account, "display_name" | "instagram" | "is_public" | "on_leaderboard">;

export function ProfileForm({ account }: { account: ProfileSettings }) {
  const [state, action, pending] = useActionState(saveProfile, {});
  const [visible, setVisible] = useState(Boolean(account.is_public));
  const [onBoard, setOnBoard] = useState(Boolean(account.on_leaderboard));
  return (
    <section className="activity-card">
      <form action={action} className="grid gap-5">
        <label>Display name<input name="name" defaultValue={account.display_name} autoComplete="name" maxLength={50} required /></label>
        <label><span className="flex items-center gap-2"><Camera size={17} /> Instagram handle</span><input name="instagram" placeholder="@yourname" defaultValue={account.instagram} maxLength={31} /><small>Your public SusCo profile can link to this handle.</small></label>
        <div className="grid gap-3 border-t border-stone-200 pt-5">
          <label className="activity-toggle"><input type="checkbox" name="public" aria-label="Public profile" aria-describedby="public-explanation" checked={visible} onChange={(event) => {
            setVisible(event.target.checked);
            if (!event.target.checked) setOnBoard(false);
          }} />
            <span>Public profile<small id="public-explanation">People with your link can view your display name, weekly switch count, and Instagram handle if added.</small></span>
          </label>
          <label className="activity-toggle"><input type="checkbox" name="leaderboard" aria-label="Join the weekly leaderboard" aria-describedby="board-explanation" checked={onBoard} disabled={!visible} onChange={(event) => setOnBoard(event.target.checked)} />
            <span>Join the weekly leaderboard<small id="board-explanation">Requires a public profile. Your purchase history and price comparisons stay private.</small></span>
          </label>
        </div>
        {state.error && <p className="activity-error" role="alert">{state.error}</p>}
        {state.success && <p className="font-medium text-emerald-800" role="status">{state.success}</p>}
        <button type="submit" className="activity-button justify-self-start" disabled={pending}>{pending ? "Saving…" : "Save settings"}</button>
      </form>
      <form action={signOut} className="mt-6 border-t border-stone-200 pt-5">
        <button type="submit" className="activity-button secondary"><LockKeyhole size={16} /> Sign out</button>
      </form>
    </section>
  );
}
