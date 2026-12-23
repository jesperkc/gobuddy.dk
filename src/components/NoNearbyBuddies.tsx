import { Link } from "@tanstack/react-router";
import { Calendar, Plus, Share2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { formatDistance } from "@/lib/geo";
import { track } from "@/lib/track";
import hikersImg from "@/assets/landing/hikers.webp";

interface NoNearbyBuddiesProps {
  radiusKm: number;
  /** Distance to the closest person who shares an interest, if anyone does. */
  nearestKm: number | null;
}

export function NoNearbyBuddies({ radiusKm, nearestKm }: NoNearbyBuddiesProps) {
  const handleInvite = async () => {
    const url = window.location.origin;
    const text = "Jeg er på GoBuddy — find nogen at lave dine hobbyer sammen med.";
    track("invite_clicked");
    try {
      if (navigator.share) {
        await navigator.share({ title: "GoBuddy", text, url });
      } else {
        await navigator.clipboard.writeText(`${text} ${url}`);
        toast.success("Link kopieret");
      }
    } catch {
      // user dismissed the share sheet — nothing to do
    }
  };

  return (
    <section className="flex items-center justify-between gap-10 border-t-[1.5px] border-ink pt-6">
      <div>
        <h2 className="max-w-xl text-4xl leading-none sm:text-5xl text-balance">Der er ingen med dine interesser inden for {radiusKm} km endnu</h2>
        <p className="mt-4 mb-6 max-w-lg text-ink-muted">
          {nearestKm !== null
            ? `Den nærmeste er ${formatDistance(nearestKm)} væk. `
            : "Vi er stadig ved at vokse. "}
          Kender du nogen, der ville være med? Så er I allerede to.
        </p>
        <div className="flex flex-col sm:flex-row gap-3">
          <Button variant="dark" onClick={handleInvite} size="lg">
            <Share2 className="w-4 h-4" />
            Inviter en ven
          </Button>
          <Button asChild variant="outline" size="lg">
            <Link to="/activities">
              <Calendar className="w-4 h-4" />
              Se aktiviteter
            </Link>
          </Button>
          {nearestKm !== null && (
            <Button asChild variant="ghost" size="lg">
              <Link to="/buddies">Se alle buddies</Link>
            </Button>
          )}
        </div>
      </div>
      <div aria-hidden="true" className="hidden shrink-0 items-center lg:flex">
        <img src={hikersImg} alt="" className="size-36 rounded-full object-cover" />
        <span className="-ml-6 flex size-36 items-center justify-center rounded-full border-2 border-dashed border-ink">
          <Plus className="size-9" />
        </span>
      </div>
    </section>
  );
}
