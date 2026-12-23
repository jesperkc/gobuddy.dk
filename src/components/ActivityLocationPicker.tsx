import { Loader2, MapPin, Search } from "lucide-react";
import { useRef, useState, useCallback, useEffect } from "react";
import { MapContainer, useMap } from "react-leaflet";
import { OpenFreeMapLayer } from "./OpenFreeMapLayer";
import { InputWithIcon } from "./ui/input-width-icon";
import { shortPlaceName } from "@/lib/places";
import { autocomplete, reverseGeocode, type GeoapifyResult } from "@/lib/geoapify";
import { GeoapifyCredit } from "./GeoapifyCredit";

interface SearchResult {
  display_name: string;
  /** The feature's own name (park, lake, café), empty for plain addresses. */
  name?: string;
  lat: number;
  lon: number;
  address: { road?: string; house_number?: string };
}

function toSearchResult(result: GeoapifyResult): SearchResult {
  return {
    display_name: result.formatted ?? "",
    // For a plain street result the name repeats the street, without the house number.
    name: result.name === result.street ? undefined : result.name,
    lat: result.lat,
    lon: result.lon,
    address: { road: result.street, house_number: result.housenumber },
  };
}

interface ActivityLocationPickerProps {
  coordinates: { lat: number; lng: number } | undefined;
  placeName: string;
  setPlaceName: (name: string) => void;
  setCoordinates: (coords: { lat: number; lng: number }) => void;
  /** Shown above the map. */
  hint?: string;
}

function MapController({
  coords,
  onDragEnd,
}: {
  coords: { lat: number; lng: number };
  onDragEnd: (center: { lat: number; lng: number }) => void;
}) {
  const map = useMap();
  const callbackRef = useRef(onDragEnd);
  callbackRef.current = onDragEnd;
  const programmaticMove = useRef(false);
  const prevCoords = useRef(coords);

  // Update map center when coords change from outside (search select)
  useEffect(() => {
    if (prevCoords.current.lat !== coords.lat || prevCoords.current.lng !== coords.lng) {
      prevCoords.current = coords;
      programmaticMove.current = true;
      map.setView(coords, 13);
    }
  }, [coords, map]);

  // Listen for user drag
  useEffect(() => {
    const handler = () => {
      if (programmaticMove.current) {
        programmaticMove.current = false;
        return;
      }
      const center = map.getCenter();
      callbackRef.current({ lat: center.lat, lng: center.lng });
    };
    map.on("moveend", handler);
    return () => { map.off("moveend", handler); };
  }, [map]);

  return null;
}

export function ActivityLocationPicker({
  coordinates,
  placeName,
  setPlaceName,
  setCoordinates,
  hint = "Flyt kortet, så nålen står præcis hvor I mødes.",
}: ActivityLocationPickerProps) {
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [searchResults, setSearchResults] = useState<SearchResult[]>([]);
  const [isSearching, setIsSearching] = useState(false);
  const [isReversing, setIsReversing] = useState(false);
  // The full address of the picked place, shown under the field so a short name like "Søerne" stays unambiguous.
  const [addressHint, setAddressHint] = useState<string | null>(null);
  const debounceRef = useRef<ReturnType<typeof setTimeout>>();
  const reverseDebounceRef = useRef<ReturnType<typeof setTimeout>>();


  const handleSearch = async (query: string) => {
    if (query.length < 2) {
      setSearchResults([]);
      return;
    }
    setIsSearching(true);
    try {
      const found = await autocomplete(query, { bias: "countrycode:dk", limit: "5" });
      setSearchResults(found.filter((result) => result.formatted).map(toSearchResult));
      setShowSuggestions(true);
    } catch (error) {
      console.error("Search error:", error);
    } finally {
      setIsSearching(false);
    }
  };

  const nameFromPosition = useCallback(async (lat: number, lng: number) => {
    setIsReversing(true);
    try {
      const found = await reverseGeocode(lat, lng);
      if (found?.formatted) {
        setPlaceName(shortPlaceName(toSearchResult(found)));
        setAddressHint(found.formatted);
      }
    } catch (error) {
      console.error("Reverse geocode error:", error);
    } finally {
      setIsReversing(false);
    }
  }, [setPlaceName]);

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value;
    setPlaceName(value);
    setAddressHint(null);
    setShowSuggestions(true);
    clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(() => handleSearch(value), 300);
  };

  const handleSelect = (result: SearchResult) => {
    setPlaceName(shortPlaceName(result));
    setAddressHint(result.display_name);
    setCoordinates({ lat: result.lat, lng: result.lon });
    setShowSuggestions(false);
    setSearchResults([]);
  };

  // Moving the map only fine-tunes the pin: a chosen name like "Søerne" still describes it.
  // Look the spot up only when there is no name yet.
  const placeNameRef = useRef(placeName);
  placeNameRef.current = placeName;
  const handleDragEnd = useCallback((center: { lat: number; lng: number }) => {
    setCoordinates(center);
    clearTimeout(reverseDebounceRef.current);
    if (placeNameRef.current.trim()) return;
    reverseDebounceRef.current = setTimeout(() => nameFromPosition(center.lat, center.lng), 500);
  }, [setCoordinates, nameFromPosition]);

  return (
    <div className="space-y-3 min-w-0">
      <div className="relative">
        <InputWithIcon
          type="text"
          value={placeName}
          onChange={handleInputChange}
          onFocus={() => {
            if (searchResults.length > 0) setShowSuggestions(true);
          }}
          onKeyDown={(e) => { if (e.key === "Enter") e.preventDefault(); }}
          placeholder="Søg efter sted, f.eks. Fælledparken"
          autoComplete="off"
          icon={<Search />}
        />
        {(isSearching || isReversing) && (
          <Loader2 className="absolute right-3 top-1/2 -translate-y-1/2 w-5 h-5 animate-spin text-ink-muted" />
        )}

        {showSuggestions && searchResults.length > 0 && (
          <div className="absolute z-[1000] w-full mt-1 bg-white rounded-none border border-rule max-h-60 overflow-auto">
            {searchResults.map((result, index) => (
              <button
                key={index}
                type="button"
                onClick={() => handleSelect(result)}
                className="w-full text-left px-4 py-2 hover:bg-fog focus:bg-fog focus:outline-hidden"
              >
                <div className="flex items-center gap-2">
                  <MapPin size={16} className="text-ink-muted shrink-0" />
                  <span className="min-w-0">
                    <span className="block truncate font-medium text-ink">{shortPlaceName(result)}</span>
                    <span className="block truncate text-xs text-ink-muted">{result.display_name}</span>
                  </span>
                </div>
              </button>
            ))}
            <GeoapifyCredit className="px-4 py-2 border-t border-rule" />
          </div>
        )}
      </div>

      {addressHint && <p className="text-xs text-ink-muted line-clamp-2 break-words -mt-1">{addressHint}</p>}

      {coordinates && (
        <p className="text-xs text-ink-muted">{hint}</p>
      )}
      {coordinates && (
        <div className="relative h-[250px] w-full rounded-none overflow-hidden border border-rule">
          {/* Fixed center marker */}
          <div className="absolute inset-0 flex items-center justify-center pointer-events-none z-[500]">
            <img src="/location-icon.svg" alt="" className="w-16 h-16" />
          </div>
          <MapContainer center={coordinates} zoom={13} className="h-full w-full">
            <OpenFreeMapLayer />
            <MapController coords={coordinates} onDragEnd={handleDragEnd} />
          </MapContainer>
        </div>
      )}
    </div>
  );
}
