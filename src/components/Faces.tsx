import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";

export interface Face {
  profile_id: string;
  first_name: string | null;
  avatar_url?: string | null;
}

/** Overlapping round pictures of who is coming. Decorative, so say who or how many in text next to it. */
export function Faces({ people, max = 3 }: { people: Face[]; max?: number }) {
  if (people.length === 0) return null;
  const rest = people.length - max;
  return (
    <span aria-hidden="true" className="flex items-center">
      {people.slice(0, max).map((p, i) => (
        <Avatar key={p.profile_id} className={`size-10.5 border-2 border-white text-sm ${i > 0 ? "-ml-2" : ""}`}>
          {p.avatar_url && <AvatarImage src={p.avatar_url} alt="" className="object-cover" />}
          <AvatarFallback>{p.first_name?.slice(0, 2).toUpperCase() ?? "?"}</AvatarFallback>
        </Avatar>
      ))}
      {rest > 0 && <span className="ml-2 text-[15px] font-semibold text-ink">+{rest}</span>}
    </span>
  );
}
