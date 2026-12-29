import { redirect } from "next/navigation";
import { auth } from "@/auth";
import SignupForm from "./SignupForm";

export const metadata = {
  title: "Sign Up",
};

function safeRedirectPath(value) {
  let target = typeof value === "string" ? value : "";
  if (/^https?:\/\//i.test(target)) {
    try {
      const url = new URL(target);
      target = `${url.pathname}${url.search}`;
    } catch {
      target = "";
    }
  }
  if (target.startsWith("/") && !target.startsWith("//") && !target.startsWith("/login") && !target.startsWith("/signup")) {
    return target;
  }
  return "/home";
}

export default async function SignupPage({ searchParams }) {
  const session = await auth();
  if (session?.userData) redirect("/home");

  const params = (await searchParams) || {};
  const redirectTo = safeRedirectPath(params.callbackUrl || params.redirectTo);

  return (
    <div className="mx-auto bg-[#393b3d] w-96 mt-10 p-4 rounded-md">
      <div className="text-center text-2xl font-black">Sign Up for Rokio</div>
      <SignupForm redirectTo={redirectTo} />
    </div>
  );
}
