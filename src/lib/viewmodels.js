// View-model builders — pure data-shaping from raw YAML objects to the plain
// objects consumed by .astro components. Authors are structured objects
// rendered by AuthorChip/AuthorList; the only remaining HTML-string fields
// are the richText outputs (summary_html, …) and projects_html, rendered
// with set:html.
//
// Implementation is split by domain under src/lib/viewmodels/; this barrel
// is the single import path for pages (components may import a helper such as
// nowrapE2E from its module directly).
export { byDateDesc, dateFmtFor, nameInitials, buildAuthor, buildAuthors } from './viewmodels/shared.js';
export { buildPublicationViewModels } from './viewmodels/publications.js';
export { buildEducationViewModels, buildExperienceViewModels, buildAwardViewModels, buildLanguageViewModels } from './viewmodels/experience.js';
export { buildProjectViewModels } from './viewmodels/projects.js';
export { buildThesisViewModels } from './viewmodels/theses.js';
export { buildTeachingRecord } from './viewmodels/teaching.js';
export { buildHomeViewModel, nowrapE2E } from './viewmodels/home.js';
export { buildPublicationsJsonLd, personId, websiteId } from './viewmodels/structured-data.js';
