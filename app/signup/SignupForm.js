"use client";

import Link from "next/link";
import { useActionState } from "react";
import { registerAccount } from "../lib/actions";

export default function SignupForm({ redirectTo = "/home" }) {
  const [errorMessage, formAction, isPending] = useActionState(registerAccount, undefined);
  const loginHref = redirectTo === "/home" ? "/login" : `/login?callbackUrl=${encodeURIComponent(redirectTo)}`;

  return (
    <div className="mt-4">
      <form action={formAction}>
        <input type="hidden" name="redirectTo" value={redirectTo} />
        <input
          type="text"
          name="username"
          autoComplete="username"
          required
          minLength={3}
          maxLength={20}
          pattern="[A-Za-z0-9_]+"
          title="3-20 characters: letters, numbers and underscores only"
          className="w-full bg-neutral-900 text-white p-2 rounded-md"
          placeholder="Username"
        />
        <div className="text-[11px] text-gray-400 mt-1">
          3-20 characters. Letters, numbers and underscores only.
        </div>
        <input
          type="text"
          name="displayName"
          autoComplete="nickname"
          maxLength={50}
          className="w-full bg-neutral-900 text-white p-2 rounded-md mt-2"
          placeholder="Display name (optional)"
        />
        <input
          type="password"
          name="password"
          autoComplete="new-password"
          required
          minLength={8}
          className="w-full bg-neutral-900 text-white p-2 rounded-md mt-2"
          placeholder="Password"
        />
        <div className="text-[11px] text-gray-400 mt-1">At least 8 characters.</div>
        <input
          type="password"
          name="confirmPassword"
          autoComplete="new-password"
          required
          minLength={8}
          className="w-full bg-neutral-900 text-white p-2 rounded-md mt-2"
          placeholder="Confirm password"
        />
        {errorMessage && (
          <div className="text-red-500 text-xs mt-2" role="alert">{errorMessage}</div>
        )}
        <button
          type="submit"
          className="w-full border border-gray-400 text-white p-1 rounded-md mt-3 disabled:opacity-60"
          disabled={isPending}
        >
          {isPending ? "Creating account…" : "Sign Up"}
        </button>
      </form>
      <div className="text-center mt-6 text-sm">
        <Link href={loginHref} className="hover:no-underline">Already have an account? Log In</Link>
      </div>
    </div>
  );
}
