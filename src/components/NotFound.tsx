import { Link } from "@tanstack/react-router";
import { Button } from "@/components/ui/button";
import { DefaultLayout } from "./AppShell";

export function NotFound() {
  return (
    <DefaultLayout>
      <section className="rounded-none border border-rule bg-white px-6 py-12 text-center">
        <h1 className="text-5xl text-ink leading-none">Siden blev ikke fundet</h1>
        <p className="mx-auto mt-2 max-w-sm text-ink-muted">Siden er måske flyttet, eller den har aldrig eksisteret.</p>
        <Button asChild variant="dark" className="mt-5 no-underline">
          <Link to="/">Gå til forsiden</Link>
        </Button>
      </section>
    </DefaultLayout>
  );
}
