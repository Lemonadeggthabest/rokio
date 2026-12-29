import Link from "next/link";
import NavItem from "../NavItem";
import ClientWrapper from "./ClientWrapper";
import HeaderUserSection from "./HeaderUserSection";

export default async function Header({ user = null, unreadCount = 0 }) {
  const isOwner = Boolean(user?.isAdmin);
  const isStaffMember = Boolean(user && !user.isAdmin && (user.isStaff || user.isAssetModerator));

  return (
    <div className="header flex px-3 items-stretch">
      <div className="flex-1 flex items-stretch">
        <div className="flex items-center ml-2">
          <Link href={user ? "/home" : "/login"} className="flex items-center">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/rokio-logo.svg" width={110} height={30} alt="Rokio" className="h-[30px] w-[110px]" />
          </Link>
        </div>
        {user && (
          <div className="pl-3 flex">
            <NavItem href="/chart">Charts</NavItem>
            <NavItem href="/catalog">Marketplace</NavItem>
            <NavItem href="/communities">Communities</NavItem>
            <NavItem href="/upgrades/robux">Rokis</NavItem>
            {isOwner ? (
              <NavItem href="/admin">Admin</NavItem>
            ) : isStaffMember ? (
              <NavItem href="/staff">Staff</NavItem>
            ) : (
              <NavItem href="/create">Create</NavItem>
            )}
          </div>
        )}

        {user && (
          <div className="ml-5 flex items-center">
            <ClientWrapper />
          </div>
        )}
      </div>
      {user ? (
        <div className="flex items-center py-1">
          <HeaderUserSection user={user} unreadCount={unreadCount} />
        </div>
      ) : (
        <div className="flex items-center py-1">
          <Link href="/signup" className="mr-2 hover:no-underline">
            <button className="bg-emerald-600 py-1 px-2 rounded-lg" type="button">
              Sign Up
            </button>
          </Link>
          <Link href="/login" className="hover:no-underline">
            <button className="border border-slate-400 py-1 px-2 rounded-lg" type="button">
              Log In
            </button>
          </Link>
        </div>
      )}
    </div>
  );
}
