"use client";

import { ROBLOX_URL_PATTERN, rbxUrl } from "@/app/lib/rbx";

let loaderPromise = null;

function loadScript(src) {
  return new Promise((resolve, reject) => {
    const existing = document.querySelector(`script[src="${src}"]`);
    if (existing) {
      resolve();
      return;
    }
    const script = document.createElement("script");
    script.src = src;
    script.onload = () => resolve();
    script.onerror = () => reject(new Error(`Failed to load ${src}`));
    document.head.appendChild(script);
  });
}

// Every request the RoAvatar renderer makes goes through this: Roblox hosts are
// routed through our same-origin proxy, local RoAvatar assets load directly.
function rendererFetch(input, init) {
  const url = typeof input === "string" ? input : input?.url ?? String(input);
  if (ROBLOX_URL_PATTERN.test(url)) {
    return fetch(rbxUrl(url), { signal: init?.signal });
  }
  return fetch(input, init);
}

// Loads the RoAvatar renderer (github.com/steinann/RoAvatar-Renderer, GPL-3.0),
// a community remake of the Roblox avatar renderer, and configures it to use
// the RoAvatar asset pack copied into /public/roavatar.
export function ensureAvatarRenderer() {
  if (!loaderPromise) {
    loaderPromise = (async () => {
      await loadScript("/draco_decoder.js");
      const mod = await import("roavatar-renderer");
      const { FLAGS, RBXRenderer } = mod;

      FLAGS.ONLINE_ASSETS = false;
      FLAGS.USE_WORKERS = false;
      FLAGS.AUDIO_ENABLED = false;
      FLAGS.ASSETS_PATH = "/roavatar/rbxasset/";
      FLAGS.RIG_PATH = "/roavatar/";
      FLAGS.FETCH_FUNC = rendererFetch;

      if (!RBXRenderer.renderer) {
        const success = await RBXRenderer.fullSetup(true, true, true);
        if (!success) {
          throw new Error("WebGL could not be initialised for the 3D avatar renderer");
        }
        RBXRenderer.setBackgroundTransparent(true);
      }
      return mod;
    })().catch((error) => {
      loaderPromise = null;
      throw error;
    });
  }
  return loaderPromise;
}
