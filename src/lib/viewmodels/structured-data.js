// schema.org nodes shared by the pages. Every value comes from the view models, so the
// markup can only say what the page shows. Ids are the same in every language.
import { loadProfile } from '../data.js';

const abs = (path) => new URL(path, loadProfile().site_url).toString();

export const websiteId = () => abs('/#website');
export const personId = () => abs('/#person');

// Publications page: a CollectionPage with every paper as a part.
export function buildPublicationsJsonLd(publications, { lang, prefix, name }) {
  const pageUrl = abs(`${prefix}publications/`);
  const article = (pub) => ({
    '@type': 'ScholarlyArticle',
    '@id': abs(`/publications/#${pub.id}`),
    url: `${pageUrl}#${pub.id}`,
    name: pub.title,
    headline: pub.title,
    inLanguage: pub.title_lang,
    datePublished: pub.date_iso,
    author: pub.authors.map((a) => (a.bold
      ? { '@type': 'Person', '@id': personId(), name: a.name, url: abs('/') }
      : { '@type': 'Person', name: a.name, ...(a.url ? { url: a.url } : {}) })),
    isPartOf: { '@type': pub.type === 'journal' ? 'Periodical' : 'CreativeWork', name: pub.venue_name },
    ...(pub.doi ? {
      identifier: { '@type': 'PropertyValue', propertyID: 'DOI', value: pub.doi },
      sameAs: `https://doi.org/${pub.doi}`,
    } : {}),
  });
  return {
    '@context': 'https://schema.org',
    '@type': 'CollectionPage',
    url: pageUrl,
    name,
    inLanguage: lang,
    isPartOf: { '@id': websiteId() },
    about: { '@id': personId() },
    hasPart: publications.map(article),
  };
}
