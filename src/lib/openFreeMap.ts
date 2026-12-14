import workerUrl from "maplibre-gl/dist/maplibre-gl-worker.mjs?url";

/**
 * Map tiles come from OpenFreeMap (https://openfreemap.org): free OpenStreetMap
 * vector tiles with no API key, account or usage limit. They are drawn with
 * MapLibre GL, inside Leaflet via @maplibre/maplibre-gl-leaflet.
 */
export const OPENFREEMAP_STYLE = "https://tiles.openfreemap.org/styles/positron";
/** For pages that follow the system dark mode. */
export const OPENFREEMAP_DARK_STYLE = "https://tiles.openfreemap.org/styles/dark";

let maplibre: Promise<typeof import("maplibre-gl")> | null = null;

/**
 * Loads MapLibre on first use and points it at its worker. MapLibre looks for the
 * worker next to its own file, but Vite renames and bundles that file, so without
 * this the worker URL 404s (the SPA fallback serves index.html) and no tiles draw.
 */
export function loadMaplibre() {
  maplibre ??= import("maplibre-gl").then((module) => {
    module.setWorkerUrl(new URL(workerUrl, window.location.href).href);
    return module;
  });
  return maplibre;
}
