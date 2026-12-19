// Teaching summary view model — the degrees and subjects taught, from
// data/teaching/courses.yaml, each with its school (logo + name key) and the
// number of academic years it was taught.
// Names are translated per language (`full_en`/`full_it`, `subject_names`),
// falling back to the certificate's official Spanish title. Each item is counted once however many years or degrees it spans;
// lists are ordered by how often they were taught.
const LOCALES = { en: 'en-GB', es: 'es-ES', it: 'it-IT' };

// The page's source line: certificate date and the first/last academic year,
// plus the last year when it is only scheduled (status `programmed`).
function buildSource(record, lang) {
  const years = record.courses.map((c) => c.year).sort();
  const last = record.courses.find((c) => c.year === years[years.length - 1]);
  const when = record.source_date ? new Date(`${record.source_date}T00:00:00Z`) : null;
  const date = when
    ? new Intl.DateTimeFormat(LOCALES[lang] ?? 'en-GB', { dateStyle: 'long', timeZone: 'UTC' }).format(when)
    : '';
  return {
    date,
    from: years[0] ?? '',
    to: years[years.length - 1] ?? '',
    scheduled_year: last?.status === 'programmed' ? last.year : '',
  };
}

export function buildTeachingRecord(record, lang) {
  const degreeDefs = record.degrees ?? {};
  const schools = record.schools ?? {};
  const subjectSchools = record.subject_schools ?? {};
  const subjectNames = record.subject_names ?? {};
  const subjectName = (es) => (lang && subjectNames[es]?.[lang]) || es;
  const degreeName = (d, id) => (lang && d?.[`full_${lang}`]) || d?.full || id;
  const school = (id) => (id && schools[id] ? { id, logo: schools[id].logo } : null);

  const subjectCount = new Map();
  const degreeCount = new Map();
  const subjectYears = new Map();
  const degreeYears = new Map();
  const subjectLevels = new Map(); // subject -> levels it was taught at ('grado' | 'master')
  const add = (map, key, year) => map.set(key, (map.get(key) ?? new Set()).add(year));
  for (const course of record.courses) {
    for (const item of course.teaching) {
      subjectCount.set(item.subject, (subjectCount.get(item.subject) ?? 0) + 1);
      add(subjectYears, item.subject, course.year);
      for (const g of item.degrees) {
        degreeCount.set(g.id, (degreeCount.get(g.id) ?? 0) + 1);
        add(degreeYears, g.id, course.year);
        add(subjectLevels, item.subject, degreeDefs[g.id]?.level ?? 'grado');
      }
    }
  }
  const byFrequency = (a, b) => b[1] - a[1] || String(a[0]).localeCompare(String(b[0]), 'es');
  const subjects = [...subjectCount].sort(byFrequency).map(([name]) => ({
    name: subjectName(name),
    school: school(subjectSchools[name]),
    years: subjectYears.get(name).size,
    // Bachelor's first, then master's, whichever the subject reached.
    levels: ['grado', 'master'].filter((l) => subjectLevels.get(name)?.has(l)),
  }));
  const degrees = [...degreeCount].sort(byFrequency).map(([id]) => ({
    name: degreeName(degreeDefs[id], id),
    level: degreeDefs[id]?.level ?? 'grado',
    school: school(degreeDefs[id]?.school),
    years: degreeYears.get(id).size,
  }));
  return { subjects, degrees, years: record.courses.length, source: buildSource(record, lang) };
}
