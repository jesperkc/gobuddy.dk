/** Attribution required by Geoapify's free plan and by OpenStreetMap. */
export function GeoapifyCredit({ className = "" }: { className?: string }) {
  return (
    <p className={`text-[11px] leading-tight text-ink-muted ${className}`}>
      Powered by{" "}
      <a href="https://www.geoapify.com/" target="_blank" rel="noreferrer" className="underline">
        Geoapify
      </a>{" "}
      ·{" "}
      <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer" className="underline">
        © OpenStreetMap
      </a>
    </p>
  );
}
