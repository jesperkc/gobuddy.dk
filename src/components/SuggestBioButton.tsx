import { RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

interface SuggestBioButtonProps {
  loading: boolean;
  /** Once a suggestion has been shown the label becomes "Nyt forslag". */
  suggested: boolean;
  onClick: () => void;
  size?: "default" | "sm" | "lg";
  className?: string;
}

/** "Foreslå en tekst" / "Nyt forslag", with a spinner while the request runs. */
export function SuggestBioButton({ loading, suggested, onClick, size = "lg", className }: SuggestBioButtonProps) {
  return (
    <Button type="button" variant="outline" size={size} disabled={loading} onClick={onClick} className={cn("rounded-full", className)}>
      <RefreshCw className={cn("w-4 h-4", loading && "animate-spin")} aria-hidden="true" />
      {suggested ? "Nyt forslag" : "Foreslå en tekst"}
    </Button>
  );
}
