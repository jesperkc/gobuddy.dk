import type { Map as MaplibreMap } from "maplibre-gl";
import { OPENFREEMAP_STYLE, loadMaplibre } from "@/lib/openFreeMap";

/**
 * Renders small static map pictures with one shared, hidden MapLibre map, so a
 * chat full of proposals doesn't open a WebGL map per message (browsers allow
 * only a handful of WebGL contexts). Snapshots are made one at a time and cached
 * by position, as image URLs.
 */

export const SNAPSHOT_WIDTH = 640;
export const SNAPSHOT_HEIGHT = 112;
const ZOOM = 15;

let renderer: Promise<MaplibreMap> | null = null;
let queue: Promise<unknown> = Promise.resolve();
const cache = new Map<string, Promise<string>>();

function getRenderer(): Promise<MaplibreMap> {
  renderer ??= loadMaplibre().then(async ({ Map }) => {
    const container = document.createElement("div");
    Object.assign(container.style, {
      position: "fixed",
      left: "-10000px",
      top: "0",
      width: `${SNAPSHOT_WIDTH}px`,
      height: `${SNAPSHOT_HEIGHT}px`,
      pointerEvents: "none",
    });
    container.setAttribute("aria-hidden", "true");
    document.body.appendChild(container);
    const map = new Map({
      container,
      style: OPENFREEMAP_STYLE,
      center: [0, 0],
      zoom: ZOOM,
      interactive: false,
      attributionControl: false,
      fadeDuration: 0,
      canvasContextAttributes: { preserveDrawingBuffer: true },
    });
    await map.once("load");
    return map;
  });
  return renderer;
}

async function render(lat: number, lng: number): Promise<string> {
  const map = await getRenderer();
  const idle = map.once("idle");
  map.jumpTo({ center: [lng, lat], zoom: ZOOM });
  map.triggerRepaint();
  await idle;
  const blob = await new Promise<Blob | null>((resolve) => map.getCanvas().toBlob(resolve, "image/png"));
  if (!blob) throw new Error("Map snapshot failed");
  return URL.createObjectURL(blob);
}

/** An image URL of the map centred on the position, at {@link SNAPSHOT_WIDTH}×{@link SNAPSHOT_HEIGHT}. */
export function staticMapSnapshot(lat: number, lng: number): Promise<string> {
  const key = `${lat.toFixed(5)},${lng.toFixed(5)}`;
  let snapshot = cache.get(key);
  if (!snapshot) {
    snapshot = queue.then(() => render(lat, lng));
    queue = snapshot.catch(() => undefined);
    snapshot.catch(() => cache.delete(key));
    cache.set(key, snapshot);
  }
  return snapshot;
}
