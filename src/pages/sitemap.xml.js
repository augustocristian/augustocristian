// Multilingual sitemap — the 5 standard pages across the 3 language prefixes, each with
// <lastmod> (build date) and xhtml:link hreflang alternates. The 404 page is deliberately absent.
import { LANGS } from '../lib/i18n.js';
import { loadProfile } from '../lib/data.js';

export function GET() {
  const profile = loadProfile();
  const lastmod = new Date().toISOString().slice(0, 10);
  const pages = ['', 'publications/', 'projects/', 'teaching/', 'experience/'];

  const urlOf = (code, p) => new URL((code === 'en' ? '/' : `/${code}/`) + p, profile.site_url).toString();

  const entries = [];
  for (const p of pages) {
    const alternates = [
      ...LANGS.map(({ code }) => `    <xhtml:link rel="alternate" hreflang="${code}" href="${urlOf(code, p)}"/>`),
      `    <xhtml:link rel="alternate" hreflang="x-default" href="${urlOf('en', p)}"/>`,
    ].join('\n');
    for (const { code } of LANGS) {
      entries.push(`  <url>\n    <loc>${urlOf(code, p)}</loc>\n    <lastmod>${lastmod}</lastmod>\n${alternates}\n  </url>`);
    }
  }

  const sitemap = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">\n${entries.join('\n')}\n</urlset>\n`;
  return new Response(sitemap, {
    headers: { 'Content-Type': 'application/xml; charset=utf-8' },
  });
}
