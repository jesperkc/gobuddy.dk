import { Link, type LinkProps } from "@tanstack/react-router";
import { ArrowRight } from "lucide-react";

interface SectionHeaderProps {
  title: string;
  /** Optional "see all" destination; the link only renders when set. */
  to?: LinkProps["to"];
  search?: LinkProps["search"];
  linkLabel?: string;
  id?: string;
}

/** The one heading row for page sections: title left, quiet "Se alle" link right. */
export function SectionHeader({ title, to, search, linkLabel = "Se alle", id }: SectionHeaderProps) {
  return (
    <div className="flex items-end justify-between gap-4 mb-5 border-t-[1.5px] border-ink pt-4">
      <h2 id={id} className="text-3xl leading-none leading-tight">
        {title}
      </h2>
      {to && (
        <Link to={to} search={search} className="inline-flex shrink-0 items-center gap-1 whitespace-nowrap text-sm font-semibold text-ink underline underline-offset-4">
          {linkLabel}
          <ArrowRight className="w-3 h-3" />
        </Link>
      )}
    </div>
  );
}
