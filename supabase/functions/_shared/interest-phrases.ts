// Copy of src/lib/interestPhrases.ts for the edge function (functions can't import from src/).
// Keep the two in sync. Used to tell the model which Danish verb to use for each interest.

export const INTEREST_PHRASES: Record<string, { like: string; invite: string }> = {
  badminton: { like: "spille badminton", invite: "spille en kamp badminton" },
  bordtennis: { like: "spille bordtennis", invite: "spille en kamp bordtennis" },
  bowling: { like: "bowle", invite: "bowle en aften" },
  bueskydning: { like: "skyde med bue", invite: "skyde med bue en dag" },
  crossfit: { like: "træne CrossFit", invite: "træne CrossFit sammen en dag" },
  cykling: { like: "cykle", invite: "cykle en tur en dag" },
  dykning: { like: "dykke", invite: "tage en dykkertur en dag" },
  fægtning: { like: "fægte", invite: "fægte en aften" },
  fiskeri: { like: "fiske", invite: "tage på fisketur en dag" },
  fitness: { like: "træne i fitnesscenter", invite: "træne sammen en dag" },
  fodbold: { like: "spille fodbold", invite: "spille en kamp fodbold" },
  golf: { like: "spille golf", invite: "spille en runde golf" },
  gravelcykling: { like: "cykle på grusveje", invite: "cykle en gravel-tur en dag" },
  håndbold: { like: "spille håndbold", invite: "spille en kamp håndbold" },
  hockey: { like: "spille hockey", invite: "spille en kamp hockey" },
  kajakroning: { like: "ro kajak", invite: "ro en tur i kajak en dag" },
  kampsport: { like: "træne kampsport", invite: "træne sammen en dag" },
  kano: { like: "sejle i kano", invite: "sejle en tur i kano en dag" },
  kitesurfing: { like: "kitesurfe", invite: "kitesurfe en dag" },
  klatring: { like: "klatre", invite: "klatre sammen en dag" },
  krolf: { like: "spille krolf", invite: "spille en runde krolf" },
  langrend: { like: "gå på langrend", invite: "gå en langrendstur en dag" },
  løb: { like: "løbe", invite: "løbe en tur en dag" },
  mountainbiking: { like: "køre mountainbike", invite: "køre en mountainbike-tur en dag" },
  "off-piste skiløb": { like: "stå på ski off-piste", invite: "stå på ski sammen en dag" },
  "padel tennis": { like: "spille padel", invite: "spille en kamp padel" },
  petanque: { like: "spille petanque", invite: "spille en runde petanque" },
  ridning: { like: "ride", invite: "ride en tur en dag" },
  roning: { like: "ro", invite: "ro en tur en dag" },
  rulleskøjteløb: { like: "køre på rulleskøjter", invite: "køre en tur på rulleskøjter en dag" },
  sejlads: { like: "sejle", invite: "sejle en tur en dag" },
  skateboarding: { like: "stå på skateboard", invite: "skate sammen en dag" },
  skiløb: { like: "stå på ski", invite: "stå på ski sammen en dag" },
  skøjteløb: { like: "løbe på skøjter", invite: "løbe en tur på skøjter en dag" },
  snowboard: { like: "stå på snowboard", invite: "stå på snowboard sammen en dag" },
  squash: { like: "spille squash", invite: "spille en kamp squash" },
  "stand up paddle": { like: "stå på SUP", invite: "tage en tur på SUP en dag" },
  styrketræning: { like: "styrketræne", invite: "træne sammen en dag" },
  surfing: { like: "surfe", invite: "surfe sammen en dag" },
  svømning: { like: "svømme", invite: "svømme en tur en dag" },
  tennis: { like: "spille tennis", invite: "spille en kamp tennis" },
  triatlon: { like: "træne til triatlon", invite: "træne sammen en dag" },
  vandring: { like: "vandre", invite: "vandre en tur en dag" },
  windsurfing: { like: "windsurfe", invite: "windsurfe sammen en dag" },
  yoga: { like: "lave yoga", invite: "lave yoga sammen en dag" },
};

/**
 * Interests that mean nearly the same in a bio, mapped to one shared group, so a
 * text never says "styrketræne og træne i fitnesscenter". Only the first of a group is used.
 */
export const OVERLAPPING_INTERESTS: Record<string, string> = {
  fitness: "gym",
  styrketræning: "gym",
  crossfit: "gym",
  cykling: "cykel",
  gravelcykling: "cykel",
  skiløb: "ski",
  "off-piste skiløb": "ski",
};

/** Lowercase interest names with near-duplicates removed, keeping the first of each group. */
export function withoutOverlaps(names: string[]): string[] {
  const seen = new Set<string>();
  return names.filter((name) => {
    const key = OVERLAPPING_INTERESTS[name.toLowerCase()] ?? name.toLowerCase();
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}
