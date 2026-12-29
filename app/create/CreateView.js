"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import {
  createAccessoryItemAction,
  createClothingItemAction,
  deleteItemAction,
  saveItemThumbAction,
} from "@/app/lib/actions";
import { generateAccessoryThumb } from "@/app/_avatar/accessoryThumb";
import ItemThumb from "@/app/ItemThumb";

const TABS = [
  { id: "clothing", label: "T-Shirts, Shirts & Pants" },
  { id: "accessory", label: "Roblox Accessory", ownerOnly: true },
  { id: "mine", label: "My Creations" },
];

export default function CreateView({ isOwner, canModerate, myItems = [], clothingSpecs, accessoryTypes }) {
  const router = useRouter();
  const [tab, setTab] = useState("clothing");
  const [kind, setKind] = useState("shirt");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [imagePreview, setImagePreview] = useState(null);

  useEffect(() => {
    return () => {
      if (imagePreview) URL.revokeObjectURL(imagePreview);
    };
  }, [imagePreview]);

  const handleImageChange = (event) => {
    const file = event.target.files?.[0];
    setImagePreview(file ? URL.createObjectURL(file) : null);
  };

  const spec = clothingSpecs[kind];

  const submitClothing = async (event) => {
    event.preventDefault();
    if (busy) return;
    const form = event.currentTarget;
    setBusy(true);
    setError("");
    setMessage("");
    try {
      const formData = new FormData(form);
      formData.set("kind", kind);
      const result = await createClothingItemAction(formData);
      if (result?.ok) {
        setMessage(`“${result.item.name}” was published to the Marketplace!`);
        form.reset();
        setImagePreview(null);
        router.refresh();
      } else {
        setError(result?.error || "Could not publish the item.");
      }
    } catch (submitError) {
      setError(submitError?.message || "Could not publish the item.");
    } finally {
      setBusy(false);
    }
  };

  const submitAccessory = async (event) => {
    event.preventDefault();
    if (busy) return;
    const form = event.currentTarget;
    setBusy(true);
    setError("");
    setMessage("");
    try {
      const formData = new FormData(form);
      const result = await createAccessoryItemAction(formData);
      if (result?.ok) {
        let previewNote = "";
        try {
          const thumb = await generateAccessoryThumb(result.item);
          if (thumb) {
            await saveItemThumbAction(result.item.id, thumb);
            previewNote = " A preview picture was made from the 3D model.";
          }
        } catch (previewError) {
          console.warn("Could not save the accessory preview", previewError);
        }
        setMessage(`“${result.item.name}” was published to the Marketplace!${previewNote}`);
        form.reset();
        router.refresh();
      } else {
        setError(result?.error || "Could not publish the accessory.");
      }
    } catch (submitError) {
      setError(submitError?.message || "Could not publish the accessory.");
    } finally {
      setBusy(false);
    }
  };

  const removeItem = async (itemId) => {
    setError("");
    setMessage("");
    const result = await deleteItemAction(itemId);
    if (result?.ok) {
      setMessage(result.message || "Item deleted.");
      router.refresh();
    } else {
      setError(result?.error || "Could not delete the item.");
    }
  };

  const tabs = TABS.filter((entry) => !entry.ownerOnly || isOwner);

  return (
    <div className="max-w-5xl mx-auto w-full px-6 mt-5 pb-10">
      <h1 className="text-[32px] font-extrabold leading-none">Create</h1>
      <p className="text-sm text-gray-400 mt-1">
        Upload clothing and publish it to the Marketplace.
      </p>

      <div className="flex flex-wrap gap-2 mt-4">
        {tabs.map((entry) => (
          <button
            key={entry.id}
            type="button"
            onClick={() => {
              setTab(entry.id);
              setMessage("");
              setError("");
            }}
            className={`px-3.5 py-1.5 rounded-full text-[13px] font-medium transition-colors ${
              entry.id === tab ? "bg-white text-black" : "bg-[#393b3d] text-gray-200 hover:bg-[#45474a]"
            }`}
          >
            {entry.label}
          </button>
        ))}
      </div>

      {message && (
        <div className="mt-4 rounded-lg bg-emerald-500/15 border border-emerald-400/40 text-emerald-200 text-sm px-4 py-2">
          {message}
        </div>
      )}
      {error && (
        <div className="mt-4 rounded-lg bg-red-500/15 border border-red-400/40 text-red-200 text-sm px-4 py-2" role="alert">
          {error}
        </div>
      )}

      {tab === "clothing" && (
        <div className="section rounded-lg p-5 mt-4 grid grid-cols-1 md:grid-cols-[minmax(0,1fr)_260px] gap-6">
          <form onSubmit={submitClothing} className="flex flex-col gap-3 text-sm">
            <h2 className="text-xl font-bold">Upload Clothing</h2>
            <div>
              <div className="text-gray-300 mb-1">Clothing type</div>
              <div className="flex flex-wrap gap-2">
                {Object.entries(clothingSpecs).map(([id, info]) => (
                  <button
                    key={id}
                    type="button"
                    onClick={() => setKind(id)}
                    className={`px-3 py-1.5 rounded-md font-medium ${
                      kind === id ? "bg-white text-black" : "bg-black/30 text-gray-200 hover:bg-black/50"
                    }`}
                  >
                    {info.label}
                  </button>
                ))}
              </div>
              <div className="text-xs text-gray-400 mt-2">
                The image for {spec.label} must be exactly <b>{spec.width} × {spec.height}</b> pixels (PNG or JPG).
              </div>
            </div>

            <label className="flex flex-col gap-1">
              <span className="text-gray-300">Image</span>
              <input
                type="file"
                name="file"
                accept="image/png,image/jpeg"
                required
                onChange={handleImageChange}
                className="bg-black/30 border border-neutral-600 rounded-lg px-3 py-2 outline-none file:mr-3 file:rounded file:border-0 file:bg-neutral-600 file:text-white file:px-2 file:py-1"
              />
            </label>

            <label className="flex flex-col gap-1">
              <span className="text-gray-300">Title</span>
              <input
                type="text"
                name="name"
                required
                maxLength={60}
                placeholder="Item title"
                className="bg-black/30 border border-neutral-600 rounded-lg px-3 py-2 outline-none focus:border-neutral-400"
              />
            </label>

            <label className="flex flex-col gap-1">
              <span className="text-gray-300">Price in Rokis</span>
              <input
                type="number"
                name="price"
                required
                min={0}
                max={1000000}
                step={1}
                placeholder="0"
                className="bg-black/30 border border-neutral-600 rounded-lg px-3 py-2 outline-none focus:border-neutral-400"
              />
            </label>

            <button
              type="submit"
              disabled={busy}
              className="mt-2 bg-[#00b06f] hover:bg-[#009a61] disabled:opacity-60 text-white font-bold text-sm px-6 py-2 rounded-lg w-fit"
            >
              {busy ? "Publishing…" : "Publish to Marketplace"}
            </button>
          </form>

          <div className="bg-black/20 rounded-lg p-3 text-center">
            <div className="text-sm font-bold mb-2">{imagePreview ? "Your image" : "Clothing Template"}</div>
            {imagePreview ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={imagePreview}
                alt="Your uploaded image preview"
                className="w-full rounded border border-neutral-700 bg-neutral-900 object-contain"
              />
            ) : (
              <>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src="/templates/clothing-template.png"
                  alt="Clothing template"
                  className="w-full rounded border border-neutral-700 bg-[#1e1530]"
                />
                <a href="/templates/clothing-template.png" target="_blank" rel="noreferrer" className="inline-block mt-2 text-xs text-emerald-400 hover:underline">
                  Open template full size
                </a>
              </>
            )}
            <div className="text-[11px] text-gray-400 mt-1">
              Shirts and Pants use the 585 × 559 template. T-Shirts use 420 × 420.
            </div>
          </div>
        </div>
      )}

      {tab === "accessory" && isOwner && (
        <form onSubmit={submitAccessory} className="section rounded-lg p-5 mt-4 flex flex-col gap-3 text-sm max-w-xl">
          <h2 className="text-xl font-bold">Upload Roblox Accessory</h2>
          <p className="text-xs text-gray-400">
            @Owner only: upload a Roblox Studio accessory file (.rbxm or .rbxmx).
            It appears on the avatar in real 3D. The file must contain an Accessory with a Handle part.
          </p>
          <label className="flex flex-col gap-1">
            <span className="text-gray-300">Accessory file (.rbxm or .rbxmx)</span>
            <input
              type="file"
              name="file"
              accept=".rbxm,.rbxmx"
              required
              className="bg-black/30 border border-neutral-600 rounded-lg px-3 py-2 outline-none file:mr-3 file:rounded file:border-0 file:bg-neutral-600 file:text-white file:px-2 file:py-1"
            />
          </label>
          <label className="flex flex-col gap-1">
            <span className="text-gray-300">Accessory Type</span>
            <select
              name="assetType"
              required
              defaultValue="Hat"
              className="bg-black/30 border border-neutral-600 rounded-lg px-3 py-2 outline-none focus:border-neutral-400"
            >
              {accessoryTypes.map((type) => (
                <option key={type} value={type}>{type}</option>
              ))}
            </select>
          </label>
          <label className="flex flex-col gap-1">
            <span className="text-gray-300">Title</span>
            <input
              type="text"
              name="name"
              required
              maxLength={60}
              placeholder="Accessory title"
              className="bg-black/30 border border-neutral-600 rounded-lg px-3 py-2 outline-none focus:border-neutral-400"
            />
          </label>
          <label className="flex flex-col gap-1">
            <span className="text-gray-300">Price in Rokis</span>
            <input
              type="number"
              name="price"
              required
              min={0}
              max={1000000}
              step={1}
              placeholder="0"
              className="bg-black/30 border border-neutral-600 rounded-lg px-3 py-2 outline-none focus:border-neutral-400"
            />
          </label>
          <button
            type="submit"
            disabled={busy}
            className="mt-2 bg-[#00b06f] hover:bg-[#009a61] disabled:opacity-60 text-white font-bold text-sm px-6 py-2 rounded-lg w-fit"
          >
            {busy ? "Publishing…" : "Publish Accessory"}
          </button>
        </form>
      )}

      {tab === "mine" && (
        <div className="mt-4">
          {myItems.length === 0 ? (
            <div className="section rounded-lg p-8 text-center text-gray-300">
              <div className="font-bold text-lg text-white mb-1">No creations yet</div>
              Items you publish will show up here.
            </div>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
              {myItems.map((item) => (
                <div key={item.id} className="section rounded-lg overflow-hidden">
                  <Link href={`/catalog/${item.id}`} className="block aspect-square bg-neutral-800 hover:no-underline">
                    <ItemThumb item={item} />
                  </Link>
                  <div className="p-2 text-sm">
                    <div className="font-bold truncate">{item.name}</div>
                    <div className="text-xs text-gray-400">
                      {item.price} Rokis · {item.kind}
                    </div>
                    <button
                      type="button"
                      onClick={() => removeItem(item.id)}
                      className="mt-2 w-full bg-red-500/20 hover:bg-red-500/40 text-red-300 text-xs font-bold py-1 rounded"
                    >
                      Delete
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
