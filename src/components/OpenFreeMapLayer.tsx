import { useEffect } from "react";
import { useMap } from "react-leaflet";
import type L from "leaflet";
import { OPENFREEMAP_STYLE, loadMaplibre } from "@/lib/openFreeMap";

/**
 * Leaflet layer that draws OpenFreeMap's vector tiles with MapLibre GL. Drop-in
 * replacement for a raster <TileLayer>; the attribution comes from the style.
 * MapLibre is loaded on first use, so it stays out of the main bundle.
 */
export function OpenFreeMapLayer({ styleUrl = OPENFREEMAP_STYLE }: { styleUrl?: string }) {
  const map = useMap();
  useEffect(() => {
    let layer: L.Layer | undefined;
    let cancelled = false;
    loadMaplibre()
      .then(() => import("@maplibre/maplibre-gl-leaflet"))
      .then(({ maplibreGL }) => {
        if (!cancelled) layer = maplibreGL({ style: styleUrl }).addTo(map);
      });
    return () => {
      cancelled = true;
      layer?.remove();
    };
  }, [map, styleUrl]);
  return null;
}
