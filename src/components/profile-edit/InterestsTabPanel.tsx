import { Ban } from "lucide-react";
import { InterestsPicker } from "@/components/InterestsPicker";
import { NonInterestsPicker } from "@/components/NonInterestsPicker";
import { FavouriteTeamsPicker } from "@/components/FavouriteTeamsPicker";
import type { FavouriteCountry, FavouriteTeam } from "@/lib/favouriteTeams";
import { SaveButton } from "./SaveButton";

interface InterestsTabPanelProps {
  selectedInterestsWithDescriptions: Record<string, string>;
  toggleInterest: (id: string) => void;
  removeInterest: (id: string) => void;
  updateInterestDescription: (id: string, desc: string) => void;
  onSave: () => void;
  saving: boolean;
  showNonInterests?: boolean;
  selectedNonInterests?: Set<string>;
  toggleNonInterest?: (id: string) => void;
  /** "Mine hold" is shown when these are given. */
  favouriteTeamIds?: Set<number>;
  toggleFavouriteTeam?: (team: FavouriteTeam) => void;
  /** By countryKey. */
  favouriteCountries?: Set<string>;
  toggleFavouriteCountry?: (country: FavouriteCountry) => void;
}

export function InterestsTabPanel({
  selectedInterestsWithDescriptions,
  toggleInterest,
  removeInterest,
  updateInterestDescription,
  onSave,
  saving,
  showNonInterests = false,
  selectedNonInterests,
  toggleNonInterest,
  favouriteTeamIds,
  toggleFavouriteTeam,
  favouriteCountries,
  toggleFavouriteCountry,
}: InterestsTabPanelProps) {
  return (
    <div>
      <h2 className="text-2xl font-bold mb-6">Interesser</h2>
      <p className="text-gray-600 mb-6">Vælg dine interesser</p>

      <InterestsPicker
        selectedInterestsWithDescriptions={selectedInterestsWithDescriptions}
        toggleInterest={toggleInterest}
        removeInterest={removeInterest}
        updateInterestDescription={updateInterestDescription}
        disabledInterestIds={showNonInterests ? selectedNonInterests : undefined}
      />

      {favouriteTeamIds && toggleFavouriteTeam && favouriteCountries && toggleFavouriteCountry && (
        <div className="border-t border-gray-200 mt-8 pt-8">
          <h2 className="text-2xl font-bold mb-2">Mine hold</h2>
          <p className="text-gray-600 mb-6">
            Hvilke hold holder du med i Superligaen og på landsholdene? Deres kampe bliver vist først og markeret med "Dit
            hold", og holdene vises på din profil.
          </p>
          <FavouriteTeamsPicker
            selectedTeams={favouriteTeamIds}
            onToggleTeam={toggleFavouriteTeam}
            selectedCountries={favouriteCountries}
            onToggleCountry={toggleFavouriteCountry}
          />
        </div>
      )}

      {showNonInterests && selectedNonInterests && toggleNonInterest && (
        <div className="border-t border-gray-200 mt-8 pt-8">
          <h2 className="text-2xl font-bold mb-2 flex items-center gap-2">
            <Ban className="w-6 h-6 text-red-500" />
            Ikke-interesser
          </h2>
          <p className="text-gray-600 mb-6">
            Vælg de ting du <strong>ikke</strong> er interesseret i — det
            hjælper med at finde bedre matches
          </p>

          <NonInterestsPicker
            selectedNonInterests={selectedNonInterests}
            toggleNonInterest={toggleNonInterest}
            disabledInterestIds={
              new Set(Object.keys(selectedInterestsWithDescriptions))
            }
          />
        </div>
      )}

      <div className="mt-8">
        <SaveButton onClick={onSave} saving={saving} />
      </div>
    </div>
  );
}
