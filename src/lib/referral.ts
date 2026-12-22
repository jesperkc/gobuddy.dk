/**
 * Which partner link brought the visitor, e.g. gobuddy.dk/?ref=boulders
 * (issue 48). Kept in memory only, so nothing is stored in the browser before
 * they sign up; a reload or a later visit loses it.
 */
let referral: string | undefined;

/** Call once with the query string the app was opened with. */
export function captureReferral(search: string) {
  const ref = new URLSearchParams(search).get("ref")?.trim().toLowerCase();
  if (ref && /^[a-z0-9_-]{1,40}$/.test(ref)) referral = ref;
}

export const getReferral = () => referral;
