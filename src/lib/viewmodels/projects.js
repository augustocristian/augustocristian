// Funded-project view models (projects timeline page).
import fs from 'node:fs';
import path from 'node:path';
import { localize } from '../i18n.js';
import { isEmpty } from '../richtext.js';
import { dateFmtFor } from './shared.js';

const LOCALES = { en: 'en-GB', es: 'es-ES', it: 'it-IT' };

// Intrinsic size so <img> gets width/height: the root <svg> attributes, or the PNG header (IHDR).
function imageSize(rel) {
  try {
    const b = fs.readFileSync(path.join(process.cwd(), 'public', rel));
    if (/\.svg$/i.test(rel)) {
      const root = b.toString('utf8').match(/<svg\b[^>]*>/i)[0];
      const attr = (name) => Math.round(Number(root.match(new RegExp(`\\s${name}="([\\d.]+)(?:px)?"`))[1]));
      return { w: attr('width'), h: attr('height') };
    }
    return { w: b.readUInt32BE(16), h: b.readUInt32BE(20) };
  } catch { return { w: undefined, h: undefined }; }
}

export function buildProjectViewModels(projects, lang, t) {
  const dateFmt = dateFmtFor(t);
  const money = new Intl.NumberFormat(lang === 'en' || !lang ? 'en-US' : LOCALES[lang] || 'en-US',
    { style: 'currency', currency: 'EUR', maximumFractionDigits: 0 });
  return [...projects]
    .sort((a, b) => (a.date_start < b.date_start ? -1 : a.date_start > b.date_start ? 1 : 0))
    .map((project) => {
    const size = imageSize(project.image);
    return {
      ...project,
      amount:       project.amount_eur != null ? money.format(project.amount_eur) : '',
      image_w:      size.w,
      image_h:      size.h,
      image_adapt:  Boolean(project.image_adapt),
      title:        localize(project, 'title', lang)        || project.title,
      full_title:   localize(project, 'full_title', lang)   || project.full_title,
      funding_body: localize(project, 'funding_body', lang) || project.funding_body,
      partners:     localize(project, 'partners', lang)     || project.partners,
      researchers:  localize(project, 'researchers', lang)  || project.researchers,
      role:         localize(project, 'role', lang)         || project.role,
      date_range: dateFmt.dateRange(project.date_start, project.date_end),
      has_amount: project.amount_eur != null,
      has_role: !isEmpty(localize(project, 'role', lang) || project.role),
    };
    });
}
