import type { APIRoute } from 'astro';
import { execSync } from 'node:child_process';
import { SITE_URL } from '../data/seo';

// The sitemap lists what should stand in search results, which is the one page. llms.txt and llms-full.txt
// were listed too: they are for programs that ask for them by name (the page links them in its head), and as
// search results they would only stand beside the page they summarise.
// <lastmod> is the day of the last commit, which is the last time anything on the page can have changed;
// Google uses it only where it is accurate, so where there is no git history to ask it is left out, not
// guessed. <priority> and <changefreq> are not written: Google ignores both.
function lastChange(): string | null {
  try {
    const day = execSync('git log -1 --format=%cs', { stdio: ['ignore', 'pipe', 'ignore'] }).toString().trim();
    return /^\d{4}-\d{2}-\d{2}$/.test(day) ? day : null;
  } catch {
    return null;
  }
}

export const GET: APIRoute = () => {
  const day = lastChange();
  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
  <url>
    <loc>${SITE_URL}/</loc>${day ? `\n    <lastmod>${day}</lastmod>` : ''}
  </url>
</urlset>
`;

  return new Response(xml, {
    headers: {
      'Content-Type': 'application/xml; charset=utf-8',
    },
  });
};
