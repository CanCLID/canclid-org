import type { APIRoute } from 'astro';
import { execSync } from 'node:child_process';
import { getLocaleConfig, locales } from '../i18n/locales';

// Only the two human-readable pages belong in search results. The llms endpoints remain out of the
// sitemap and retain their noindex response headers. HTML and XML use the same locale/URL mapping.
// Do not invent lastmod when the build does not have Git history.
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
  const versions = locales.map(getLocaleConfig);
  const alternates = [
    ...versions.map(({ hrefLang, url }) => ({ hrefLang, url })),
    { hrefLang: 'x-default', url: getLocaleConfig('en').url },
  ].map(({ hrefLang, url }) =>
    `    <xhtml:link rel="alternate" hreflang="${hrefLang}" href="${url}" />`,
  ).join('\n');
  const entries = versions.map(({ url }) => `  <url>
    <loc>${url}</loc>${day ? `\n    <lastmod>${day}</lastmod>` : ''}
${alternates}
  </url>`).join('\n');
  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">
${entries}
</urlset>
`;

  return new Response(xml, {
    headers: {
      'Content-Type': 'application/xml; charset=utf-8',
    },
  });
};
