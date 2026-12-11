/** Local date (YYYY-MM-DD), `daysAgo` days before today. */
export const dateLocal = (daysAgo = 0) => {
  const d = new Date();
  d.setDate(d.getDate() - daysAgo);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
};

/** Noon local time, so the stored timestamp stays on the chosen day in any timezone. */
export const toActivityTimestamp = (date?: string) => (date ? new Date(`${date}T12:00:00`).toISOString() : undefined);

/**
 * The instant a Danish wall-clock time refers to, whatever timezone the browser is in.
 * danishTimeToIso("2027-07-01", "20:00") → "2027-07-01T18:00:00.000Z"
 */
export function danishTimeToIso(date: string, time: string): string {
  const asUtc = new Date(`${date}T${time}:00Z`);
  const offsetAt = (d: Date) => {
    // sv-SE formats as "2027-07-01 20:00:00"; reading it back as UTC gives the offset
    const wallClock = d.toLocaleString("sv-SE", { timeZone: "Europe/Copenhagen" });
    return new Date(wallClock.replace(" ", "T") + "Z").getTime() - d.getTime();
  };
  const guess = new Date(asUtc.getTime() - offsetAt(asUtc));
  // Offset at the resulting instant, so days with a clock change come out right.
  return new Date(asUtc.getTime() - offsetAt(guess)).toISOString();
}
