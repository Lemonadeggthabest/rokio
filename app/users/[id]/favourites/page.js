import { notFound } from "next/navigation";
import { ensureStoreReady, getPublicUser } from "@/app/lib/store";

export const metadata = {
  title: "Favourites",
};

export default async function FavouritesPage({ params }) {
  await ensureStoreReady();
  const { id } = await params;
  const user = getPublicUser(id);
  if (!user) notFound();

  return (
    <div className="max-w-5xl mx-auto w-full px-8 mt-5 pb-8">
      <h1 className="text-[32px] font-extrabold leading-none">Favourites</h1>
      <p className="text-sm text-gray-400 mt-1">Experiences @{user.username} has favourited</p>

      <div className="section rounded-lg p-8 text-center text-gray-300 mt-5">
        @{user.username} hasn&apos;t favourited any experiences yet.
      </div>
    </div>
  );
}
