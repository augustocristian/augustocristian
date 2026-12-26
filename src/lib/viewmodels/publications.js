// Publication view models: cards, detail overlays.
import { localize } from '../i18n.js';
import { escapeHtml, isEmpty } from '../richtext.js';
import { parseBibtex, bibField } from '../bibtex.js';
import { loadIcon } from '../icons.js';
import { readPublicationBib } from '../data.js';
import { buildAuthors, dateFmtFor } from './shared.js';

// Labels: PDF / arXiv are acronyms; the rest come from the i18n files.
const PUB_LINK_TYPES = {
  pdf:     { label: () => 'PDF',               icon: 'pdf' },
  repo:    { label: (t) => t.pub_link_repository, icon: 'external-link' },
  slides:  { label: (t) => t.pub_link_slides,  icon: 'slides' },
  arxiv:   { label: () => 'arXiv',             icon: 'external-link' },
  dataset: { label: (t) => t.pub_link_dataset, icon: 'dataset' },
  code:    { label: (t) => t.pub_link_code,    icon: 'code' },
  poster:  { label: (t) => t.pub_link_poster,  icon: 'poster' },
};

function makeLink(type, url, t) {
  const { label, icon } = PUB_LINK_TYPES[type];
  return { type, url, label: label(t), icon_svg: loadIcon(icon) };
}

// A repository landing page (handle / DSpace record) is not a PDF: label it so.
const isLandingPage = (url) => /hdl\.handle\.net|\/handle\//i.test(url) && !/\.pdf(\?|#|$)/i.test(url);

// Language of a content field: the page language when a _es/_it variant exists,
// otherwise the language the base text is written in (<field>_lang, default 'en').
function fieldLang(pub, field, lang) {
  if (lang !== 'en' && pub[`${field}_${lang}`]) return lang;
  return pub[`${field}_lang`] || 'en';
}

function buildPubLinks(pub, doi, t) {
  const bibLabel = t.pub_bibtex;
  const links = [];
  const yamlLinks = pub.links || {};
  if (yamlLinks.pdf)     links.push(makeLink(isLandingPage(yamlLinks.pdf) ? 'repo' : 'pdf', yamlLinks.pdf, t));
  if (doi)               links.push({ type: 'doi', url: `https://doi.org/${doi}`, label: 'DOI', icon_svg: loadIcon('external-link') });
  if (yamlLinks.arxiv)   links.push(makeLink('arxiv',   yamlLinks.arxiv, t));
  if (yamlLinks.slides)  links.push(makeLink('slides',  yamlLinks.slides, t));
  if (yamlLinks.dataset) links.push(makeLink('dataset', yamlLinks.dataset, t));
  if (yamlLinks.code)    links.push(makeLink('code',    yamlLinks.code, t));
  if (yamlLinks.poster)  links.push(makeLink('poster',  yamlLinks.poster, t));
  links.push({ url: `/cite/${pub.id}.bib`, label: bibLabel, icon_svg: loadIcon('download') });
  return links;
}

function projectsHtml(projectIds, projectsById, prefix, t) {
  if (!projectIds || projectIds.length === 0) return '';
  const links = projectIds.map((id) => {
    const project = projectsById[id];
    const title = project ? project.title : id;
    return `<a href="${prefix}projects/#${id}">${escapeHtml(title)}</a>`;
  });
  const label = links.length === 1 ? t.pub_related_project : t.pub_related_projects;
  return `${label}: ${links.join(', ')}`;
}

export function buildPublicationViewModels(rawPubs, coauthors, projectsById, lang, prefix, t) {
  const dateFmt = dateFmtFor(t);

  // First pass — base view models
  const base = rawPubs.map((pub) => {
    const bibText = readPublicationBib(pub);
    const bib = parseBibtex(bibText);
    const bibTitle = bibField(bib, 'title');
    const bibVenue = bibField(bib, 'journal') ?? bibField(bib, 'booktitle');
    const abstract = localize(pub, 'abstract', lang);
    const title = localize(pub, 'title', lang) || bibTitle;
    const location = localize(pub, 'location', lang);
    const venueName = localize(pub, 'venue_name', lang) || bibVenue;
    const venueDisplay = isEmpty(location) ? venueName : `${venueName}, ${location}`;
    const abstractNorm = abstract ? abstract.trim().replace(/\s+/g, ' ') : '';

    // Sequential identifier embedded in venue_short, e.g. "(C1)" or "(J3)"
    const idMatch = (pub.venue_short || '').match(/\s*\(([CJ]\d+)\)\s*$/);
    const identifier = idMatch ? idMatch[1] : '';
    const venueShortDisplay = (pub.venue_short || '')
      .replace(/\s*\([CJ]\d+\)\s*$/, '')
      .replace(/\s*,\s*Q[1-4]\s*$/, '')
      .trim();

    const quartile = pub.quartile || '';
    const core = pub.core || '';

    return {
      id: pub.id,
      bibText,
      type: pub.type,
      year: String(new Date(pub.date).getUTCFullYear()),
      quartile,
      data_authors: (pub.authors || []).filter((a) => coauthors[a]).join(' '),
      title,
      title_lang: fieldLang(pub, 'title', lang),
      abstract_lang: fieldLang(pub, 'abstract', lang),
      venue: venueDisplay,
      venue_display: venueDisplay,
      venue_name: venueName,
      doi: bib.doi || '',
      date_iso: new Date(pub.date).toISOString().slice(0, 7),
      venue_short: venueShortDisplay,
      date: pub.date,
      date_formatted: dateFmt.monthYear(pub.date),
      authors: buildAuthors(coauthors, pub.authors),
      abstract: abstractNorm,
      has_tags: (pub.tags || []).length > 0,
      tags: pub.tags || [],
      projects_html: projectsHtml(pub.projects, projectsById, prefix, t),
      links: buildPubLinks(pub, bib.doi, t),
      featured: !!pub.featured,
      pub_page_url: `${prefix}publications/#${pub.id}`,
      note: localize(pub, 'note', lang) || '',
      note_href: pub.note_ref ? `${prefix}publications/#${pub.note_ref}` : '',
      core,
      has_core: !isEmpty(core),
      has_quartile: !isEmpty(quartile),
      identifier,
      has_identifier: !isEmpty(identifier),
      arxiv_url: (pub.links || {}).arxiv || '',
      has_arxiv: !isEmpty((pub.links || {}).arxiv || ''),
      _tags: pub.tags || [],
      _projects: pub.projects || [],
    };
  });

  // Second pass — related publications (tag overlap) and project detail cards
  return base.map((vm) => {
    const tagSet = new Set(vm._tags);
    const relatedPubs = tagSet.size > 0
      ? base
          .filter((p) => p.id !== vm.id)
          .map((p) => ({ p, score: p._tags.filter((tag) => tagSet.has(tag)).length }))
          .filter(({ score }) => score > 0)
          .sort((a, b) => b.score - a.score || String(b.p.date).localeCompare(String(a.p.date)))
          .slice(0, 3)
          .map(({ p }) => ({
            title: p.title,
            title_lang: p.title_lang,
            venue_short: p.venue_short,
            year: p.year,
            pub_page_url: p.pub_page_url,
          }))
      : [];

    const pubProjects = vm._projects
      .map((id) => {
        const proj = projectsById[id];
        if (!proj) return null;
        return {
          id,
          title: localize(proj, 'title', lang) || id,
          full_title: localize(proj, 'full_title', lang),
          has_full_title: !isEmpty(localize(proj, 'full_title', lang)),
          image: proj.image ? '/' + (proj.image_preview || proj.image) : '',
          has_image: !!proj.image,
          url: `${prefix}projects/#${id}`,
        };
      })
      .filter(Boolean);

    const { _tags, _projects, ...clean } = vm;
    return {
      ...clean,
      related_pubs: relatedPubs,
      has_related_pubs: relatedPubs.length > 0,
      pub_projects: pubProjects,
      has_pub_projects: pubProjects.length > 0,
    };
  });
}

