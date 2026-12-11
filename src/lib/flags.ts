// Flags from the MIT-licensed flag-icons package, served by us. This module is a
// list of some 270 file names, so load it on demand: import("@/lib/flags").
const files = import.meta.glob<string>("/node_modules/flag-icons/flags/4x3/*.svg", {
  eager: true,
  query: "?url&no-inline",
  import: "default",
});

/** Image URL of a country's flag, e.g. "DK" or "GB-SCT". Null when we don't have it. */
export const flagUrl = (countryCode: string): string | null =>
  files[`/node_modules/flag-icons/flags/4x3/${countryCode.toLowerCase()}.svg`] ?? null;
