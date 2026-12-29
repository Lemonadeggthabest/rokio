"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import AvatarViewer from "@/app/_avatar/AvatarViewer";
import AccessoryLayer from "@/app/_avatar/AccessoryLayer";
import { generateAvatarHeadshot } from "@/app/_avatar/headshot";
import { useAvatarModel } from "@/app/_avatar/useAvatarModel";
import {
  ANIMATIONS,
  ANIMATION_ASSET_TYPES,
  EDITOR_TABS,
  SCALE_SLIDERS,
  SKIN_TONES,
} from "@/app/_avatar/catalog";
import { fetchAssetThumbnails } from "@/app/lib/rbx";
import { isPlaceholderAssetId } from "@/app/lib/avatarPlaceholder";
import { isRobloxAccessoryAsset } from "@/app/lib/accessory";
import { resetAvatarAction, saveAvatarAction } from "@/app/lib/actions";
import ItemThumb from "@/app/ItemThumb";

const ALL_TABS = [
  ...EDITOR_TABS,
  { id: "inventory", label: "Inventory", kind: "inventory", subcategories: [] },
];

// Which accessory types show up in each Avatar Editor subcategory.
const ACCESSORY_SUBCATEGORY_TYPES = {
  hats: ["Hat"],
  hair: ["HairAccessory"],
  face: ["FaceAccessory", "EyeAccessory", "EyebrowAccessory", "EyelashAccessory"],
  neck: ["NeckAccessory"],
  shoulder: ["ShoulderAccessory"],
  front: ["FrontAccessory"],
  back: ["BackAccessory"],
  waist: ["WaistAccessory"],
};

// Which clothing kinds show up in each Clothing subcategory.
const CLOTHING_SUBCATEGORY_KINDS = {
  "classic-shirts": "shirt",
  "shirts": "shirt",
  "layered-shirts": "shirt",
  "classic-tshirts": "tshirt",
  "tshirts": "tshirt",
  "classic-pants": "pants",
  "pants": "pants",
  "layered-pants": "pants",
};

export default function AvatarEditor({ savedOutfit = null, inventory = [] }) {
  const router = useRouter();
  const { model, loading, error, reload } = useAvatarModel({ savedOutfit });

  const [revision, setRevision] = useState(0);
  const [tabId, setTabId] = useState("clothing");
  const [subByTab, setSubByTab] = useState({});
  const [rendererStatus, setRendererStatus] = useState("loading");
  const [animation, setAnimation] = useState("idle");
  const [assetThumbs, setAssetThumbs] = useState({});
  const [dirty, setDirty] = useState(false);
  const [saveMessage, setSaveMessage] = useState("");
  const [saving, setSaving] = useState(false);
  const [resetting, setResetting] = useState(false);
  const requestedThumbsRef = useRef(new Set());

  const activeTab = ALL_TABS.find((tab) => tab.id === tabId) ?? ALL_TABS[0];
  const activeSub = activeTab.kind === "animations" || activeTab.kind === "inventory"
    ? null
    : (activeTab.subcategories.find((sub) => sub.id === subByTab[activeTab.id]) ?? activeTab.subcategories[0]);

  const accessoryCategoryTypes = activeSub ? ACCESSORY_SUBCATEGORY_TYPES[activeSub.id] ?? null : null;
  const categoryAccessories = accessoryCategoryTypes
    ? inventory.filter((item) => item.kind === "accessory" && accessoryCategoryTypes.includes(item.assetType))
    : [];

  const clothingKind = activeSub ? CLOTHING_SUBCATEGORY_KINDS[activeSub.id] ?? null : null;
  const categoryClothing = clothingKind
    ? inventory.filter((item) => item.kind === clothingKind)
    : [];

  const ownedThumbs = useMemo(() => {
    const map = {};
    for (const item of inventory) {
      if (item.thumb) map[Number(item.assetId)] = item.thumb;
    }
    return map;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [inventory]);

  const wearing = useMemo(() => {
    if (!model) return [];
    return model.outfit.assets
      .filter((asset) => !ANIMATION_ASSET_TYPES.has(asset.assetType?.name) && !isPlaceholderAssetId(asset.id))
      .map((asset) => ({
        id: asset.id,
        name: asset.name,
        typeName: asset.assetType?.name,
        typeId: asset.assetType?.id,
      }));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [model, revision]);

  const overlayAccessories = useMemo(
    () =>
      wearing.filter((asset) =>
        isRobloxAccessoryAsset({ id: asset.id, typeName: asset.typeName })
      ),
    [wearing]
  );

  // Fetch thumbnails for anything currently worn that we have not seen yet.
  useEffect(() => {
    const missing = wearing
      .map((asset) => asset.id)
      .filter((id) => !assetThumbs[id] && !ownedThumbs[id] && !requestedThumbsRef.current.has(id));
    if (!missing.length) return;
    missing.forEach((id) => requestedThumbsRef.current.add(id));
    fetchAssetThumbnails(missing, "110x110")
      .then((thumbs) => setAssetThumbs((current) => ({ ...current, ...thumbs })))
      .catch(() => {});
  }, [wearing, assetThumbs, ownedThumbs]);

  const applyChange = useCallback((mutate) => {
    if (!model) return;
    mutate(model.outfit);
    setDirty(true);
    setSaveMessage("");
    setRevision((value) => value + 1);
  }, [model]);

  const handleSelectTab = (nextTabId) => {
    setTabId(nextTabId);
  };

  const handleSelectSub = (subId) => {
    setSubByTab((current) => ({ ...current, [activeTab.id]: subId }));
  };

  const handleSave = async () => {
    if (!model || saving) return;
    setSaving(true);
    try {
      let headshot;
      try {
        headshot = (await generateAvatarHeadshot(model)) || undefined;
      } catch (pictureError) {
        console.warn("Avatar picture generation failed", pictureError);
      }
      const result = await saveAvatarAction(model.toOutfitModelJson(), headshot);
      if (result?.ok) {
        setDirty(false);
        setSaveMessage("Avatar saved!");
        router.refresh();
      } else {
        setSaveMessage(`Could not save: ${result?.error || "unknown error"}`);
      }
    } catch (saveError) {
      setSaveMessage(`Could not save: ${saveError.message}`);
    } finally {
      setSaving(false);
    }
  };

  const handleReset = async () => {
    if (resetting) return;
    setResetting(true);
    try {
      const result = await resetAvatarAction();
      if (result?.ok) {
        requestedThumbsRef.current = new Set();
        setAssetThumbs({});
        setDirty(false);
        setSaveMessage("Avatar reset to default.");
        setAnimation("idle");
        reload();
        router.refresh();
      } else {
        setSaveMessage(`Could not reset: ${result?.error || "unknown error"}`);
      }
    } catch (resetError) {
      setSaveMessage(`Could not reset: ${resetError.message}`);
    } finally {
      setResetting(false);
    }
  };

  const emotes = useMemo(() => {
    if (!model?.emotes) return [];
    return Array.from(model.emotes.entries()).map(([position, asset]) => ({
      id: `emote.${asset.id}`,
      label: asset.name || `Emote ${position}`,
      assetId: asset.id,
    }));
  }, [model]);

  const previewUnavailable = rendererStatus === "error";

  return (
    <div className="max-w-[1180px] mx-auto mt-4 px-4 pb-10">
      <h1 className="text-[32px] font-extrabold leading-tight mb-3">Avatar</h1>

      <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,10fr)_minmax(0,11fr)] gap-5">
        {/* Preview column */}
        <div>
          <div className="section rounded-lg p-3">
            <div className="relative h-[500px] rounded-md overflow-hidden bg-[radial-gradient(circle_at_50%_35%,#4a4d51_0%,#303234_70%)]">
              {model && !previewUnavailable && (
                <AvatarViewer
                  model={model}
                  revision={revision}
                  animation={animation}
                  className="absolute inset-0 cursor-grab active:cursor-grabbing"
                  onStatus={(status) => setRendererStatus(status)}
                />
              )}
              <AccessoryLayer accessories={overlayAccessories} />
              {(loading || (model && rendererStatus === "loading")) && (
                <div className="absolute inset-0 flex items-center justify-center text-gray-200 text-sm pointer-events-none">
                  Loading avatar…
                </div>
              )}
              {error && !model && (
                <div className="absolute inset-0 flex items-center justify-center text-gray-200 text-sm px-8 text-center pointer-events-none">
                  {error}
                </div>
              )}
              {previewUnavailable && (
                <div className="absolute inset-0 flex items-center justify-center text-gray-200 text-sm px-8 text-center pointer-events-none">
                  3D preview is unavailable in this browser.
                </div>
              )}

              {model && rendererStatus === "rendered" && (
                <div className="absolute bottom-2.5 left-3 text-[11px] text-gray-300/80 pointer-events-none">
                  Drag to rotate · Scroll to zoom
                </div>
              )}
            </div>
          </div>

          <div className="mt-4">
            <div className="flex items-baseline justify-between mb-2">
              <h2 className="text-xl font-bold">Currently Wearing</h2>
              <span className="text-xs text-gray-400">{wearing.length} {wearing.length === 1 ? "item" : "items"}</span>
            </div>
            <div className="bg-neutral-700 rounded-lg p-3 min-h-[112px]">
              {wearing.length === 0 ? (
                <div className="h-20 flex items-center justify-center text-sm text-gray-300">
                  You are not wearing anything yet.
                </div>
              ) : (
                <div className="grid grid-cols-5 sm:grid-cols-6 gap-2.5">
                  {wearing.map((asset) => (
                    <button
                      key={asset.id}
                      type="button"
                      title={`Remove ${asset.name}`}
                      onClick={() => applyChange((outfit) => outfit.removeAsset(asset.id))}
                      className="group relative aspect-square rounded-md bg-neutral-800 hover:ring-2 hover:ring-red-400 overflow-hidden"
                    >
                      {ownedThumbs[asset.id] || assetThumbs[asset.id] ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img src={ownedThumbs[asset.id] || assetThumbs[asset.id]} alt={asset.name} className="w-full h-full object-contain p-1" />
                      ) : (
                        <span className="absolute inset-0 flex items-center justify-center text-[10px] text-gray-400 p-1 text-center overflow-hidden">
                          {asset.name}
                        </span>
                      )}
                      <span className="absolute inset-0 hidden group-hover:flex items-center justify-center bg-black/60 text-red-300 text-xl font-bold">
                        ×
                      </span>
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Customise column */}
        <div className="section rounded-lg flex flex-col overflow-hidden self-start w-full">
          <div className="flex text-center font-medium text-[15px]">
            {ALL_TABS.map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => handleSelectTab(tab.id)}
                className={`flex-1 py-3.5 ${tab.id === activeTab.id ? "about-boxshadow text-white" : "hover-about-boxshadow text-gray-300"}`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          {activeTab.kind !== "animations" && activeTab.kind !== "inventory" && (
            <div className="flex flex-wrap gap-2 px-4 pt-3.5">
              {activeTab.subcategories.map((sub) => (
                <button
                  key={sub.id}
                  type="button"
                  onClick={() => handleSelectSub(sub.id)}
                  className={`px-3 py-1.5 rounded-full text-[13px] font-medium transition-colors ${
                    sub.id === activeSub.id
                      ? "bg-white text-black"
                      : "bg-black/25 text-gray-200 hover:bg-black/40"
                  }`}
                >
                  {sub.label}
                </button>
              ))}
            </div>
          )}

          <div className="px-4 py-3 h-[560px] overflow-y-auto">
            {activeTab.kind === "inventory" && (
              <div>
                <p className="text-sm text-gray-300 mb-3">
                  Items you own. Click an item to wear or remove it.
                </p>
                {inventory.length === 0 ? (
                  <div className="h-36 flex flex-col items-center justify-center text-center text-sm text-gray-300">
                    <div className="font-bold text-white">Your inventory is empty</div>
                    <div className="mt-1">Buy items in the Marketplace to wear them here.</div>
                  </div>
                ) : (
                  <div className="grid grid-cols-3 sm:grid-cols-4 gap-2.5">
                    {inventory.map((item) => {
                      const worn = Boolean(model?.outfit?.containsAsset(Number(item.assetId)) && !isPlaceholderAssetId(item.assetId));
                      return (
                        <button
                          key={item.id}
                          type="button"
                          onClick={() => applyChange((outfit) => {
                            const assetId = Number(item.assetId);
                            if (outfit.containsAsset(assetId)) outfit.removeAsset(assetId);
                            else if (item.assetType) outfit.addAsset(assetId, item.assetType, item.name);
                          })}
                          className={`rounded-md overflow-hidden border-2 ${worn ? "border-emerald-400" : "border-transparent hover:border-neutral-400"}`}
                        >
                          <div className="aspect-square bg-neutral-800 flex items-center justify-center overflow-hidden">
                            <ItemThumb item={item} />
                          </div>
                          <div className="px-1 py-1 text-[11px] truncate text-gray-200">{item.name}</div>
                          <div className={`text-[10px] pb-1 font-bold ${worn ? "text-emerald-400" : "text-gray-400"}`}>
                            {worn ? "Wearing" : "Wear"}
                          </div>
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            )}

            {activeTab.kind === "animations" && (
              <div>
                <p className="text-sm text-gray-300 mb-3">
                  Preview your equipped animations. The animation plays on the 3D preview on the left.
                </p>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                  {ANIMATIONS.map((anim) => (
                    <button
                      key={anim.id}
                      type="button"
                      onClick={() => setAnimation(anim.id)}
                      className={`rounded-md py-3 text-sm font-medium ${
                        animation === anim.id ? "bg-white text-black" : "bg-black/25 text-gray-200 hover:bg-black/40"
                      }`}
                    >
                      {anim.label}
                    </button>
                  ))}
                </div>
                {emotes.length > 0 && (
                  <>
                    <h3 className="text-sm font-bold mt-5 mb-2 text-gray-200">Equipped Emotes</h3>
                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                      {emotes.map((emote) => (
                        <button
                          key={emote.id}
                          type="button"
                          onClick={() => setAnimation(emote.id)}
                          className={`rounded-md py-3 px-2 text-sm font-medium truncate ${
                            animation === emote.id ? "bg-white text-black" : "bg-black/25 text-gray-200 hover:bg-black/40"
                          }`}
                        >
                          {emote.label}
                        </button>
                      ))}
                    </div>
                  </>
                )}
                {!model?.emotes?.size && (
                  <p className="text-xs text-gray-400 mt-4">
                    You don&apos;t have any emotes equipped yet.
                  </p>
                )}
              </div>
            )}

            {activeSub?.kind === "skin-tone" && model && (
              <div>
                <p className="text-sm text-gray-300 mb-3">Choose a skin tone for your avatar.</p>
                <div className="grid grid-cols-8 gap-2">
                  {SKIN_TONES.map((tone) => {
                    const current = String(model.outfit.bodyColors?.headColor3 || "").replace("#", "").toUpperCase();
                    const selected = current === tone.slice(1).toUpperCase();
                    return (
                      <button
                        key={tone}
                        type="button"
                        title={tone}
                        onClick={() => applyChange((outfit) => {
                          if (typeof outfit.bodyColors?.setAll === "function" && typeof outfit.bodyColors?.headColor3 === "string") {
                            outfit.bodyColors.setAll(tone.slice(1));
                          }
                        })}
                        style={{ backgroundColor: tone }}
                        className={`aspect-square rounded-md border-2 ${selected ? "border-white" : "border-transparent hover:border-gray-400"}`}
                      />
                    );
                  })}
                </div>
              </div>
            )}

            {activeSub?.kind === "scaling" && model && (
              <div>
                <p className="text-sm text-gray-300 mb-4">Adjust your avatar&apos;s proportions.</p>
                <div className="flex flex-col gap-5">
                  {SCALE_SLIDERS.map((slider) => {
                    const value = Number(model.outfit.scale?.[slider.key] ?? 1);
                    return (
                      <div key={slider.key} className="flex items-center gap-3">
                        <span className="w-24 text-sm text-gray-200">{slider.label}</span>
                        <input
                          type="range"
                          min={slider.min}
                          max={slider.max}
                          step={slider.step}
                          value={value}
                          onChange={(event) => {
                            const next = parseFloat(event.target.value);
                            applyChange((outfit) => {
                              outfit.scale[slider.key] = next;
                            });
                          }}
                          className="flex-1 accent-white"
                        />
                        <span className="w-10 text-right text-xs text-gray-400 tabular-nums">{value.toFixed(2)}</span>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {activeSub && accessoryCategoryTypes && (
              <div>
                <p className="text-sm text-gray-300 mb-3">
                  Accessories you own of this type. Click one to wear or remove it.
                </p>
                {categoryAccessories.length === 0 ? (
                  <div className="h-36 flex flex-col items-center justify-center text-center text-sm text-gray-300">
                    <div className="font-bold text-white">No {activeSub.label.toLowerCase()} accessories yet</div>
                    <div className="mt-1">Accessories you own of this type will show up here.</div>
                  </div>
                ) : (
                  <div className="grid grid-cols-3 sm:grid-cols-4 gap-2.5">
                    {categoryAccessories.map((item) => {
                      const worn = Boolean(model?.outfit?.containsAsset(Number(item.assetId)) && !isPlaceholderAssetId(item.assetId));
                      return (
                        <button
                          key={item.id}
                          type="button"
                          onClick={() => applyChange((outfit) => {
                            const assetId = Number(item.assetId);
                            if (outfit.containsAsset(assetId)) outfit.removeAsset(assetId);
                            else if (item.assetType) outfit.addAsset(assetId, item.assetType, item.name);
                          })}
                          className={`rounded-md overflow-hidden border-2 ${worn ? "border-emerald-400" : "border-transparent hover:border-neutral-400"}`}
                        >
                          <div className="aspect-square bg-neutral-800 flex items-center justify-center overflow-hidden">
                            <ItemThumb item={item} />
                          </div>
                          <div className="px-1 py-1 text-[11px] truncate text-gray-200">{item.name}</div>
                          <div className={`text-[10px] pb-1 font-bold ${worn ? "text-emerald-400" : "text-gray-400"}`}>
                            {worn ? "Wearing" : "Wear"}
                          </div>
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            )}

            {activeSub && clothingKind && (
              <div>
                <p className="text-sm text-gray-300 mb-3">
                  {activeSub.label} you own. Click one to wear or remove it.
                </p>
                {categoryClothing.length === 0 ? (
                  <div className="h-36 flex flex-col items-center justify-center text-center text-sm text-gray-300">
                    <div className="font-bold text-white">No {activeSub.label.toLowerCase()} yet</div>
                    <div className="mt-1">Clothing you own of this type will show up here.</div>
                  </div>
                ) : (
                  <div className="grid grid-cols-3 sm:grid-cols-4 gap-2.5">
                    {categoryClothing.map((item) => {
                      const worn = Boolean(model?.outfit?.containsAsset(Number(item.assetId)) && !isPlaceholderAssetId(item.assetId));
                      return (
                        <button
                          key={item.id}
                          type="button"
                          onClick={() => applyChange((outfit) => {
                            const assetId = Number(item.assetId);
                            if (outfit.containsAsset(assetId)) outfit.removeAsset(assetId);
                            else if (item.assetType) outfit.addAsset(assetId, item.assetType, item.name);
                          })}
                          className={`rounded-md overflow-hidden border-2 ${worn ? "border-emerald-400" : "border-transparent hover:border-neutral-400"}`}
                        >
                          <div className="aspect-square bg-neutral-800 flex items-center justify-center overflow-hidden">
                            <ItemThumb item={item} />
                          </div>
                          <div className="px-1 py-1 text-[11px] truncate text-gray-200">{item.name}</div>
                          <div className={`text-[10px] pb-1 font-bold ${worn ? "text-emerald-400" : "text-gray-400"}`}>
                            {worn ? "Wearing" : "Wear"}
                          </div>
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            )}

            {activeSub?.kind === undefined && activeSub?.taxonomy && !accessoryCategoryTypes && !clothingKind && (
              <div className="h-full flex flex-col items-center justify-center text-center px-6">
                <div className="text-base font-bold text-white">No items yet</div>
                <div className="text-sm text-gray-300 mt-1">
                  Items created for this category will show up here once they are published to Rokio.
                </div>
              </div>
            )}
          </div>

          <div className="border-t border-neutral-600 px-4 py-3 flex items-center gap-3">
            <button
              type="button"
              onClick={handleSave}
              disabled={!model || loading || saving}
              className="bg-[#00b06f] hover:bg-[#009a61] disabled:opacity-50 disabled:cursor-not-allowed text-white font-bold text-sm px-6 py-2 rounded-md"
            >
              {saving ? "Saving…" : "Save"}
            </button>
            <button
              type="button"
              onClick={handleReset}
              disabled={loading || resetting}
              className="bg-neutral-600 hover:bg-neutral-500 disabled:opacity-50 text-white font-medium text-sm px-4 py-2 rounded-md"
            >
              {resetting ? "Resetting…" : "Reset"}
            </button>
            <span className="text-xs text-gray-300 ml-1">
              {saveMessage || (dirty ? "You have unsaved changes" : "")}
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
