import Link from "next/link";
import { notFound } from "next/navigation";
import Container from "@/app/Container";
import { auth } from "@/auth";
import { formatDate } from "@/app/lib/format";
import { getPublicUser } from "@/app/lib/store";
import AvatarPreviewer from "./AvatarPreviewer";
import ProfileTabs from "./ProfileTabs";

export async function generateMetadata({ params }) {
  const { id } = await params;
  const user = getPublicUser(id);
  return { title: user ? `${user.displayName} (@${user.username})` : "Profile" };
}

const PROFILE_BADGES = [
  { key: "isVerified", label: "Verified", src: "/verified-icon.svg" },
  { key: "isOwner", label: "Owner", src: "/owner-badge.svg" },
  { key: "isStaff", label: "Staff", src: "/staff-badge.png" },
  { key: "isAssetModerator", label: "Asset Moderator", src: "/asset-moderator-badge.png" },
];

export default async function UserProfile({ params }) {
  const { id } = await params;
  const user = getPublicUser(id);
  if (!user) notFound();

  const joined = user.createdAt ? formatDate(user.createdAt) : null;
  const earnedBadges = PROFILE_BADGES.filter((badge) => user[badge.key]);
  const session = await auth();
  const isOwnProfile = session?.userData?.id === user.id;

  return (
    <div className="max-w-5xl mx-auto w-full px-4 mt-4 pb-10">
      <div className="section p-4">
        <div className="flex">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={user.avatarHeadshot || "/default-avatar.png"}
            alt={`${user.displayName}'s avatar`}
            className="w-32 h-32 min-w-[128px] rounded-full object-cover bg-neutral-700"
          />
          <div className="flex flex-col leading-tight ml-3 min-w-0">
            <div className="flex flex-grow-0 items-center gap-2">
              <span className="text-[32px] font-extrabold truncate">{user.displayName}</span>
              {user.isVerified && <span className="icon-verified-large shrink-0" title="Verified Badge" />}
              {user.isOwner && <span className="icon-owner-large shrink-0" title="Owner Badge" />}
              {user.isStaff && <span className="icon-staff-large shrink-0" title="Staff Badge" />}
              {user.isAssetModerator && <span className="icon-assetmod-large shrink-0" title="Asset Moderator Badge" />}
            </div>
            <span className="text-gray-400 text-sm">@{user.username}</span>

            <div className="mt-auto font-medium flex flex-row flex-wrap">
              <span>0</span>
              <span className="text-sm font-normal text-gray-400 mr-3 ml-1">Friends</span>
              <span>0</span>
              <span className="text-sm font-normal text-gray-400 mr-3 ml-1">Followers</span>
              <span>0</span>
              <span className="text-sm font-normal text-gray-400 ml-1">Following</span>
            </div>
          </div>
        </div>
      </div>

      <ProfileTabs id={user.id} description={user.bio} joined={joined} isOwnProfile={isOwnProfile} />

      <div className="mt-4">
        <AvatarPreviewer
          savedOutfit={user.avatarOutfit}
          isOwnProfile={isOwnProfile}
          hasHeadshot={Boolean(user.avatarHeadshot)}
        />
      </div>

      {earnedBadges.length > 0 && (
        <div className="mt-6">
          <Container title="Badges" noSeeAll>
            <div className="flex gap-6 flex-wrap">
              {earnedBadges.map((badge) => (
                <div key={badge.key} className="flex flex-col items-center w-24 text-center">
                  <div className="w-[100px] h-[100px] rounded-lg bg-white bg-opacity-10 flex items-center justify-center">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={badge.src} alt={badge.label} className="w-16 h-16" />
                  </div>
                  <span className="text-white font-medium text-sm mt-1">{badge.label}</span>
                </div>
              ))}
            </div>
          </Container>
        </div>
      )}

      <div className="mt-4">
        <Container title="Statistics" noSeeAll>
          <div className="bg-neutral-700 w-full p-3 flex">
            <div className="flex flex-col flex-1 text-center">
              <span className="text-gray-400 font-medium">Join Date</span>
              <span className="text-white font-bold">{joined || "—"}</span>
            </div>
            <div className="flex flex-col flex-1 text-center">
              <span className="text-gray-400 font-medium">Place Visits</span>
              <span className="text-white font-bold">0</span>
            </div>
          </div>
        </Container>
      </div>
    </div>
  );
}
