"use client";

import Link from "next/link";
import { useActionState } from "react";
import { authenticate } from "../lib/actions";

export default function LoginForm({ redirectTo = "/home" }) {
  const [errorMessage, formAction, isPending] = useActionState(authenticate, undefined);
  const signupHref = redirectTo === "/home" ? "/signup" : `/signup?callbackUrl=${encodeURIComponent(redirectTo)}`;

  return (
    <div className="mt-4">
      <form action={formAction}>
        <input type="hidden" name="redirectTo" value={redirectTo} />
        <input
          type="text"
          name="username"
          autoComplete="username"
          required
          className="w-full bg-neutral-900 text-white p-2 rounded-md"
          placeholder="Username"
        />
        <input
          type="password"
          name="password"
          autoComplete="current-password"
          required
          className="w-full bg-neutral-900 text-white p-2 rounded-md mt-2"
          placeholder="Password"
        />
        {errorMessage && (
          <div className="text-red-500 text-xs mt-2" role="alert">{errorMessage}</div>
        )}
        <button
          type="submit"
          className="w-full border border-gray-400 text-white p-1 rounded-md mt-2 disabled:opacity-60"
          disabled={isPending}
        >
          {isPending ? "Logging In…" : "Log In"}
        </button>
      </form>
      <div className="text-center mt-2 text-sm">
        <Link href="/info/help" className="hover:no-underline">Forgot password or username?</Link>
      </div>
      <hr className="my-4 brightness-50" />
      <div className="text-center text-sm">
        <Link href={signupHref} className="hover:no-underline">Don&apos;t have an account? Sign Up</Link>
      </div>
    </div>
  );
}
