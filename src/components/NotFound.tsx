import { Link } from "@tanstack/react-router";
import { Button } from "@/components/ui/button";
import { DefaultLayout } from "./AppShell";

export function NotFound() {
  return (
    <DefaultLayout>
      <section className="rounded-2xl border border-gray-100 bg-white px-6 py-12 text-center">
        <h1 className="text-2xl font-bold text-gray-900">Siden blev ikke fundet</h1>
        <p className="mx-auto mt-2 max-w-sm text-gray-600">Siden er måske flyttet, eller den har aldrig eksisteret.</p>
        <Button asChild variant="dark" className="mt-5 no-underline">
          <Link to="/">Gå til forsiden</Link>
        </Button>
      </section>
    </DefaultLayout>
  );
}
