"use client";

import { useEffect, useRef } from "react";
import { logoutAction } from "@/app/lib/actions";

// Submits the server action that clears the session cookie and sends the
// player to the login page. Works the same for every account, including
// @Owner, and always requires the username and password again.
export default function LogoutForm() {
  const formRef = useRef(null);

  useEffect(() => {
    formRef.current?.requestSubmit();
  }, []);

  return (
    <form ref={formRef} action={logoutAction} className="mt-5">
      <button
        type="submit"
        className="bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-sm px-6 py-2 rounded-md"
      >
        Log out
      </button>
    </form>
  );
}
