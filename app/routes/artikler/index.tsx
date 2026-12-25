import { createFileRoute, Link } from "@tanstack/react-router";
import { DefaultLayout } from "@/components/AppShell";
import { PageTitle } from "@/components/PageTitle";
import { ARTICLES, formatArticleDate } from "@/content/articles";
import { usePageMeta } from "@/lib/usePageMeta";

function ArticlesPage() {
  usePageMeta("Artikler om venskab | GoBuddy", "Om at få nye venner som mand: gode råd til at finde nogen at dele træningen og kampen med.");

  return (
    <DefaultLayout>
      <header className="pt-4 sm:pt-10">
        <PageTitle className="sm:text-6xl">Artikler</PageTitle>
        <p className="mt-3 max-w-xl text-lg text-ink-muted text-pretty">Om at få nye venner og finde nogen at følges med.</p>
      </header>

      <ul className="mt-12 list-none border-t-[1.5px] border-ink pl-0">
        {ARTICLES.map((article) => (
          <li key={article.slug} className="border-b border-rule">
            <Link
              to="/artikler/$slug"
              params={{ slug: article.slug }}
              className="grid gap-5 py-8 text-ink no-underline transition-opacity hover:text-ink hover:opacity-80 sm:grid-cols-[18rem_1fr] sm:gap-8"
            >
              <img src={article.image.src} alt="" loading="lazy" className="aspect-[3/2] w-full object-cover" />
              <div>
                <p className="font-serif text-2xl leading-none">{formatArticleDate(article.published)}</p>
                <h2 className="mt-3 font-item text-3xl leading-tight">{article.title}</h2>
                <p className="mt-2 max-w-xl text-ink-muted">{article.summary}</p>
              </div>
            </Link>
          </li>
        ))}
      </ul>
    </DefaultLayout>
  );
}

export const Route = createFileRoute("/artikler/")({
  component: ArticlesPage,
});
