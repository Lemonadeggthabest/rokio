"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";

export default function NotFound() {
  const router = useRouter();

  return (
    <div className="max-w-4xl mx-auto w-full px-4">
      <div className="bg-white bg-opacity-10 mt-20 flex p-6 rounded-lg">
        <div className="flex-1">
          <div className="w-full flex flex-col h-full">
            <div className="text-4xl w-full">
              Page cannot be found or no longer exists
            </div>
            <div className="mt-6 text-lg">
              404 | Page not found
            </div>
            <div className="flex-1 flex items-end pt-8">
              <div>
                <button
                  className="bg-white text-gray-700 p-1 font-medium px-6 rounded-lg text-lg"
                  type="button"
                  onClick={() => router.back()}
                >
                  Back
                </button>
                <Link
                  href="/home"
                  className="inline-block bg-opacity-0 text-slate-300 p-1 font-medium px-6 rounded-lg text-lg border-[1px] border-slate-300 ml-3 hover:no-underline"
                >
                  Home
                </Link>
              </div>
            </div>
          </div>
        </div>
        <div className="hidden md:flex items-center">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/rokio-logo.svg" alt="Rokio" className="w-40 opacity-30" />
        </div>
      </div>
    </div>
  );
}
