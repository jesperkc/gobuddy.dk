import { useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { BIO_MAX_LENGTH } from "@/components/BioForm";
import { SuggestBioButton } from "@/components/SuggestBioButton";
import { useSuggestBio } from "@/lib/useSuggestBio";
import { MAX_AGE, MIN_AGE } from "@/lib/age";

export interface AboutValues {
  firstName: string;
  /** As typed, so a half-typed number isn't lost. */
  age: string;
  bio: string;
}

/** What's wrong with the values, by field. Empty when they can be saved. */
export function validateAbout(values: AboutValues): Partial<Record<keyof AboutValues, string>> {
  const errors: Partial<Record<keyof AboutValues, string>> = {};
  if (!values.firstName.trim()) errors.firstName = "Indtast venligst et navn";
  const age = Number(values.age);
  if (!values.age.trim()) errors.age = "Indtast venligst din alder";
  else if (!Number.isInteger(age) || age > MAX_AGE) errors.age = "Indtast en gyldig alder";
  else if (age < MIN_AGE) errors.age = `Du skal være mindst ${MIN_AGE} år for at bruge GoBuddy`;
  return errors;
}

interface AboutSectionProps {
  values: AboutValues;
  onChange: (values: AboutValues) => void;
  /** Shown after a save was tried. */
  errors: Partial<Record<keyof AboutValues, string>>;
  /** The avatar editor, which saves on its own. */
  avatar?: React.ReactNode;
}

/** Name, age and bio: the "Om dig" tab (issue 37). Saved with the page's one save button. */
export function AboutSection({ values, onChange, errors, avatar }: AboutSectionProps) {
  const set = (patch: Partial<AboutValues>) => onChange({ ...values, ...patch });

  // Suggest a bio on click only (issue 39). The suggestion fills the form; the save bar saves it.
  const { loading, generate } = useSuggestBio();
  /** The last suggestion put in the field, so asking for a new one doesn't need a confirm. */
  const [lastSuggestion, setLastSuggestion] = useState<string | null>(null);
  const [confirmOpen, setConfirmOpen] = useState(false);
  // The request takes a few seconds; apply the result to the values as they are by then.
  const latest = useRef(values);
  latest.current = values;

  const fillSuggestion = async () => {
    setConfirmOpen(false);
    const bio = await generate(true, lastSuggestion !== null);
    if (bio === null) return;
    const text = bio.slice(0, BIO_MAX_LENGTH);
    setLastSuggestion(text);
    onChange({ ...latest.current, bio: text });
  };

  const onSuggest = () => {
    const current = values.bio.trim();
    // Ask before replacing anything the user wrote or saved; a previous suggestion can go freely.
    if (current && values.bio !== lastSuggestion) setConfirmOpen(true);
    else fillSuggestion();
  };
  return (
    <div className="space-y-8">
      {avatar}
      <div className="grid grid-cols-3 gap-4">
        <div className="col-span-2 space-y-2">
          <Label htmlFor="profile-first-name">Navn</Label>
          <Input
            id="profile-first-name"
            value={values.firstName}
            onChange={(e) => set({ firstName: e.target.value })}
            autoComplete="given-name"
            aria-invalid={!!errors.firstName}
            aria-describedby={errors.firstName ? "profile-first-name-error" : undefined}
          />
          {errors.firstName && (
            <p id="profile-first-name-error" className="text-sm text-red-700">
              {errors.firstName}
            </p>
          )}
        </div>
        <div className="space-y-2">
          <Label htmlFor="profile-age">Alder</Label>
          <Input
            id="profile-age"
            type="number"
            inputMode="numeric"
            min={MIN_AGE}
            max={MAX_AGE}
            value={values.age}
            onChange={(e) => set({ age: e.target.value })}
            aria-invalid={!!errors.age}
            aria-describedby={errors.age ? "profile-age-error" : undefined}
          />
        </div>
        {errors.age && (
          <p id="profile-age-error" className="col-span-3 -mt-2 text-sm text-red-700">
            {errors.age}
          </p>
        )}
      </div>
      <div>
        <Label htmlFor="profile-bio" className="block text-sm font-medium text-gray-700 mb-2">
          Fortæl lidt om dig selv
        </Label>
        <Textarea
          id="profile-bio"
          value={values.bio}
          onChange={(e) => set({ bio: e.target.value })}
          rows={5}
          maxLength={BIO_MAX_LENGTH}
          className="resize-none text-base"
        />
        <div className="mt-2 flex items-start justify-between gap-4">
          <SuggestBioButton loading={loading} suggested={lastSuggestion !== null} onClick={onSuggest} size="sm" />
          <div className="mt-1 text-xs text-gray-500 tabular-nums" aria-hidden="true">
            {values.bio.length}/{BIO_MAX_LENGTH}
          </div>
        </div>
      </div>
      <Dialog open={confirmOpen} onOpenChange={setConfirmOpen}>
        <DialogContent className="sm:max-w-sm">
          <DialogHeader>
            <DialogTitle>Erstat din tekst?</DialogTitle>
            <DialogDescription>
              Forslaget erstatter det, der står i feltet nu. Intet bliver gemt, før du trykker på Gem ændringer.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setConfirmOpen(false)}>
              Behold min tekst
            </Button>
            <Button onClick={fillSuggestion}>Erstat</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
