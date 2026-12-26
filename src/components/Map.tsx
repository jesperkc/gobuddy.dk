import { MapContainer, Marker, useMap, useMapEvents } from "react-leaflet";
import { OpenFreeMapLayer } from "./OpenFreeMapLayer";
import L from "leaflet";
import { useEffect } from "react";

// Custom marker icon
const customIcon = new L.Icon({
  iconUrl: "/location-icon.svg",
  iconSize: [128, 128],
  iconAnchor: [64, 64],
  // popupAnchor: [1, -34],
  // shadowUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png",
  // shadowSize: [41, 41],
});

function MapUpdater({
  coords,
  emptyView,
  view,
}: {
  view?: { center: { lat: number; lng: number }; zoom: number };
  emptyView: { center: { lat: number; lng: number }; zoom: number };
  coords?: {
    lat: number;
    lng: number;
  };
}) {
  const map = useMap();
  useEffect(() => {
    if (!coords) {
      map.setView(emptyView.center, emptyView.zoom);
    } else if (view) {
      map.setView(view.center, view.zoom);
    } else {
      map.setView(coords, 13);
    }
  }, [coords, map, emptyView, view]);
  return null;
}

function ClickHandler({ onClick }: { onClick: (coords: { lat: number; lng: number }) => void }) {
  useMapEvents({
    click: (e) => onClick({ lat: e.latlng.lat, lng: e.latlng.lng }),
  });
  return null;
}

const WORLD = { center: { lat: 40, lng: 0 }, zoom: 1 };

export const Map = ({
  coords,
  onClick,
  icon = customIcon,
  styleUrl,
  emptyView = WORLD,
  view,
}: {
  icon?: L.Icon | L.DivIcon;
  styleUrl?: string;
  /** What to show before there are coordinates. Pass a stable object. */
  emptyView?: typeof WORLD;
  coords?: {
    lat: number;
    lng: number;
  };
  /** A fixed view to show the marker in, instead of street level around it. Pass a stable object. */
  view?: typeof WORLD;
  /** When set, clicking the map reports the clicked position. */
  onClick?: (coords: { lat: number; lng: number }) => void;
}) => {
  return (
    <MapContainer center={coords} zoom={1} className="h-full w-full">
      <OpenFreeMapLayer styleUrl={styleUrl} />
      {coords && coords.lng !== 0 && <Marker position={coords} icon={icon} />}
      <MapUpdater coords={coords} emptyView={emptyView} view={view} />
      {onClick && <ClickHandler onClick={onClick} />}
    </MapContainer>
  );
};
