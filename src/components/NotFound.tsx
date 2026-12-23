import { Link } from "@tanstack/react-router";
import { Button } from "@/components/ui/button";
import { DefaultLayout } from "./AppShell";

export function NotFound() {
  return (
    <DefaultLayout>
      <section className="pt-8 sm:pt-14">
        <h1 className="text-6xl leading-none tracking-[-0.015em] text-ink text-balance sm:text-8xl lg:text-9xl">Siden blev ikke fundet</h1>
        <p className="mt-5 text-lg text-ink-muted">Siden er måske flyttet, eller den har aldrig eksisteret.</p>
        <Button asChild size="lg" className="mt-6 no-underline">
          <Link to="/">Gå til forsiden</Link>
        </Button>
      </section>
    </DefaultLayout>
  );
}
