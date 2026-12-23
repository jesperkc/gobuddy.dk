/**
 * Remembers the event a logged-out visitor tried to open, so login and signup
 * can take them back to it. Kept in localStorage for a day, because signup spans
 * several pages and the email link may open in another tab.
 */
const KEY = "gobuddy-return-to";
const TTL_MS = 24 * 60 * 60 * 1000;

/** Only event pages are remembered, which also rules out redirects to other sites. */
const EVENT_PATH = /^\/activities\/(?!opret$|buddies$)[a-z0-9-]+$/;

export function saveReturnTo(path: string) {
  if (!EVENT_PATH.test(path)) return;
  try {
    localStorage.setItem(KEY, JSON.stringify({ path, at: Date.now() }));
  } catch {
    // Private mode or full storage: the visitor just lands on the front page.
  }
}

export function peekReturnTo(): string | null {
  try {
    const { path, at } = JSON.parse(localStorage.getItem(KEY) ?? "{}");
    return typeof path === "string" && EVENT_PATH.test(path) && Date.now() - at < TTL_MS ? path : null;
  } catch {
    return null;
  }
}

/** Reads the path and forgets it. */
export function takeReturnTo(): string | null {
  const path = peekReturnTo();
  try {
    localStorage.removeItem(KEY);
  } catch {
    // Nothing to forget.
  }
  return path;
}
