import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { toast } from "sonner";
import { SignupLayout } from "@/components/signup/SignupLayout";
import { ProtectedRoute } from "@/components/ProtectedRoute";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { supabase } from "@/lib/supabase";
import { track } from "@/lib/track";
import { useClientEffect } from "@/lib/ssr-utils";

/** `detail` asks a follow-up in free text. */
const SOURCES: { value: string; label: string; detail?: string }[] = [
  { value: "klub", label: "Gennem en klub eller forening", detail: "Hvilken klub?" },
  { value: "venner", label: "Venner eller familie" },
  { value: "sociale-medier", label: "Sociale medier" },
  { value: "soegning", label: "En søgning på nettet" },
  { value: "flyer", label: "Flyer, plakat eller klistermærke", detail: "Hvor så du den?" },
  { value: "andet", label: "Et andet sted", detail: "Hvor?" },
];

/** The last step after signup (issue 48): where did they hear about us? Optional. */
function HeardAbout() {
  const navigate = useNavigate();
  const [source, setSource] = useState("");
  const [detail, setDetail] = useState("");
  const [saving, setSaving] = useState(false);
  const question = SOURCES.find((s) => s.value === source)?.detail;

  useClientEffect(() => {
    track("heard_about_viewed");
  }, []);

  const done = () => navigate({ to: "/home" });

  const skip = () => {
    track("heard_about_skipped");
    done();
  };

  const save = async () => {
    setSaving(true);
    // Free text stays on the account; the funnel only gets the category.
    const { error } = await supabase.auth.updateUser({
      data: { heard_from: source, heard_from_detail: question ? detail.trim() || null : null },
    });
    setSaving(false);
    if (error) {
      console.error("Saving the answer failed:", error);
      toast.error("Vi kunne ikke gemme dit svar. Prøv igen.");
      return;
    }
    track("heard_about_saved", { source });
    done();
  };

  return (
    <SignupLayout
      actions={
        <>
          <button type="button" className="su-text-button" onClick={skip} disabled={saving}>
            Spring over
          </button>
          <button type="button" className="su-pill" onClick={save} disabled={!source || saving}>
            {saving ? "Gemmer…" : "Videre"}
          </button>
        </>
      }
    >
      <h1 id="heard-about-title" className="su-title mt-3">
        Hvor har du hørt om GoBuddy?
      </h1>
      <RadioGroup value={source} onValueChange={setSource} aria-labelledby="heard-about-title" className="mt-4 gap-0">
        {SOURCES.map((s) => (
          <Label key={s.value} className="flex min-h-14 cursor-pointer items-center gap-3 border-b text-base font-medium">
            <RadioGroupItem value={s.value} />
            {s.label}
          </Label>
        ))}
      </RadioGroup>
      {question && (
        <div className="su-field mt-5">
          <label htmlFor="heard-detail">{question}</label>
          <Input id="heard-detail" className="su-input" value={detail} maxLength={80} onChange={(e) => setDetail(e.target.value)} />
        </div>
      )}
    </SignupLayout>
  );
}

export const Route = createFileRoute("/hvor-hoerte-du-om-os")({
  component: () => <ProtectedRoute redirectTo="/login">{() => <HeardAbout />}</ProtectedRoute>,
});
