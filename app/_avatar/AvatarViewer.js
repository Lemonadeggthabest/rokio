"use client";

import { useEffect, useRef } from "react";
import { ensureAvatarRenderer } from "./avatarRenderer";
import { isRobloxAccessoryAsset } from "@/app/lib/accessory";

// Roblox UGC accessories are drawn as thumbnails over the preview instead of
// being loaded by the renderer (Roblox requires a login for their files), so a
// cloned outfit without them is sent to the 3D renderer.
function toRenderableModel(model) {
  if (!model?.outfit || !Array.isArray(model.outfit.assets)) return model;
  if (!model.outfit.assets.some((asset) => isRobloxAccessoryAsset(asset))) return model;
  if (typeof model.clone !== "function") return model;
  const copy = model.clone();
  for (const asset of [...copy.outfit.assets]) {
    if (isRobloxAccessoryAsset(asset)) copy.outfit.removeAsset(asset.id);
  }
  return copy;
}

// Renders a RoAvatar OutfitModel inside any sized container. Drag to orbit,
// scroll to zoom (OrbitControls are attached to the shared renderer canvas).
export default function AvatarViewer({
  model,
  revision = 0,
  animation = "idle",
  className = "",
  onStatus,
  onOutfitRenderer,
}) {
  const containerRef = useRef(null);
  const outfitRendererRef = useRef(null);
  const statusCallbackRef = useRef(onStatus);
  statusCallbackRef.current = onStatus;
  const rendererCallbackRef = useRef(onOutfitRenderer);
  rendererCallbackRef.current = onOutfitRenderer;

  useEffect(() => {
    if (!model) return undefined;

    let cancelled = false;
    let outfitRenderer;
    let resizeObserver;

    (async () => {
      try {
        const { Authentication, OutfitRenderer, RBXRenderer } = await ensureAvatarRenderer();
        if (cancelled) return;

        const auth = new Authentication();
        outfitRenderer = new OutfitRenderer(auth, toRenderableModel(model));
        // onRenderSuccess fires once every mesh/texture of the rig has compiled.
        outfitRenderer.onRenderSuccess.Connect(() => statusCallbackRef.current?.("rendered"));
        outfitRenderer.onRenderError.Connect(() => statusCallbackRef.current?.("rendered"));
        outfitRendererRef.current = outfitRenderer;
        rendererCallbackRef.current?.(outfitRenderer);
        outfitRenderer.startAnimating();
        outfitRenderer.setMainAnimation(animation);

        const element = RBXRenderer.getRendererElement();
        const container = containerRef.current;
        if (container && element && element.parentElement !== container) {
          container.appendChild(element);
        }

        const applySize = () => {
          if (!container) return;
          const width = container.clientWidth;
          const height = container.clientHeight;
          if (width < 1 || height < 1) return;
          if (RBXRenderer.resolution[0] !== width || RBXRenderer.resolution[1] !== height) {
            RBXRenderer.setRendererSize(width, height);
          }
        };
        applySize();
        resizeObserver = new ResizeObserver(applySize);
        resizeObserver.observe(container);
      } catch (error) {
        if (cancelled) return;
        console.error("RoAvatar renderer failed to start:", error);
        statusCallbackRef.current?.("error", error);
      }
    })();

    return () => {
      cancelled = true;
      resizeObserver?.disconnect();
      try {
        outfitRenderer?.destroy();
      } catch (error) {
        console.warn("Failed to destroy outfit renderer", error);
      }
      outfitRendererRef.current = null;
      rendererCallbackRef.current?.(null);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [model]);

  useEffect(() => {
    if (outfitRendererRef.current && model) {
      outfitRendererRef.current.setOutfitModel(toRenderableModel(model));
    }
  }, [model, revision]);

  useEffect(() => {
    if (outfitRendererRef.current) {
      outfitRendererRef.current.setMainAnimation(animation);
    }
  }, [animation]);

  return <div ref={containerRef} className={className} />;
}
