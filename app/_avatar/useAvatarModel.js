"use client";

import { useCallback, useEffect, useState } from "react";
import { ensureAvatarRenderer } from "./avatarRenderer";
import { BLANK_ASSET_ID, isPlaceholderAssetId, STRIP_DEFAULT_TYPES } from "@/app/lib/avatarPlaceholder";

// The stock account model used as Rokio's default avatar still wears Roblox
// branded items; they are stripped so the default avatar is brand-neutral.
const BRANDED_DEFAULT_ASSET_IDS = [607702162, 607785314];
const DEFAULT_MODEL_USER_ID = 1;

function isWearableExtra(typeName) {
  if (!typeName) return false;
  if (STRIP_DEFAULT_TYPES.has(typeName)) return true;
  if (typeName.endsWith("Accessory")) return true;
  return false;
}

// Players start with an empty avatar: remove the default clothes/accessories
// and add a hidden blank pants asset so the renderer never injects its own
// default outfit when the player wears nothing.
function stripToEmptyLook(outfit) {
  if (!outfit || !Array.isArray(outfit.assets)) return;
  for (const asset of [...outfit.assets]) {
    const typeName = asset.assetType?.name;
    if (isWearableExtra(typeName) && !isPlaceholderAssetId(asset.id)) {
      outfit.removeAsset(asset.id);
    }
  }
  ensureBlankPants(outfit);
}

function ensureBlankPants(outfit) {
  if (!outfit) return;
  if (!outfit.containsAssetType("Pants")) {
    outfit.addAsset(BLANK_ASSET_ID, "Pants", "Blank Pants");
  }
}

// Loads an OutfitModel (RoAvatar's representation of an avatar). A saved
// outfit stored on the Rokio account wins; otherwise the default Rokio avatar
// is used, with nothing worn.
export function useAvatarModel({ savedOutfit = null } = {}) {
  const [state, setState] = useState({ model: null, error: null, loading: true });
  const [restoreToken, setRestoreToken] = useState(0);
  const savedKey = savedOutfit ? JSON.stringify(savedOutfit) : "";

  useEffect(() => {
    let cancelled = false;
    setState((previous) => ({ ...previous, loading: true, error: null }));

    (async () => {
      try {
        const mod = await ensureAvatarRenderer();
        if (cancelled) return;

        let model = null;
        if (savedKey) {
          try {
            model = new mod.OutfitModel().fromJson(JSON.parse(savedKey));
          } catch (error) {
            console.warn("Ignoring unreadable saved outfit", error);
          }
        }

        if (!model) {
          const result = await mod.API.Avatar.GetUserAvatarModel(DEFAULT_MODEL_USER_ID);
          if (!(result instanceof mod.OutfitModel)) {
            throw new Error("Could not load the avatar model");
          }
          if (typeof result.outfit.removeAsset === "function") {
            for (const assetId of BRANDED_DEFAULT_ASSET_IDS) {
              result.outfit.removeAsset(assetId);
            }
          }
          model = result;
          stripToEmptyLook(model.outfit);
        } else {
          ensureBlankPants(model.outfit);
        }

        if (!cancelled) setState({ model, error: null, loading: false });
      } catch (error) {
        if (!cancelled) {
          setState({ model: null, error: error?.message || String(error), loading: false });
        }
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [savedKey, restoreToken]);

  const reload = useCallback(() => setRestoreToken((token) => token + 1), []);

  return { ...state, reload };
}
