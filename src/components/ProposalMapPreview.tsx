import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";
import { SNAPSHOT_HEIGHT, staticMapSnapshot } from "@/lib/staticMapSnapshot";

/**
 * A static, non-interactive map strip with the meeting point's pin centred. The
 * map is a picture from a shared renderer, so a chat full of proposals doesn't
 * mount a map per message.
 */
export function StaticPinMap({ lat, lng }: { lat: number; lng: number }) {
  const [src, setSrc] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    staticMapSnapshot(lat, lng)
      .then((url) => {
        if (!cancelled) setSrc(url);
      })
      .catch(() => {
        // Leave the grey strip with the pin if the map can't be drawn.
      });
    return () => {
      cancelled = true;
    };
  }, [lat, lng]);

  return (
    <div className="relative w-full overflow-hidden bg-gray-100" style={{ height: SNAPSHOT_HEIGHT }} aria-hidden>
      {src && <img src={src} alt="" className="absolute inset-0 h-full w-full object-cover" draggable={false} />}
      <img src="/location-icon.svg" alt="" className="absolute left-1/2 top-1/2 w-12 h-12 -translate-x-1/2 -translate-y-1/2" />
      <span className="absolute bottom-0 right-0 bg-white/70 px-1 text-[9px] leading-tight text-gray-600">© OpenStreetMap</span>
    </div>
  );
}

/** Loads the proposal's pin by event slug and shows it, or nothing while loading or if it's gone. */
export function ProposalMapPreview({ slug }: { slug: string }) {
  const [coords, setCoords] = useState<{ lat: number; lng: number } | null>(null);

  useEffect(() => {
    let cancelled = false;
    supabase
      .from("events")
      .select("latitude, longitude")
      .eq("slug", slug)
      .maybeSingle()
      .then(({ data }) => {
        if (!cancelled && data?.latitude != null && data?.longitude != null) setCoords({ lat: data.latitude, lng: data.longitude });
      });
    return () => {
      cancelled = true;
    };
  }, [slug]);

  return coords ? <StaticPinMap lat={coords.lat} lng={coords.lng} /> : null;
}
