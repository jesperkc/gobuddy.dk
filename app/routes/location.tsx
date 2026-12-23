import { createFileRoute } from "@tanstack/react-router";
import { useNavigate } from "@tanstack/react-router";
import L from "leaflet";
import { SignupLayout } from "@/components/signup/SignupLayout";
import photo from "@/assets/landing/hikers.webp";
import { OPENFREEMAP_DARK_STYLE, OPENFREEMAP_STYLE } from "@/lib/openFreeMap";
import { useOnboardingStore } from "../../src/store/onboarding";
import { useRef, useState, useSyncExternalStore } from "react";
import { Map } from "../../src/components/Map";
import { safeGeolocation, safeSetTimeout, safeClearTimeout, ClientOnly, useClientEffect } from "../../src/lib/ssr-utils";
import { UnauthedRoute } from "@/components/UnauthedRoute";
import { track } from "@/lib/track";
import { placeName, searchPlaces, type SearchResult } from "@/lib/placeSearch";
import { reverseGeocode } from "@/lib/geoapify";
import { GeoapifyCredit } from "@/components/GeoapifyCredit";

const DENMARK = { center: { lat: 56.1, lng: 10.5 }, zoom: 5 };

// A dot with a dashed ring: "around here" rather than an exact address.
const marker = L.divIcon({
  className: "su-marker",
  iconSize: [128, 128],
  iconAnchor: [64, 64],
  html: '<svg width="128" height="128" viewBox="0 0 128 128" aria-hidden="true"><circle cx="64" cy="64" r="58" fill="none" stroke="currentColor" stroke-width="2" stroke-dasharray="4 7" stroke-linecap="round"/><circle cx="64" cy="64" r="7" fill="currentColor"/></svg>',
});

function usePrefersDark() {
  return useSyncExternalStore(
    (onChange) => {
      const query = window.matchMedia("(prefers-color-scheme: dark)");
      query.addEventListener("change", onChange);
      return () => query.removeEventListener("change", onChange);
    },
    () => window.matchMedia("(prefers-color-scheme: dark)").matches,
    () => false,
  );
}

function Location() {
  const navigate = useNavigate();
  const { address, setAddress, setCoordinates, coordinates } = useOnboardingStore();
  const dark = usePrefersDark();
  const [isLocating, setIsLocating] = useState(false);
  const [locationError, setLocationError] = useState("");
  const [searchQuery, setSearchQuery] = useState("");
  const [searchResults, setSearchResults] = useState<SearchResult[]>([]);
  const [isSearching, setIsSearching] = useState(false);
  const searchTimeoutRef = useRef<number>();
  const [showSuggestions, setShowSuggestions] = useState(false);

  useClientEffect(() => {
    track("location_viewed");
  }, []);

  const handleGeolocation = () => {
    setIsLocating(true);
    setLocationError("");

    safeGeolocation.getCurrentPosition(
      (position) => {
        const { latitude, longitude } = position.coords;
        setCoordinates({ lat: latitude, lng: longitude });
        getAddress({ lat: latitude, lng: longitude }).catch((error) => console.error("Reverse geocoding error:", error));
        setIsLocating(false);
      },
      (error) => {
        console.error("Error getting location:", error);
        setLocationError("Vi kunne ikke finde din placering. Prøv igen, eller søg efter din by herunder.");
        setIsLocating(false);
      },
    );
  };

  const handleSearch = async (query: string) => {
    if (query.length < 2) {
      setSearchResults([]);
      return;
    }

    setIsSearching(true);
    try {
      setSearchResults(await searchPlaces(query));
    } catch (error) {
      console.error("Search error:", error);
    } finally {
      setIsSearching(false);
    }
  };

  const getAddress = async (location: { lat: number; lng: number }) => {
    const found = await reverseGeocode(location.lat, location.lng);
    if (!found) return;
    const cityName = placeName(found);
    setAddress({
      postcode: found.postcode ?? "",
      city: cityName,
      country: found.country ?? "",
      country_code: found.country_code ?? "",
    });
    setSearchQuery(cityName);
  };

  const handleSearchInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value;
    setSearchQuery(value);
    setShowSuggestions(true);

    if (searchTimeoutRef.current) {
      safeClearTimeout(searchTimeoutRef.current);
    }

    searchTimeoutRef.current = safeSetTimeout(() => {
      handleSearch(value);
    }, 300);
  };

  const handleLocationSelect = (result: SearchResult) => {
    const cityName = placeName(result.address, result.name);
    setAddress({
      postcode: result.address.postcode ?? "",
      city: cityName,
      country: result.address.country ?? "",
      country_code: result.address.country_code ?? "",
    });
    setSearchQuery(cityName);
    setCoordinates({
      lat: parseFloat(result.lat),
      lng: parseFloat(result.lon),
    });
    setShowSuggestions(false);
    setSearchResults([]);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (coordinates) navigate({ to: "/signup" });
  };

  return (
    <SignupLayout
      step={2}
      photo={photo}
      actions={
        <>
          <button type="button" className="su-text-button" onClick={() => navigate({ to: "/interests" })}>
            Tilbage
          </button>
          <button type="submit" form="location-form" className="su-pill" disabled={!coordinates}>
            Videre
          </button>
        </>
      }
    >
      <h1 className="su-title leading-none">Hvor bor du?</h1>
      <p className="su-muted">Så vi kan vise dig folk i nærheden.</p>

      <div className="su-map">
        <ClientOnly fallback={null}>
          <Map
            coords={coordinates}
            icon={marker}
            styleUrl={dark ? OPENFREEMAP_DARK_STYLE : OPENFREEMAP_STYLE}
            emptyView={DENMARK}
          />
        </ClientOnly>
        {coordinates && address.city && <div className="su-city">{address.city}</div>}
      </div>

      <button type="button" className="su-pill-outline" onClick={handleGeolocation} disabled={isLocating}>
        {isLocating ? "Henter placering…" : "Brug min placering"}
      </button>
      {locationError && (
        <p className="su-error" role="alert">
          {locationError}
        </p>
      )}

      <form id="location-form" onSubmit={handleSubmit} className="su-field search-container">
        <label htmlFor="city">Eller søg efter din by</label>
        <input
          id="city"
          type="text"
          className="su-input"
          value={searchQuery}
          onChange={handleSearchInputChange}
          onFocus={() => setShowSuggestions(true)}
          placeholder="F.eks. Aarhus"
          autoComplete="off"
        />
        {isSearching && (
          <span className="su-muted su-small" role="status">
            Søger…
          </span>
        )}
        {showSuggestions && searchResults.length > 0 && (
          <div className="su-suggestions">
            {searchResults.map((result) => (
              <button key={placeName(result.address, result.name)} type="button" onClick={() => handleLocationSelect(result)}>
                {placeName(result.address, result.name)}
              </button>
            ))}
            <GeoapifyCredit className="px-4 py-2" />
          </div>
        )}
      </form>
    </SignupLayout>
  );
}

function UnauthedPage() {
  return (
    <UnauthedRoute>
      <Location />
    </UnauthedRoute>
  );
}

export const Route = createFileRoute("/location")({
  component: UnauthedPage,
});
