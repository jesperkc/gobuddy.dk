import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowLeft } from "lucide-react";
import { DefaultLayout } from "@/components/AppShell";
import { NotFound } from "@/components/NotFound";
import { PageTitle } from "@/components/PageTitle";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/contexts/AuthContext";
import { ARTICLES, formatArticleDate, type Article, type Block, type Inline } from "@/content/articles";
import { usePageMeta } from "@/lib/usePageMeta";

const linkClass = "underline underline-offset-4 text-ink hover:text-ink";

function Text({ parts }: { parts: Inline[] }) {
  return parts.map((part, i) => {
    if (typeof part === "string") return part;
    if ("href" in part) {
      return (
        <a key={i} href={part.href} target="_blank" rel="noreferrer" className={linkClass}>
          {part.text}
        </a>
      );
    }
    return (
      <Link key={i} to="/interests" className={linkClass}>
        {part.text}
      </Link>
    );
  });
}

function ArticleBlock({ block }: { block: Block }) {
  if (block.type === "h2") return <h2 className="mt-10 text-3xl leading-tight text-ink">{block.text}</h2>;
  if (block.type === "p") {
    return (
      <p className="mt-4 text-[17px] leading-relaxed text-ink">
        <Text parts={block.text} />
      </p>
    );
  }
  if (block.type === "events") {
    return (
      <ul className="mt-4 list-none pl-0">
        {block.items.map((event) => (
          <li key={event.slug} className="border-b border-rule">
            <Link
              to="/activities/$slug"
              params={{ slug: event.slug }}
              className="flex flex-wrap items-baseline justify-between gap-x-4 py-4 text-ink no-underline hover:text-ink hover:opacity-80"
            >
              <span className="font-item text-xl">{event.title}</span>
              <span className="font-serif text-xl">{event.when}</span>
            </Link>
          </li>
        ))}
      </ul>
    );
  }
  const List = block.type;
  return (
    <List className={`mt-4 space-y-2 pl-5 text-[17px] leading-relaxed text-ink marker:text-ink ${List === "ol" ? "list-decimal" : "list-disc"}`}>
      {block.items.map((item, i) => (
        <li key={i}>
          {item.lead && <strong className="font-semibold">{item.lead} </strong>}
          <Text parts={item.text} />
        </li>
      ))}
    </List>
  );
}

function ArticleView({ article }: { article: Article }) {
  const { isAuthenticated, loading } = useAuth();
  usePageMeta(`${article.title} | GoBuddy`, article.summary);
  const others = ARTICLES.filter((a) => a.slug !== article.slug);

  return (
    <DefaultLayout>
      <div className="mx-auto max-w-2xl">
        <Link to="/artikler" className="inline-flex min-h-11 items-center gap-2 text-sm font-semibold text-ink underline underline-offset-4 hover:text-ink">
          <ArrowLeft aria-hidden className="h-4 w-4" />
          Alle artikler
        </Link>

        <article className="mt-6">
          <p className="font-serif text-2xl leading-none text-ink">{formatArticleDate(article.published)}</p>
          <PageTitle className="mt-3 text-balance sm:text-6xl">{article.title}</PageTitle>
          <img src={article.image.src} alt={article.image.alt} className="mt-8 aspect-[3/2] w-full object-cover" />
          <div className="mt-8">
            {article.body.map((block, i) => (
              <ArticleBlock key={i} block={block} />
            ))}
          </div>
        </article>

        {!loading && (
          <div className="mt-10">
            <Button asChild variant="action">
              {isAuthenticated ? (
                <Link to="/buddies" className="no-underline">
                  Find en buddy
                </Link>
              ) : (
                <Link to="/interests" className="no-underline">
                  Opret gratis profil
                </Link>
              )}
            </Button>
          </div>
        )}

        <nav aria-labelledby="more-heading" className="mt-16 border-t-[1.5px] border-ink pt-4">
          <h2 id="more-heading" className="text-3xl leading-tight text-ink">
            Læs også
          </h2>
          <ul className="mt-2 list-none pl-0">
            {others.map((a) => (
              <li key={a.slug} className="border-b border-rule">
                <Link to="/artikler/$slug" params={{ slug: a.slug }} className="block py-4 font-item text-xl text-ink hover:text-ink">
                  {a.title}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
      </div>
    </DefaultLayout>
  );
}

function ArticlePage() {
  const { slug } = Route.useParams();
  const article = ARTICLES.find((a) => a.slug === slug);
  // Keyed so that "Læs også" starts the next article as a new page.
  return article ? <ArticleView key={slug} article={article} /> : <NotFound />;
}

export const Route = createFileRoute("/artikler/$slug")({
  component: ArticlePage,
});
