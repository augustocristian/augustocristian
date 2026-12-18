// Experience-page view models: education, work history and awards.
import { localize } from '../i18n.js';
import { isEmpty, richText } from '../richtext.js';
import { dateFmtFor, buildAuthor, byDateDesc } from './shared.js';
import { loadCourses } from '../data.js';

const LOCALES = { en: 'en-GB', es: 'es-ES', it: 'it-IT' };

// ── Subjects and degree chips, derived from data/teaching/courses.yaml ──────
// An entry lists `teaching_years` (academic years in the certificate) and gets
// exactly the subjects and degrees of those years, so Experience cannot drift
// from Teaching. `teaching_subjects` / `teaching_degrees` name them by hand for
// a period the certificate does not cover. ES subject names are the official
// ones; EN/IT come from `subject_names`.
function teachingFor(exp, courses, lang) {
  const defs = courses.degrees ?? {};
  const groups = courses.degree_groups ?? {};
  const schools = courses.schools ?? {};
  const subjectNames = courses.subject_names ?? {};
  const subjectIds = [];
  const degreeIds = new Set(exp.teaching_degrees ?? []);
  for (const s of exp.teaching_subjects ?? []) if (!subjectIds.includes(s)) subjectIds.push(s);
  for (const year of exp.teaching_years ?? []) {
    const course = courses.courses.find((c) => c.year === year);
    for (const item of course?.teaching ?? []) {
      if (!subjectIds.includes(item.subject)) subjectIds.push(item.subject);
      item.degrees.forEach((g) => degreeIds.add(g.id));
    }
  }
  const pick = (obj, base) => (lang === 'es' ? obj[base] : obj[`${base}_${lang}`]) || obj[base] || '';
  const logo = (id) => (id && schools[id]?.logo) || '';
  const chips = [];
  const done = new Set();
  for (const id of Object.keys(defs)) {
    if (!degreeIds.has(id)) continue;
    const group = Object.entries(groups).find(([, g]) => g.members.includes(id));
    const l = logo(defs[id].school);
    if (group) {
      if (done.has(group[0])) continue;
      done.add(group[0]);
      const n = group[1].members.filter((m) => degreeIds.has(m)).length;
      chips.push({ name: n > 1 ? `${pick(group[1], 'short')} (${n})` : pick(defs[id], 'short'), logo: l, has_logo: !!l });
    } else {
      chips.push({ name: pick(defs[id], 'short'), logo: l, has_logo: !!l });
    }
  }
  const subjects = subjectIds.map((es) => ({ name: (lang !== 'es' && subjectNames[es]?.[lang]) || es }));
  return { subjects, degrees: chips };
}



export function buildEducationViewModels(education, lang, t) {
  const dateFmt = dateFmtFor(t);
  return education.map((edu) => {
    const summary = localize(edu, 'summary', lang) || '';
    const buttonText = edu.button
      ? (localize(edu, 'button_text', lang) || edu.button.text)
      : '';
    return {
      ...edu,
      area: localize(edu, 'area', lang) || edu.area,
      institution: localize(edu, 'institution', lang) || edu.institution,
      institution_logo: edu.institution_logo || '',
      has_institution_logo: !isEmpty(edu.institution_logo),
      date_range: dateFmt.dateRange(edu.date_start, edu.date_end),
      has_summary: !isEmpty(summary),
      summary_html: richText(summary),
      has_button: !!edu.button,
      button: edu.button ? { text: buttonText, url: edu.button.url } : null,
    };
  });
}

export function buildExperienceViewModels(experience, lang, t, coauthors, courses = loadCourses()) {
  const dateFmt = dateFmtFor(t);
  return [...experience]
    .sort(byDateDesc('date_start'))
    .map((exp) => {
      const collabKey = exp.collaborator || '';
      const orgLogos = exp.company_logos
        ? exp.company_logos.map((p) => ({ path: p }))
        : exp.company_logo ? [{ path: exp.company_logo }] : [];

      const { degrees, subjects } = teachingFor(exp, courses, lang);

      return {
        ...exp,
        position: localize(exp, 'position', lang) || exp.position,
        company_name: localize(exp, 'company_name', lang) || exp.company_name,
        position_note: localize(exp, 'position_note', lang) || '',
        location: localize(exp, 'location', lang) || exp.location,
        date_range: dateFmt.dateRange(exp.date_start, exp.date_end),
        org_logos: orgLogos,
        has_org_logos: orgLogos.length > 0,
        degrees,
        has_degrees: degrees.length > 0,
        subjects,
        has_subjects: subjects.length > 0,
        has_teaching: subjects.length > 0 || degrees.length > 0,
        teaching_summary: `${t.exp_subjects_degrees} (${subjects.length})`,
        summary_html: richText(localize(exp, 'summary', lang) || ''),
        has_collaborator: !isEmpty(collabKey),
        collaborator: collabKey ? buildAuthor(coauthors, collabKey) : null,
      };
    });
}

// One row per credential family, newest first. A family with `items` (e.g. the
// Microsoft Fundamentals exams) shows its codes as small links and a date range.
export function buildAwardViewModels(awards, lang, t) {
  const dateFmt = dateFmtFor(t);
  const rows = awards.map((award) => {
    const summary = localize(award, 'summary', lang) || award.summary || '';
    const items = (award.items || []).map((i) => ({
      code: i.code, title: i.title, url: i.url || '', has_url: !isEmpty(i.url), date: i.date,
    }));
    const dates = (items.length ? items.map((i) => i.date) : [award.date]).map((d) => new Date(d).getTime());
    const first = new Date(Math.min(...dates));
    const last = new Date(Math.max(...dates));
    const date_formatted = first.getTime() === last.getTime()
      ? dateFmt.monthYear(last)
      : `${dateFmt.monthYear(first)} – ${dateFmt.monthYear(last)}`;
    return {
      ...award,
      title: localize(award, 'title', lang) || award.title,
      summary,
      items,
      has_items: items.length > 0,
      sort_key: last.getTime(),
      date_formatted,
      has_icon: !isEmpty(award.icon),
      has_url: !isEmpty(award.url),
      has_summary: !isEmpty(summary),
    };
  });
  return rows.sort((a, b) => b.sort_key - a.sort_key);
}

// Languages: localised name, and the stored value printed as text ("75 %").
export function buildLanguageViewModels(languages, lang) {
  const pct = new Intl.NumberFormat(LOCALES[lang] ?? 'en-GB', { style: 'percent', maximumFractionDigits: 0 });
  return languages.map((l) => ({
    name: localize(l, 'name', lang) || l.name,
    percent: l.percent,
    value_text: pct.format((l.percent ?? 0) / 100),
  }));
}
