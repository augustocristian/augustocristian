// Home page view model: Research band (themes + evidence rows) and publication rows.
import { localize } from '../i18n.js';
import { escapeHtml } from '../richtext.js';
import { byDateDesc } from './shared.js';

const normTitle = (s) => String(s).toLowerCase().replace(/\s+/g, ' ').trim();

// "end-to-end" must never break at its hyphens.
export function nowrapE2E(text) {
  return escapeHtml(text).replace(/end-to-end/gi, (m) => `<span class="nw">${m}</span>`);
}

export function buildHomeViewModel({ profile, publications, projects, lang, prefix, t }) {
  const pubsById = Object.fromEntries(publications.map((p) => [p.id, p]));
  const projectsById = Object.fromEntries(projects.map((p) => [p.id, p]));

  const venueOf = (pub) => `${pub.venue_display ?? pub.venue}, ${pub.year}`;

  const evidence = (entry) => {
    const spec = typeof entry === 'string' ? { id: entry } : entry;
    const pub = pubsById[spec.id];
    if (!pub) return null;
    return {
      url: pub.pub_page_url,
      featured: pub.featured,
      label: spec.label || pub.title.split(':')[0].trim(),
      title_lang: spec.label ? undefined : pub.title_lang,
      meta: spec.meta || venueOf(pub),
    };
  };

  const themes = (profile.research_themes ?? []).map((th) => ({
    lead: !!th.lead,
    title: localize(th, 'title', lang),
    summary: localize(th, 'summary', lang),
    evidence: (th.publications ?? []).map(evidence).filter(Boolean),
    projects: (th.projects ?? [])
      .map((id) => projectsById[id])
      .filter(Boolean)
      .map((p) => ({ title: localize(p, 'title', lang), url: `${prefix}projects/#${p.id}` })),
  }));

  const a = profile.research_also;
  const also = a ? {
    text: localize(a, 'text', lang),
    evidence: evidence({ id: a.publication, label: a.label }),
  } : null;

  // Keep the chronology independent of editorial selection.
  const seen = new Set();
  const latest = [...publications].sort(byDateDesc('date')).filter(p => {
    const key = normTitle(p.title);
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  }).slice(0, 3);

  // The main line tells the full story. Other lines highlight one paper each.
  for (const theme of themes) {
    if (theme.lead || theme.evidence.length < 2) continue;
    const pick = theme.evidence.find(e => e.featured);
    theme.evidence = [pick ?? theme.evidence[0]];
  }
  return { themes, also, latest, total: publications.length };
}
