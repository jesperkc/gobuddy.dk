// Writes dist/sitemap.xml after `vite build`, so every deploy lists the current
// public pages. Pages behind the login (events, profiles) are left out.
import { writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { createClient } from "@supabase/supabase-js";
import { createServer, loadEnv } from "vite";

const SITE_URL = "https://gobuddy.dk";
const root = resolve(import.meta.dirname, "..");
const env = loadEnv("production", root, "VITE_");

const supabase = createClient(env.VITE_SUPABASE_URL, env.VITE_SUPABASE_PUBLISHABLE_KEY);
const { data: interests, error } = await supabase
  .from("interests")
  .select("slug")
  .eq("custom", false)
  .order("slug");
if (error) throw error;

// The articles module imports images, so it has to be read through Vite.
const vite = await createServer({
  root,
  configFile: false,
  appType: "custom",
  logLevel: "error",
  server: { middlewareMode: true, hmr: false, watch: null },
  optimizeDeps: { noDiscovery: true },
  resolve: { alias: { "@": resolve(root, "src") } },
});
const { ARTICLES } = await vite.ssrLoadModule("/src/content/articles.ts");
await vite.close();

const pages = [
  { path: "/" },
  { path: "/interesser" },
  ...interests.map((i) => ({ path: `/interesser/${i.slug}` })),
  { path: "/artikler" },
  ...ARTICLES.map((a) => ({ path: `/artikler/${a.slug}`, lastmod: a.published })),
  { path: "/signup" },
  { path: "/login" },
  { path: "/privatlivspolitik" },
];

const escape = (s) => s.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;");
const urls = pages.map(({ path, lastmod }) =>
  [
    "  <url>",
    `    <loc>${escape(SITE_URL + encodeURI(path))}</loc>`,
    lastmod && `    <lastmod>${lastmod}</lastmod>`,
    "  </url>",
  ]
    .filter(Boolean)
    .join("\n"),
);

writeFileSync(
  resolve(root, "dist/sitemap.xml"),
  `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls.join("\n")}
</urlset>
`,
);
console.log(`Sitemap: ${pages.length} URLs → dist/sitemap.xml`);
