import { useEffect } from "react";

/** Sets the tab title and meta description while a public page is open, and restores them after. */
export function usePageMeta(title: string, description: string) {
  useEffect(() => {
    const meta = document.querySelector('meta[name="description"]');
    const before = { title: document.title, description: meta?.getAttribute("content") };
    document.title = title;
    meta?.setAttribute("content", description);
    return () => {
      document.title = before.title;
      if (before.description != null) meta?.setAttribute("content", before.description);
    };
  }, [title, description]);
}
