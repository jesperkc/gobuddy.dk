import { useEffect, useMemo, useRef, useState } from "react";
import { useNavigate } from "@tanstack/react-router";
import { ImagePlus, Search } from "lucide-react";
import { toast } from "sonner";
import { ActivityInterestsPicker } from "@/components/ActivityInterestsPicker";
import { ActivityLocationPicker } from "@/components/ActivityLocationPicker";
import type { InterestOption } from "@/components/EventForm";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { InputWithIcon } from "@/components/ui/input-width-icon";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { useAuth } from "@/contexts/AuthContext";
import { deleteEventImage, uploadEventImage } from "@/lib/eventImages";
import { danishTimeToIso, dateLocal } from "@/lib/localDate";
import { supabase } from "@/lib/supabase";
import { type EventWithDetails, hasPosition } from "@/store/events";

/** Create (no `event`) or edit an official event. Visible to users unless it is switched off here or in the list. */
export function OfficialEventForm({ event }: { event?: EventWithDetails }) {
  const { user } = useAuth();
  const navigate = useNavigate();
  const fileRef = useRef<HTMLInputElement>(null);

  const [title, setTitle] = useState(event?.title ?? "");
  const [description, setDescription] = useState(event?.description ?? "");
  const [placeName, setPlaceName] = useState(event?.place_name ?? "");
  const [venueName, setVenueName] = useState(event?.venue_name ?? "");
  const [venueTouched, setVenueTouched] = useState(!!event);
  const [coordinates, setCoordinates] = useState(event && hasPosition(event) ? { lat: event.latitude, lng: event.longitude } : undefined);
  const [date, setDate] = useState(event?.event_date ?? "");
  const [endDate, setEndDate] = useState(event?.end_date ?? "");
  const [time, setTime] = useState(event?.event_time?.slice(0, 5) ?? "");
  const [competition, setCompetition] = useState(event?.competition ?? "");
  const [eventUrl, setEventUrl] = useState(event?.event_url ?? "");
  const [ticketUrl, setTicketUrl] = useState(event?.external_url ?? "");
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState(event?.image_url ?? null);
  const [selectedIds, setSelectedIds] = useState<Record<string, boolean>>(
    Object.fromEntries((event?.event_interests ?? []).map((ei) => [ei.interests.interest_id, true])),
  );
  const [interests, setInterests] = useState<InterestOption[]>([]);
  const [interestSearch, setInterestSearch] = useState("");
  const [nationwide, setNationwide] = useState(!!event?.nationwide);
  const [visible, setVisible] = useState(!event?.hidden_at);
  const [saving, setSaving] = useState(false);

  const venue = venueTouched ? venueName : placeName.split(",")[0].trim();

  useEffect(() => {
    supabase
      .from("interests")
      .select("interest_id, interest_da, icon, parent_interest_id")
      .order("interest_da")
      .then(({ data, error }) => {
        if (error) toast.error("Kunne ikke hente interesser");
        else setInterests(data as InterestOption[]);
      });
  }, []);

  useEffect(() => {
    if (!imageFile) return;
    const url = URL.createObjectURL(imageFile);
    setImagePreview(url);
    return () => URL.revokeObjectURL(url);
  }, [imageFile]);

  // Chosen interests stay visible while searching for more
  const visibleInterests = useMemo(() => {
    const q = interestSearch.trim().toLowerCase();
    return interests.filter((i) => !q || selectedIds[i.interest_id] || i.interest_da.toLowerCase().includes(q));
  }, [interests, interestSearch, selectedIds]);

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!user) return;
    // An imported match abroad may be saved without a position, as it came
    const position = coordinates ?? (event && !hasPosition(event) ? { lat: 0, lng: 0 } : null);
    if (!position) {
      toast.error("Vælg stedet fra listen, så det kan vises på kortet");
      return;
    }

    setSaving(true);
    try {
      const imageUrl = imageFile ? await uploadEventImage(imageFile) : imagePreview;
      const fields = {
        title: title.trim(),
        description: description.trim() || null,
        place_name: placeName.trim(),
        venue_name: venue.trim(),
        latitude: position.lat,
        longitude: position.lng,
        // event_date and event_time are derived from this in the database
        starts_at: danishTimeToIso(date, time),
        end_date: endDate && endDate >= date ? endDate : null,
        event_url: eventUrl.trim() || null,
        external_url: ticketUrl.trim() || null,
        image_url: imageUrl,
        competition: competition.trim() || null,
        nationwide,
        hidden_at: visible ? null : (event?.hidden_at ?? new Date().toISOString()),
      };

      const query = event
        ? supabase.from("events").update(fields).eq("event_id", event.event_id)
        : supabase.from("events").insert({ ...fields, kind: "official", source: "manual", creator_id: user.id });
      const { data: saved, error } = await query.select("event_id").single();
      if (error) throw error;

      // Only touch the interests that changed
      const before = new Set((event?.event_interests ?? []).map((ei) => ei.interests.interest_id));
      const after = Object.keys(selectedIds).filter((id) => selectedIds[id]);
      const added = after.filter((id) => !before.has(id));
      const removed = [...before].filter((id) => !selectedIds[id]);
      if (removed.length) {
        const { error: delError } = await supabase
          .from("event_interests")
          .delete()
          .eq("event_id", saved.event_id)
          .in("interest_id", removed);
        if (delError) throw delError;
      }
      if (added.length) {
        const { error: addError } = await supabase
          .from("event_interests")
          .insert(added.map((interest_id) => ({ event_id: saved.event_id, interest_id })));
        if (addError) throw addError;
      }

      if (event?.image_url && event.image_url !== imageUrl) await deleteEventImage(event.image_url);

      toast.success(event ? "Ændringer gemt" : visible ? "Begivenheden er oprettet" : "Begivenheden er oprettet og skjult");
      navigate({ to: "/godaddy/events" });
    } catch (err) {
      console.error("Error saving official event:", err);
      toast.error("Kunne ikke gemme: " + ((err as { message?: string }).message ?? "ukendt fejl"));
      setSaving(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="max-w-2xl space-y-6 rounded-none border border-rule bg-white p-5 sm:p-6">
      <div className="space-y-2">
        <Label htmlFor="title">Titel *</Label>
        <Input id="title" value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Fx FCK – Brøndby" required maxLength={200} />
      </div>

      <div className="space-y-2">
        <Label htmlFor="image">Billede</Label>
        {imagePreview && <img src={imagePreview} alt="" className="aspect-video w-full rounded-none object-cover" />}
        <Input
          id="image"
          ref={fileRef}
          type="file"
          accept="image/jpeg,image/png,image/webp"
          className="hidden"
          onChange={(e) => setImageFile(e.target.files?.[0] ?? null)}
        />
        <div className="flex gap-2">
          <Button type="button" variant="outline" onClick={() => fileRef.current?.click()}>
            <ImagePlus />
            {imagePreview ? "Skift billede" : "Vælg billede"}
          </Button>
          {imagePreview && (
            <Button
              type="button"
              variant="ghost"
              onClick={() => {
                setImageFile(null);
                setImagePreview(null);
                if (fileRef.current) fileRef.current.value = "";
              }}
            >
              Fjern
            </Button>
          )}
        </div>
        <p className="text-xs text-ink-muted">Vises i bredformat (16:9). Brug kun billeder, vi har lov til at bruge.</p>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <div className="space-y-2">
          <Label htmlFor="date">Dato *</Label>
          <Input id="date" type="date" value={date} onChange={(e) => setDate(e.target.value)} min={event ? undefined : dateLocal()} required />
        </div>
        <div className="space-y-2">
          <Label htmlFor="end-date">Slutdato (flere dage)</Label>
          <Input id="end-date" type="date" value={endDate} onChange={(e) => setEndDate(e.target.value)} min={date || undefined} />
        </div>
        <div className="space-y-2">
          <Label htmlFor="time">Starttidspunkt (dansk tid) *</Label>
          <Input id="time" type="time" value={time} onChange={(e) => setTime(e.target.value)} required />
        </div>
      </div>

      <div className="space-y-2">
        <Label>Sted *</Label>
        <ActivityLocationPicker
          coordinates={coordinates}
          placeName={placeName}
          setPlaceName={setPlaceName}
          setCoordinates={setCoordinates}
          hint="Flyt kortet, så nålen står ved indgangen."
        />
      </div>

      <div className="space-y-2">
        <Label htmlFor="venue">Navn på spillested eller stadion *</Label>
        <Input
          id="venue"
          value={venue}
          onChange={(e) => {
            setVenueName(e.target.value);
            setVenueTouched(true);
          }}
          placeholder="Fx Parken"
          required
          maxLength={120}
        />
      </div>

      <div className="space-y-2">
        <Label htmlFor="competition">Turnering</Label>
        <Input
          id="competition"
          value={competition}
          onChange={(e) => setCompetition(e.target.value)}
          placeholder="Fx Superliga. Lad feltet stå tomt ved koncerter."
          maxLength={60}
        />
      </div>

      <div className="space-y-2">
        <Label htmlFor="event-url">Link til begivenheden</Label>
        <Input
          id="event-url"
          type="url"
          value={eventUrl}
          onChange={(e) => setEventUrl(e.target.value)}
          pattern="https?://.+"
          title="Linket skal starte med https://"
          placeholder="https://"
        />
      </div>

      <div className="space-y-2">
        <Label htmlFor="ticket-url">Link til billetter</Label>
        <Input
          id="ticket-url"
          type="url"
          value={ticketUrl}
          onChange={(e) => setTicketUrl(e.target.value)}
          pattern="https?://.+"
          title="Linket skal starte med https://"
          placeholder="https://"
        />
      </div>

      <div className="space-y-2">
        <Label htmlFor="interest-search">Interesser</Label>
        <p className="text-xs text-ink-muted">Bestemmer, hvem der ser begivenheden på forsiden og under Aktiviteter.</p>
        <InputWithIcon
          id="interest-search"
          type="search"
          value={interestSearch}
          onChange={(e) => setInterestSearch(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter") e.preventDefault();
          }}
          placeholder="Søg efter interesser"
          icon={<Search />}
        />
        {visibleInterests.length > 0 && (
          <ActivityInterestsPicker
            interests={visibleInterests}
            selectedIds={selectedIds}
            toggle={(id) => setSelectedIds((prev) => ({ ...prev, [id]: !prev[id] }))}
          />
        )}
      </div>

      <div className="space-y-2">
        <Label htmlFor="description">Beskrivelse</Label>
        <Textarea id="description" value={description} onChange={(e) => setDescription(e.target.value)} rows={5} />
      </div>

      <div className="space-y-5 border-t border-rule pt-5">
        <div className="space-y-1">
          <div className="flex items-center gap-3">
            <Switch id="nationwide" checked={nationwide} onCheckedChange={setNationwide} />
            <Label htmlFor="nationwide">Vis i hele landet</Label>
          </div>
          <p className="text-xs text-ink-muted">Ellers vises den først for brugere inden for 50 km. Brug det fx til landskampe.</p>
        </div>
        <div className="flex items-center gap-3">
          <Switch id="visible" checked={visible} onCheckedChange={setVisible} />
          <Label htmlFor="visible">Synlig for brugerne</Label>
        </div>
        <Button type="submit" variant="dark" disabled={saving}>
          {saving ? "Gemmer..." : event ? "Gem ændringer" : "Opret begivenhed"}
        </Button>
      </div>
    </form>
  );
}
