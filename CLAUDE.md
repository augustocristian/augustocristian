# CLAUDE.md — Augusto's Research Website

This file documents the architecture, data schemas, and build process for this static research website.
**`README.md` and `LICENSE.md` are managed separately and must never be edited by tooling or Claude.**

---

## Overview

Static site built with **Astro** (zero client JS by default). No CMS, no bespoke build script.

- **Data**: YAML files under `data/` define all content (publications, projects, profile, …).
- **Pages/components**: `.astro` files under `src/pages/`, `src/components/`, `src/layouts/`.
- **Build**: `astro build` renders everything to `dist/` (gitignored). CI rebuilds and runs `npm run check` on every push to `main`.
- **Languages**: English (`/`), Spanish (`/es/`), Italian (`/it/`) — UI strings in `data/i18n/`, content fields use `_es` / `_it` suffixes.

---

## Quick start

```sh
npm install          # first time only
npm run dev          # dev server with hot reload at http://localhost:4321
npm run build        # generate dist/
npm run preview      # serve the production build locally
npm run check        # data + build gates (run after a build; CI runs it too)
```

Node 22 (`.nvmrc`).

Or combine build + preview (Windows): `scripts/deploy.ps1` — serves at http://localhost:8080 (next free port if taken; `-BuildOnly` skips the server)

---

## Directory layout

```
astro.config.mjs            # Astro config: site URL, trailingSlash, compressHTML, cite-bib, CSS asset name (site.<hash>.css)
tsconfig.json               # editor/tooling support (astro/tsconfigs/base)
.nvmrc                      # Node 22 — read by CI (setup-node); package.json engines ">=22.12"
netlify.toml                # Netlify build (npm run build → dist, NODE_VERSION 22)
data/
  profile.yaml              # name, tagline, photo, organisations (hero roles), research themes (home), interests,
                            # social links, bio, localized licence footer
  education.yaml            # degrees (list)
  experience.yaml           # work history (list)
  awards.yaml               # certifications, one row per credential family (list)
  languages.yaml            # spoken languages (list)
  coauthors/<key>.yaml      # one file per co-author (name + URL + optional avatar)
  publications/<ID>/
    <ID>.yaml               # publication metadata (type, authors, date, links, tags…)
    <ID>.bib                # BibTeX (parsed for venue/doi; served at /cite/<ID>.bib)
  i18n/{en,es,it}.yaml      # UI strings — same keys, same order, in all three files
  projects/<ID>.yaml        # one file per funded project
  teaching/
    courses.yaml            # the teaching record (source of the summary lists; see the Teaching section)
    tfgs/<ID>.yaml          # one file per Final Degree Project
    tfms/<ID>.yaml          # one file per Master Degree Project
src/
  integrations/
    cite-bib.mjs            # emits /cite/<ID>.bib into dist/ + serves them on the dev server
  lib/
    i18n.js                 # LANGS, loadI18n, localize(), langStaticPaths, langLinks, date fmt
    data.js                 # cached YAML loaders (BOM-tolerant) for everything under data/
    viewmodels.js           # barrel re-exporting every view-model builder — pages import from here
    viewmodels/
      shared.js             # byDateDesc, date formatting, author-chip HTML
      structured-data.js    # schema.org nodes shared by pages (site/person ids, publications CollectionPage)
      publications.js       # publication rows/overlay (title_lang/abstract_lang, venue, related, projects)
      home.js               # home page: Research band themes + evidence rows, selected/latest rows, nowrapE2E()
      experience.js         # education, work history (+ teaching chips from courses.yaml), awards, languages
      projects.js           # funded-project cards
      theses.js             # TFG/TFM lists + filter facets (async — Gravatar lookups)
      teaching.js           # teaching record -> subject/degree lists, counts, source line
    gravatar.js             # build-time Gravatar check (SHA-256, cached, offline-safe)
    richtext.js             # mini-markdown for YAML fields ([link](url), _em_, "- " bullets)
    bibtex.js               # minimal BibTeX parser (venue, doi, LaTeX accents)
    icons.js                # loadIcon(name) — inline SVG from public/img/icons
  layouts/
    BaseLayout.astro        # the only layout: <head> (SEO, hreflang, Open Graph/X, JSON-LD, favicons,
                            # theme FOUC guard), skip link, Header, Footer, CSS import, client script entry
  components/
    Header.astro            # sticky nav (GIIS logo, links, direct GitHub link), theme toggle, mobile sheet
    LangSwitcher.astro      # EN/ES/IT segmented control (3 real links; "bar" in the header, "menu" in the sheet)
    Footer.astro            # page links, social icons, licence line
    FontLinks.astro         # preload of the self-hosted Inter (latin) file
    PageHeader.astro        # inner-page header: h1 + optional description
    SectionHead.astro       # section heading: h2 + optional action button (used by Experience)
    SocialLinks.astro       # social icon row from profile.yaml (footer)
    LinkButtonRow.astro     # row of small icon buttons ({url,label,icon_svg} array)
    AuthorAvatar.astro      # circular avatar (photo or initials) for one author
    AuthorChip.astro        # avatar + name chip ({name,url,avatar_path,initials,bold})
    AuthorList.astro        # comma-separated AuthorChip list
    FilterBar.astro         # shared faceted-filter panel/sidebar (publications + TFG/TFM lists)
    PubBadges.astro         # classification chips (identifier/Core/quartile/arXiv)
    PubCardHead.astro       # shared row head: title + badges + authors + venue line
    PubCard.astro           # full publication row (publications page)
    PubDetailTemplate.astro # inert <template> cloned into the detail <dialog> by JS
    ThesisSection.astro     # TFG/TFM filtered list (one merged section, Type facet)
    TimelineItem.astro      # education/work timeline entry (org slot + body slot)
    ProjectCard.astro       # funded-project gallery card (logo + status + title, <details> facts)
    TeachingRecord.astro    # teaching summary: stat row, source line, degree + subject lists
    home/
      Hero.astro            # name, role list (profile.organizations), lead, actions, reach row, portrait
      ResearchBand.astro    # one lead theme + minor themes, each with evidence rows (profile.research_themes)
      PubRow.astro          # compact, title-first publication row (selected/latest on the home page)
      ContactBand.astro     # closing band: one sentence, email + CV buttons, address
  pages/
    [...lang]/index.astro                       # homepage (undefined → /, 'es', 'it')
    [...lang]/publications/index.astro
    [...lang]/projects/index.astro
    [...lang]/experience/index.astro
    [...lang]/teaching/index.astro              # teaching summary + supervised TFG/TFM list
    404.astro                                   # root 404.html (English shell + one block per language, noindex)
    sitemap.xml.js                              # multilingual sitemap endpoint
  styles/                   # CSS partials imported by styles/main.css (bundled by Vite)
    main.css  core/  layout/  home/  research/  experience/  projects/  teaching/
    research/filter-sidebar.css   # the whole .filter-bar--sidebar variant (publications), imported before publications.css
  scripts/                  # client JS, bundled by Astro from BaseLayout's <script>
    main.js                 # entry; inits controllers
    controller.js  model.js  view.js
public/                     # copied verbatim to dist/ — root-absolute URLs (/img/…, /fonts/…, /files/…)
  img/                      # org/ (logos), projects/, coauthors/, icons/, og/og-card.png (share card),
                            # profile.jpg + profile-{280,420,640}.webp
  fonts/                    # self-hosted Inter (latin + latin-ext woff2) and its OFL licence
  files/resume.pdf  favicon.ico  favicon-32.png  favicon-48.png  apple-touch-icon.png  robots.txt
scripts/
  deploy.ps1  deploy.sh     # npm install + build + optional preview
  checks/                   # `npm run check` — data and build gates (see "Quality gates")
dist/                       # GENERATED — gitignored, do not edit manually
```

---

## Build & performance notes

- **CSS**: `src/styles/main.css` is imported once in `BaseLayout.astro`; Vite resolves the whole `@import` chain into a single hashed stylesheet emitted as `_astro/site.<hash>.css` (`assetFileNames` in `astro.config.mjs`) — no `@import` waterfall.
- **Zero JS by default**: only `src/scripts/main.js` (theme/nav/filters/detail sheet/scroll reveal, a few KB) ships on every page.
- **Fonts**: **Inter is self-hosted** — `public/fonts/inter-latin.woff2` + `inter-latin-ext.woff2` (variable, wght 400–700, SIL OFL in `public/fonts/OFL.txt`), declared in `src/styles/core/fonts.css`. No request ever leaves the site (no Google Fonts). `components/FontLinks.astro` preloads only the latin file, and `font-display: optional` means the font never swaps after first paint; latin-ext loads on demand through `unicode-range`. Inter is only the fallback: the font stacks put the system fonts (SF Pro on Apple) first. `'Inter Fallback'` (same file) is local Segoe UI with `size-adjust` and line-box overrides matched to Inter, so a page where Inter arrives too late looks the same size as one that uses it.
- **Images**: `public/img/` holds web-sized copies only — sources are downscaled to what the CSS actually renders (avatars 96 px, hero 640 px, project art at most 800 px wide, organisation logos ≤ 15 KB) and the untouched originals live in `.image-originals/` (gitignored). The share card is `img/og/og-card.png` (1200×630). Everything below the fold carries `loading="lazy" decoding="async"`; the hero photo is the LCP element, so it stays eager with `fetchpriority="high"`. The hero `<picture>` picks `profile-280.webp` / `profile-420.webp` (up to 56.25em, 2x / 3x) or `profile-420.webp` / `profile-640.webp` (wider, 1x / 1.5x), with `profile.jpg` as fallback; regenerate all three when the photo changes. Project logos are shared where the funder banner is the same (`img/projects/ministeriocienciainov*.svg` + `.webp`).
- **FOUC prevention**: an inline `<script is:inline>` first in `<head>` applies the stored theme before CSS parses. **Never remove `is:inline`** — Astro would bundle/defer it and the flash returns.
- **Trailing slashes**: `trailingSlash: 'always'` + directory output format keep the exact URL scheme (`/publications/`, `/es/teaching/`, …).
- **compressHTML: true** in `astro.config.mjs` keeps classic whitespace collapsing — Astro 7's `'jsx'` default would strip the space between adjacent inline elements (icon + label buttons). Do not remove.
- **BibTeX URLs**: `/cite/<ID>.bib` files are written by the `cite-bib` integration (`src/integrations/cite-bib.mjs`), not by a page route — since Astro 6, dynamic endpoints with a file extension are incompatible with `trailingSlash: 'always'`.

### Head, SEO & sharing

All of it lives in `BaseLayout.astro` and is derived from `data/` — nothing is hand-copied per page.

- **Title/description**: home = `Name — <home_title>`, inner pages = `<page_*_title> · Name` (the `page_*_title` i18n keys are descriptive and separate from the visible `page_*_heading` h1); descriptions come from the `meta_desc_*` i18n keys (one per page and language, kept unique and 50–160 characters by `meta-lengths`).
- **Canonical + hreflang** (`en`, `es`, `it`, `x-default` → English) on every page except the 404, which is `noindex` and carries no canonical, hreflang or `og:url`.
- **Open Graph / X**: `og:*` from the page title/description, `og:locale` + alternates, the 1200×630 share card with its alt text (`og_image_alt`), `twitter:card=summary_large_image`. `twitter:site` is derived from the X link in `profile.social` — there is no separate handle field.
- **JSON-LD**: a `WebSite` node on every page; the home page adds `ProfilePage → Person` (`worksFor`/`affiliation` from the experience entries with no `date_end`, `memberOf` from `profile.organizations`, `alumniOf` from education, `sameAs` from `profile.social` minus `mailto:`, `knowsAbout` from `profile.interests`, `jobTitle` = i18n `profile_role`).
- **Structured data beyond Home**: `WebSite` (`@id` `/#website`, publisher = `/#person`) on every page; `BreadcrumbList` on inner pages (not Home, not 404); the publications pages add a `CollectionPage` with one `ScholarlyArticle` per paper (DOI as `identifier`/`sameAs` only when the `.bib` has one). Nodes are built in `src/lib/viewmodels/structured-data.js` and passed to `BaseLayout` through its `jsonLd` prop.
- **Favicons**: `favicon.svg` (the GIIS logo, viewBox cropped to the mark), `favicon.ico` (48), `favicon-32.png`, `favicon-48.png`, `apple-touch-icon.png` (180); `theme-color` per colour scheme.
- **Sitemap**: `src/pages/sitemap.xml.js` lists the 5 pages × 3 languages with `<lastmod>` (build date) and `xhtml:link` hreflang alternates (+ `x-default`); the 404 is absent. `public/robots.txt` is copied as-is.
- **404**: `src/pages/404.astro` → `dist/404.html` (GitHub Pages and Netlify serve it for unknown URLs): English shell, then one block per language linking to the five sections; the nav marks nothing as current there.
- **Accessibility shell**: a skip link to `#main` is the first focusable element; `<body data-new-tab>` carries the translated " (opens in a new tab)" text that `announceNewTab()` appends to `target="_blank"` links.

### Quality gates — `npm run check`

`scripts/checks/run.mjs [outDir=dist]` runs six small Node checks (shared helpers in `_lib.mjs`) and exits 1 if any fails. **CI runs it after the build and before the Pages upload**, so a broken data file or missing translation blocks the deploy. Run it locally after `npm run build`; to check a build made somewhere else, pass its folder (`node scripts/checks/run.mjs path/to/out`).

| Check | What it enforces |
|---|---|
| `i18n-parity` | `data/i18n/{en,es,it}.yaml` have the same keys in the same order |
| `courses-checksum` | every academic year in `courses.yaml` sums to its `official_total` |
| `data-links` | no two publications share a `links.pdf`; no `http://` URL anywhere in `data/**.yaml` |
| `banned-strings` | wording the copy review removed, "Internship" included (and mojibake such as `Ã©`), must not return |
| `meta-lengths` | on the built pages: `<title>` ≤ 60 (EN is an error, ES/IT a warning), description 50–160 and unique, every JSON-LD block parses; skipped when the output folder does not exist |
| `content-rendering` | on the built Experience pages the biography keeps one `<p>` per paragraph; the four ministry projects use the matching SVG `image` + WebP `image_preview`. It reads `dist/`, so build first |

Node is pinned to **22** (`.nvmrc` for CI, `NODE_VERSION` in `netlify.toml`, `engines` in `package.json`).

---

## Design system

**Direction — "Apple-HIG restraint".** Neutral grounds (dark `#000` / light `#F5F5F7`), grouped surfaces instead of navy, ONE accent (system blue), large confident display type with tight tracking, big continuous radii (10/14/20/28px, pill buttons), hairline separators, almost no shadow, full-width alternating bands, no uppercase eyebrows, no gradients/glow. Tokens live in `src/styles/core/tokens.css` (names kept from the previous system so page CSS still works; meanings are documented at the top of that file).

| Token group | Values |
|---|---|
| Surfaces | `--color-bg` page · `--color-bg-alt` alternate band · `--color-surface` card (re-pointed to `--color-surface-on-alt` inside `.section-alt`, so cards show on both bands) · `--color-surface-2` · `--color-fill` (gray capsule/track fill) · `--color-segment-thumb` · every colour token is declared ONCE with `light-dark()` (only `color-scheme` flips; needs Chrome 123 / Safari 17.5 / Firefox 120, no fallback palette on purpose) |
| Text/accent | `--color-text`, `--color-text-muted`; `--color-accent` = blue **text/ring** (dark `#2997FF`, light `#0066CC`); `--color-accent-fill` `#0071E3` = blue **fill** under `--color-on-accent` (white); `--color-accent-soft` tinted bg; `--color-ring` focus |
| Lines | `--color-border` hairline · `--color-border-strong` (≥3:1, control outlines; `prefers-contrast: more` promotes hairlines to it) |
| Type (fluid, 17px body) | `--step--1` footnote 13–14 · `--step-0` body · `--step-1` headline/title-3 · `--step-2` title-2 (h3) · `--step-3` title-1 (h2, up to 48) · `--step-4` display (hero h1, up to 84). Fixed UI sizes: `--text-callout` 16 · `--text-subhead` 15 · `--text-footnote` 13 · `--text-caption` 12 · `--text-caption-2` 11 (the floor) · `--text-stat` (teaching numerals, ≤52). Fonts: system stack first (`-apple-system`, SF Pro), **Inter** (self-hosted, `core/fonts.css`) as the fallback; mono is `ui-monospace`. |
| Shape | `--radius-sm/md/lg/xl` 10/14/20/28px, `--radius-pill` · `--shadow-2` hover lift, `--shadow-3` sheets/dialog (+ `--shadow-thumb*` for the segmented thumb); `.grouped` / `.grouped--inset` = the one grouped-list pattern (teaching lists, thesis list, sheet groups, project facts, publication list) |
| Layout | `--container-width` 1080px · `--header-height` 3.5rem · `--touch` 44px · bands = `.section` / `.section-alt` |
| Components | `.btn` (gray) `.btn-primary` (filled) `.btn-secondary` (tinted) `.btn-outline` (plain) — all pill, 44px, press = opacity; one capsule base (`.tag`, `.badge`, `.tr-item-tag`, `.thesis-degree`, `.degree-chip`, `.proj-code`, `.cert-code`…) with 2 sizes (13/12px) and 4 tones (neutral, muted, tinted, filled) — badges are neutral, no per-rank colour; `.card`, `.grouped` (grouped list; `.list-group` + `.list-row` remain for home/experience/404 rows that fade in); one shared disclosure chevron; breakpoints are em size classes documented at the top of `tokens.css` (45em / 56.25em / 30em, header-only 73em); filters are capsule toggles / round checkboxes; language switcher = segmented control; mobile menu = sheet with scrim (Esc / outside click closes, `controller.js › initNav`) |

**Contrast (WCAG AA, verified with a script; light/dark):** text/bg 15.5/19.3, muted/bg 5.5/8.2 (muted on the `--color-fill` capsule 5.2/5.0), accent text on bg/surface/soft ≥ 4.8, white on `--color-accent-fill` 4.7, neutral badges on `--color-fill` 5.2/5.0 (dark is just under 5:1, above 4.5:1), `--color-border-strong` on bg 3.3/6.4; `prefers-contrast: more` darkens muted text, accent and fill (not measured) and `forced-colors` maps active states to Highlight/HighlightText (not rendered). Never put white on `--color-accent` (text blue) — fills use `--color-accent-fill`. Re-run after editing tokens.

**Heading level ≠ heading size.** Levels keep each page's outline gap-free (card title is `h2` on a listing page, `h3` under a section head), so card CSS never keys off the element: rules are `.pub-card :is(h2, h3)` and pin an explicit `font-size`. Inner pages' `h1` is capped in `.page-header h1`; the display size is for the hero only.

Rules of thumb: borders are `var(--border-w) solid var(--color-border)`, shadows only from `--shadow-2/3/thumb` tokens (no literals), colours only from tokens (no literals outside `tokens.css`), durations/easings only from the motion tokens, blur only on the header, no text on glass. Buttons never lift on hover; cards do.

### DESIGN-NOTES (Apple HIG pages used)

- `buttons.md › Style/Content` — filled/tinted/gray/plain pills, one prominent action per view, press states, ≥44px. `segmented-controls.md › Best practices/Content` — language switcher + filter toggles (equal segments, short noun labels, ≤5 segments). `toolbars.md` — compact translucent header, logo · nav · tools. `sheets.md`/`modality.md` — mobile menu as a dismissible sheet.
- `typography.md › Conveying hierarchy`/`Supporting Dynamic Type` — weight+size hierarchy, rem-based fluid scale, 17px body. `color.md`, `dark-mode.md` — semantic tokens, both themes together, one accent. `accessibility.md › Vision` — 4.5:1 text, 3:1 non-text, no colour-only state (active = fill + weight).
- `layout.md`/`lists-and-tables.md › Style` — adaptive-by-width layout, grouped lists with hairline rows. `materials.md`/`liquid-glass.md` — blur only on the navigation layer, solid under `prefers-reduced-transparency`/`prefers-contrast`. `motion.md` — brief, optional, reduced-motion gated. Skill `assets/apple-style.css` + `references/web-build.md` for tokens/steps; `frontend-design`/`design-taste-frontend` for the point of view (type does the work, no ornament).
- **Projects & experience** (`collections.md`, `lists-and-tables.md › Style`, `disclosure-controls.md`, `images.md`): projects are a grid of large `<details>` cards (`.proj-card`) grouped Ongoing/Completed, newest first; the transparent logo (SVG or PNG) sits directly on the card (no plate, on either theme; `image_adapt: true` lightens a dark wordmark on the dark theme), details open as an inset grouped list. No timeline rail/dots.
- Experience = the classic vertical timeline (rail + dots, `TimelineItem.astro` / `styles/experience/experience.css`) for Education and Work, the certifications list (`.cert-*`) and a languages list; org and degree logos sit directly on the page with no backing plate; the open-ended role shows a `Current` capsule.
- Language names are localised via `name_es/name_it` in `data/languages.yaml`; the proficiency is the stored percentage printed as text next to a neutral bar.
- Reveal: `revealTargets()` reveals section heads, `.card-link`/`.proj-item`/`.timeline-item` cards (stagger first 6) and filtered-list containers.
- A11y pass: mobile filter panel closes on Esc (focus → pill) / outside tap, `aria-expanded` mirrored on the summary; author-name links get a 44px hit area on `(pointer: coarse)` via `::after`; pub dialog returns focus to the row's `.pub-open`. Contrast (`ct.mjs`, all pass): author name muted/surface 6.61 dark · 5.99 light; link accent/surface 5.64 · 5.57; initials accent/soft 4.83 · 4.82.
- Dates/amounts use `tabular-nums`; all disclosure summaries are ≥44px with a 3px inset focus ring; hover lift on cards uses `translate` per the motion contract.
- **Teaching** — `lists-and-tables.md › Style/Content`: the summary is a calm stat row (display numerals, tabular, footnote labels, hairline dividers — no tinted tiles) and a source line over two inset grouped lists (degrees, subjects); the level (Bachelor's/Master's) is a quiet gray capsule ≥13px on the subject rows. TFG/TFM = one grouped list, a row per project (year as plain numeral · student chip · headline title · degree capsule with logo · tinted pill buttons); hairlines come from `gap:1px` over a border-coloured container so filtering never leaves stray rules.
- `search-fields.md`/`segmented-controls.md`: the shared FilterBar is restyled only under `.thesis-section` (borderless, search field first via `order:-1`, capsule facets below); FilterBar.astro itself is untouched.
- Summary headings: one h2 per list (degrees, subjects) with a footnote caption (`teaching_*_caption` keys); no uppercase labels, no coloured borders.
- **Publications** — `lists-and-tables.md › Style` (one grouped surface, hairline TOP-border rows; the list is pulled up 1px so the first *visible* row's border is clipped, because filters hide rows) · `search-fields.md` (inline search above the list it searches; `data-search` on each row) · `segmented-controls.md` (Type/Quartile = equal-width track, Year = capsules, Authors = inset rows with trailing round check; `aria-pressed` set in `view.js`) · `sheets.md`/`modality.md` (detail `<dialog>` = 28px sheet, bottom sheet ≤720px, 44px close, grouped rows for abstract/links/projects/related, scrim blur with solid fallback). Row title is a real `.pub-open` button (made in `initPubDetail`) stretched over the row, so rows are keyboard-reachable.
- **Publication rows**: at every width (with scripting) they hide tags and the abstract disclosure; both are in the detail sheet. The page keeps the site-wide 1080px container (owner preference).
- **Author chips**: the separating comma is rendered INSIDE the chip (`AuthorChip sep`) — an avatar is an atomic inline, so a comma outside it could wrap alone onto the next line.
- **Home** (`home/home.css`, `components/home/`): hero with role list and reach row · Research band on `--color-bg-alt` (one lead theme, minor themes in two columns, evidence rows with the venue as plain text) · compact title-first publication rows (`.pub-row`, whole row = one link named by the title) · Contact band. `end-to-end` is wrapped in `.nw` (`nowrapE2E()`) so it never breaks at its hyphens.

### Skills used on this site

Four skills shape every UI or copy change (only `apple-design` and `frontend-design` are present under `.claude/skills/`, which is gitignored); five more design skills from the `design:` plugin were used for the reviews. When they disagree, the owner's rules win (blue accent, no logo plates, classic vertical timeline, Apple-HIG restraint), then HIG, then the taste skills.

| Skill | What it governs here | Where it shows |
|---|---|---|
| `apple-design` | Apple HIG: tokens, type scale, grouped lists, segmented controls, sheets, dark mode, contrast, 44px targets. Also the builder for new HTML/CSS in that style. | `core/tokens.css`, the whole component set, the DESIGN-NOTES above |
| `frontend-design` | A point of view instead of templated defaults: type does the work, no ornament, no gradients/glow. | hero, Research band, publication rows |
| `design-taste-frontend` | Brief-specific art direction, plain language, and the local responsive browser check (overflow, copy and layout gates). | the home redesign, the art-direction review, overflow sweeps |
| `taste-copywriting` | Ordinary-language copy: precise facts, sentence case, no invented claims, wording that survives phones and ES/IT. | `data/i18n/*`, the bio, tagline, Research and Contact copy |
| `design:ux-copy` | Labels, empty states, CTAs, consistent terms across EN/ES/IT. | button and filter labels, the terminology sheet in the copy review |
| `design:accessibility-review` | WCAG 2.1/2.2 AA audit: keyboard, screen-reader names, reflow at 320px and 200% text, forced colours. | the A11Y findings (sheet keyboard handling, `inert` menu, pager focus) |
| `design:design-critique` | Structured feedback on hierarchy, consistency and usability. | the art-direction review |
| `design:design-system` | Audit of tokens, breakpoints, repeated patterns and hardcoded values. | the design-system consolidation (wave B) |
| `design:user-research` | Audiences and jobs-to-be-done, and a validation plan for the copy. | the content/IA review |

Working notes live in `.claude/plans/` (gitignored, local), e.g. `review-2026-12-28.md` (findings, ticked tasks, and the open owner decisions in its section (c)).

---

## Motion

Defined in `src/styles/core/animations.css`; scroll-reveal JS in `src/scripts/controller.js`.

- **Hover/reveal contract**: interactive hover lifts animate the `translate` property (cards: `translate: 0 -2px` + `--shadow-2`; buttons only change fill); entrance/reveal animations animate `transform`. The two compose on the compositor — never set `translate` in a reveal rule or it kills the hover lift. The mirror rule matters just as much: `.reveal--card.is-visible` lands in the SAME style change that starts the reveal, so `opacity`/`transform` must keep `--dur-3` **and** `var(--reveal-delay)` there — putting them on `--dur-1` cuts every card's entrance to 150 ms and drops the stagger, and the grid snaps in instead of floating in. Only `translate`/`box-shadow` belong on the short duration.
- **Scroll reveal** (site-wide): IntersectionObserver-driven, **fires once** per element (`.reveal`/`.reveal--card` + `.is-visible`); cards in the same parent stagger by 0.08 s via `--reveal-delay`. Whether an element starts on screen is decided by the **observer's first callback**, never by measuring in JS: at `DOMContentLoaded` the layout is not final (images, filters), so a `getBoundingClientRect()` check puts elements on the wrong side of the fold — they get treated as already visible and never animate, worsening down long pages. Elements on screen at load are left untouched (no reveal classes at all, so `.card-link` keeps its own hover transition); the rest are hidden on that first callback and animated when scrolled to. Targets come from `revealTargets()` in `src/scripts/model.js`: section heads, `.card-link`/`.proj-item`/`.timeline-item`, plus the **containers** of filtered lists (never the `[data-filter-item]` items themselves — `initFilters` toggles their `display`, which would strand reveal-hidden items).
- **Print**: `animations.css` forces `.reveal`/`.reveal--card` visible under `@media print`, so rows never scrolled to still print.
- **No entrance animation above the fold**: hero and page headers paint in their final position (owner preference: the old rise-in read as a title jump).
- **Publication detail dialog**: opens/closes with a fade + rise via `@starting-style` + `transition-behavior: allow-discrete` (`publications.css`) — pure CSS progressive enhancement; unsupported browsers get the instant open/close.
- **Header scroll state**: `initHeaderScroll()` (rAF-guarded) toggles `.site-header.is-scrolled` → hairline appears.
- **No page transitions**: navigation is instant. A cross-document `@view-transition` crossfade was removed (owner report: letter spacing shifted on Windows when the snapshot gave way to live text) — do not add it or Astro's `<ClientRouter/>`.
- Everything is gated behind `prefers-reduced-motion: no-preference` (reveals, dialog animation, smooth scrolling).

---

## Content data model

### Profile — `data/profile.yaml`

| Field | Description |
|---|---|
| `name` | Full name — page titles, hero, footer, JSON-LD |
| `tagline` | The hero lead sentence (`tagline_es`, `tagline_it`) |
| `email`, `cv` | Hero and Contact-band buttons (`cv` is a path under `public/`, e.g. `files/resume.pdf`) |
| `photo` | Path under `public/` (e.g. `img/profile.jpg`) — hero portrait and JSON-LD `image` |
| `site_url` | Base URL — canonical/og/hreflang URLs and the sitemap |
| `organizations` | List of `{name, url, role}` — the hero's role list, one line per entry ("**Role**, Organisation"); entries without a localized `role` are not shown there. `name`/`role` accept `_es`/`_it`. Also feeds JSON-LD `memberOf`. |
| `research_themes` | List driving the home Research band: `{lead, title, summary, publications, projects}` (+ `_es`/`_it` on `title`/`summary`). The theme with `lead: true` is shown full width; `publications` are ids (the publication file name) either bare or `{id, label, meta}` — `label` replaces the title before ":" and `meta` replaces "Venue, year" in the evidence row; `projects` are ids of `data/projects/`. |
| `research_also` | One closing line under the band: `{text, publication, label}` (+ `_es`/`_it` on `text`) |
| `interests` | List of strings — JSON-LD `knowsAbout` (no longer rendered as tags) |
| `social` | List of `{icon, url, label}` — valid icons: `mail github linkedin x scholar orcid researchgate dblp`. The hero's reach row shows email + Scholar/ORCID/DBLP/GitHub; the footer shows all; the header's GitHub item and `twitter:site` read their URL from here. |
| `bio` | Multi-paragraph bio (`bio_es`, `bio_it`) rendered in "About me" on the Experience page. Supports `[text](url)`, `_emphasis_`, `- ` list lines |
| `footer` | `{copyright (+_es/_it), license_url}` — the localized licence line in the footer |

### Education — `data/education.yaml`

```yaml
- area: "PhD in Computer Science"            # + area_es / area_it
  institution: "University of Oviedo"        # + institution_es / institution_it
  institution_logo: "img/org/org-uniovi.svg" # optional
  date_start: 2020-09-01
  date_end: 2025-06-02       # blank = ongoing
  summary: >-                # + summary_es / summary_it
    Thesis: Title. [PDF](https://example.com)
  button:
    text: "View Thesis"      # + text_es / text_it
    url:  "https://example.com"
```

### Work experience — `data/experience.yaml`

```yaml
- position: "Assistant Professor"
  position_es: "Profesor Ayudante Doctor"
  position_it: "Professore Assistente"
  position_note: "80.2-A LOSU"           # optional muted line under the title (legal reference of a contract)
  company_name: "University of Oviedo"   # + _es / _it
  company_url:  "https://www.uniovi.es"
  company_logo: "img/org/uniovi.svg"     # path under public/; optional (legacy single logo)
  company_logos:                         # optional array — takes priority over company_logo
    - "img/org/uniovi.svg"
  location:     "Dept. of Computer Science"   # + _es / _it
  date_start: 2024-09-01
  date_end:   ""                         # empty = "Present"
  collaborator: bertolino                # optional key from data/coauthors/
  teaching_years: ["2025-2026"]          # optional — subjects and degree chips derived from courses.yaml
  teaching_degrees: [giisw]              # optional — degree ids by hand, for a period the certificate lacks
  teaching_subjects: ["Bases de Datos"]  # optional — official (Spanish) subject names by hand
  summary: >-                            # supports [url], _em_, "- " bullets
    - Teaching responsibility 1.
  summary_es: >-
    - Responsabilidad docente 1.
```

The subject and degree lists under a post are **not typed here**: `teaching_years` pulls every subject and degree of those academic years from `courses.yaml` (so Experience cannot drift from Teaching); `teaching_degrees`/`teaching_subjects` add them by hand. Degree chips use each degree's `short` (ES) / `short_en` / `short_it` and collapse the groups in `degree_groups` ("Industrial engineering degrees (6)"); subject names are localized through `subject_names`.

### Awards — `data/awards.yaml`

One entry per credential **family**, shown newest first as a grouped list:

```yaml
- title: "Microsoft Fundamentals certifications"   # + title_es / title_it
  awarder: "Microsoft"
  icon:    "img/org/org-microsoft.svg"              # optional
  url:     ""                                       # optional; summary is optional too
  date:    2024-06-01                               # single credential …
  items:                                            # … or several, each {code, title, url, date}
    - code: "PL-900"
      title: "Microsoft Certified: Power Platform Fundamentals (PL-900)"
      url:   "https://example.com/credential"
      date:  2022-05-01
```

A family with `items` shows its codes as small links and a date range (earliest – latest).

### Languages — `data/languages.yaml`

```yaml
- name: "Spanish"
  name_es: "Español"
  name_it: "Spagnolo"
  percent: 100          # printed as text ("75 %", locale-formatted) next to a neutral bar — no level words
```

### Co-authors — `data/coauthors/<key>.yaml`

```yaml
name: "Antonia Bertolino"
url:  "https://orcid.org/0000-0001-7571-5459"
avatar: "img/coauthors/bertolino.jpg"   # optional — circular chip avatar
```

The key `augusto` → bold **Cristian Augusto** (no link); must never be removed.

### Publications — `data/publications/<ID>/<ID>.yaml` + `<ID>.bib`

```yaml
type: conference          # "conference" or "journal"
authors:
  - augusto               # bold name, no link
  - moranjesus            # resolved from data/coauthors/
  - "Leticia Morales"     # plain string
date: 2026-09-15
venue_short: "CONF26 (C9)"  # identifier like (C9) extracted automatically for the ID chip
venue_name: "Full name of the conference or journal"   # optional (+ _es/_it); falls back to the BibTeX journal/booktitle
quartile: "Q1"              # journals only — filter + quartile chip
core: "A*"                  # conferences only — Core rank chip (A*, A, B, C)
location: "City, Country"   # + location_es / location_it
title: >-
  Full Paper Title
title_lang: es              # optional — language the base title is written in (default en)
abstract: >-
  Abstract text.
abstract_lang: es           # optional — same for the abstract
tags:
  - Software Testing
featured: false             # true → preferred highlight of its minor research theme on the home page
links:
  pdf:     "https://..."    # a repository landing page (handle/DSpace record) is labelled "Repository", not "PDF"
  slides:  "https://..."
  arxiv:   "https://arxiv.org/abs/..."   # shows arXiv chip + button
  code:    "https://..."
  dataset: "https://..."
  poster:  "https://..."
projects:
  - equavel               # reference to data/projects/<id>.yaml
```

**`.bib` conventions**: one entry per file, `@article` or `@InProceedings` with a fixed field order (article: author, journal, title, year, volume, ISSN, pages, doi, url, publisher; InProceedings: author, booktitle, series, title, year, volume, ISSN, pages, doi, url, publisher, address, month). Fields without a verified value stay as `{}`; no abstracts or other fields (the abstract lives in the YAML). Keys are `FirstAuthorVenueYear` in ASCII, without accents; text is UTF-8, not LaTeX escapes. Never invent a DOI, page range or volume.

**`title_lang`/`abstract_lang`**: paper titles and abstracts are not translated (no `title_es`/`abstract_es` in the data; `_es`/`_it` variants are still honoured if one is added), so on ES/IT pages the English text is marked `lang="en"` through the view-model fields `title_lang`/`abstract_lang` (the page language when a `_es`/`_it` variant exists, else `<field>_lang`, default `en`). Set `title_lang: es` on papers written in Spanish.

**Classification chips** (right of each row): identifier extracted from `venue_short` via regex `/(CX|JX)/`, `Core <rank>` from `core:`, quartile from `quartile:`, clickable `arXiv` chip when `links.arxiv` is set.

**Link buttons** are auto-generated from `links:`; DOI and BibTeX buttons are added automatically from the `.bib` file. Publication view models are built in `src/lib/viewmodels/publications.js` (`buildPublicationViewModels`, exported from the `viewmodels.js` barrel).

**Detail sheet**: clicking a row opens a `<dialog>` with the full abstract, project logo cards, links and the top-3 related publications by shared-tag overlap. `/publications/#<id>` deep links open the sheet (handled by `src/scripts/controller.js`); on the home page every row links to its sheet.

### Projects — `data/projects/<ID>.yaml`

```yaml
title: "PROJECT ACRONYM"
full_title: "Full descriptive title"      # + _es / _it
summary: "PID2026-123456XY"               # short code tag (grant code, etc.)
status: open                              # "open" → Ongoing; any other → Completed
date_start: 2026-01-01
date_end:   2028-12-31
image: "img/projects/<id>.svg"            # SVG (root width/height = display size, viewBox cropped to the art) or transparent PNG ≤ 800 px wide; the four ministry projects share img/projects/ministeriocienciainov*.svg
image_preview: "img/projects/<id>.webp"   # optional — lighter WebP served instead of `image` where supported
image_adapt: true                         # optional — dark wordmark: lightened on the dark theme
funding_type: administration              # administration | company
funding_body: "Ministry of Science"       # + _es / _it
amount_eur: 100000                        # optional number; formatted per locale ("€100,000")
partners: "University of Oviedo"          # + _es / _it
researchers: "Jane Doe, John Roe"
role: "Research team member"              # optional (+ _es / _it)
```

### GitHub link

There is no GitHub page. The header nav item (`nav_github`) links **directly** to the GitHub profile — the URL is read from the `github` entry of `social` in `data/profile.yaml` (`Header.astro`), opens in a new tab (`target="_blank" rel="noopener"`) and carries a CSS-only `↗` (`.nav-external::after`, `layout/header.css`) so no extra text is needed. The footer social row and the hero's reach row link to the same URL.

## Internationalisation (i18n)

Three languages: English (`/`), Spanish (`/es/`), Italian (`/it/`). No i18n library — routing uses the `src/pages/[...lang]/` rest parameter: `getStaticPaths()` (via `langStaticPaths()` in `src/lib/i18n.js`) yields `undefined` (EN at root), `'es'`, `'it'`.

### UI strings — `data/i18n/<lang>.yaml`

Each file is organised by page with YAML comments. Section order is the same across all three files. To rename a label: edit the key in all three files.

### Translatable content fields

Any content field supports `_es` / `_it` override suffixes, resolved by `localize(obj, field, lang)` from `src/lib/i18n.js`:

```yaml
bio: "English bio…"
bio_es: "Bio en español…"
bio_it: "Bio in italiano…"
```

---

## Internationalisation rules (mandatory — all content)

These rules apply to every content change in: profile, experience, education, awards, projects, publications and teaching. **Teaching names are translated too** (owner decision, 2026-12-18): in `data/teaching/courses.yaml` the Spanish subject and degree names are the certificate's own official wording and **must match the certificate exactly**, while the English and Italian names live next to them (`full_en`/`full_it`, `short_en`/`short_it`, `subject_names`, `degree_groups.*.short_en/_it`). Everything the page says *about* them lives in `data/i18n/`.

### Rule 1 — Every new content entry must be fully translated

When adding or editing a YAML file in `data/`, **always provide `_es` and `_it` variants** for every human-readable field (`title`, `summary`, `abstract`, `location`, `position`, `full_title`, …). Fields that do NOT need translation: `id`, `date_*`, `url`, `event_url`, `image`, `links`, `lat`, `lng`, `authors`, `tags`, `type`, `featured`, acronyms, proper nouns. Exception: paper titles and abstracts keep the paper's own language (marked with `lang` through `title_lang`/`abstract_lang`), and the Spanish names in `courses.yaml` are the certificate's wording.

### Rule 2 — i18n files must stay in perfect sync

All three files (`en.yaml`, `es.yaml`, `it.yaml`) must always have **exactly the same set of keys** in the same section order. When adding any new UI key, add it to all three files at once.

### Rule 3 — Components must never contain hardcoded English text

All static text visible to users in `.astro` components must use an i18n variable (`t.key_name`), including `aria-label`, `placeholder`, `alt`, and empty-state messages. Exception: purely technical values (CSS class names, ARIA roles, `type` attributes).

### Rule 4 — Always use `localize()` for content fields

Never access a content field directly when a translated variant might exist. Use `localize(obj, 'fieldName', lang)` from `src/lib/i18n.js` in view models and page frontmatter.

### Verification checklist before committing content changes

- [ ] New YAML file has `_es` and `_it` for all human-readable fields
- [ ] Any new i18n key appears in all three `data/i18n/*.yaml` files
- [ ] No hardcoded English text added to components
- [ ] `npm run build` and `npm run check` pass without errors

### Adding a new language

1. Create `data/i18n/<code>.yaml` (copy `en.yaml` as starting point).
2. Add `{ code: '<code>', prefix: '/<code>/' }` to `LANGS` in `src/lib/i18n.js`.
3. Extend `langLinks()` in `src/lib/i18n.js` and the hreflang tags in `BaseLayout.astro`.
4. Run `npm run build`, then `npm run check`.

---

## Teaching

One page, `/teaching/`, in two parts: the **teaching summary** (`TeachingRecord.astro`) and the **supervised-projects list** (TFG/TFM, `ThesisSection.astro`). There are no per-subject pages — course materials, lesson content, planning tables, `.ics` export and the embeddable subject view were all removed; if they ever come back, they come back as their own thing rather than by reviving the old subject collection. The page also carries a Contact-style invitation to supervise (`teaching_supervision_note`, with the owner's address as a visible `mailto:` link). The section id `docencia` is kept as the anchor of the summary.

### Teaching record — `data/teaching/courses.yaml`

Transcribed from the official teaching certificate (Universidad de Oviedo). **The source PDF is not in the repository and must never be committed** — it carries a national ID number. (`source:`/`source_date:` in the YAML name it only for provenance.)

The unit is a **delivery**: one subject in one academic year. A delivery can reach several degrees; that is one class with several audiences, so **its hours are counted once**, not once per degree. This is not a modelling preference — it is what makes the numbers reconcile: summing the certificate's rows for 2025-2026 gives 376 h, while the certificate's own yearly total is 186 h.

```yaml
source_date: "2026-09-08"         # certificate reference date — printed in the page's source line

degrees:                          # id -> labels + level + school
  giitin:
    short: "Ing. Informática en TI"            # ES chip label (Experience page); short_en / short_it for EN / IT
    full:  "Grado en Ingeniería Informática en Tecnologías de la Información"   # official ES name — as in the certificate
    full_en: "Degree in Informatics Engineering in Information Technology"       # translated (owner decision 2026-12-18)
    full_it: "Laurea in Ingegneria Informatica nelle Tecnologie dell'Informazione"
    level: grado                   # grado | master → "Bachelor's" / "Master's" capsule on the subject rows
    school: epi                    # key of `schools` (logo)

degree_groups:                    # several degrees collapsed into one chip on the Experience page
  industrial: { members: [mecanica, electrica, …], short: "…", short_en: "…", short_it: "…" }
schools:         { epi: { logo: "img/org/org-epigijon.svg" } }
subject_schools: { "Tecnologías Web": epi }                                   # school shown under each subject
subject_names:   { "Tecnologías Web": { en: "Web Technologies", it: "Tecnologie Web" } }   # ES key = certificate name

courses:
  - year: "2025-2026"
    status: delivered             # delivered | programmed (scheduled, not yet fully taught)
    position: "Profesor Ayudante Doctor LOSU"
    official_total: 186.0         # the certificate's "Horas Curso" — the check value
    teaching:
      - subject: "Tecnologías Web"   # official Spanish name
        shared: true              # "docencia compartida" (the certificate's *)
        english: true             # optional
        theory: 0.0
        practice: 98.0
        hours: 98.0
        degrees: [{ id: giitin, year: 4 }, { id: master_ii, year: 1 }]
```

**`official_total` is a checksum, not decoration.** Every year's `hours` must sum to it; all seven do. After editing this file run `node scripts/checks/courses-checksum.mjs` (it is also part of `npm run check`).

Current record: **1 417,2 h · 30 deliveries · 11 subjects · 12 degrees · 7 academic years** (2019-2020 → 2026-2027; 2021-2022 is absent because no teaching was assigned; 2026-2027 is scheduled, and the page's source line says so). The total hours are not shown on the page.

### The summary — `components/TeachingRecord.astro`

Built by `buildTeachingRecord()` (`src/lib/viewmodels/teaching.js`, exported from the barrel) from `courses.yaml` for the page language:

1. a **stat row** with three counts (subjects, degrees, academic years — each counted once however many years/degrees it spans);
2. a **source line**: certificate date, first–last academic year, and "scheduled" for a `programmed` last year;
3. a **degree list** and a **subject list**, each row = school logo + translated name + school name + "years taught", ordered by how often it was taught. Only the first three rows of each list show; one shared `<details>` ("Show more") under both lists reveals the rest of each (`:has()`, no JS). Rows are `TeachingItem.astro`. The **level capsules (Bachelor's / Master's) are on the SUBJECT rows** (one per level the subject was taught at); degree rows name their level in the degree itself.

There are no charts, filters or hour tables; the hours stay in `courses.yaml` as the source of truth. Styles: `styles/teaching/teaching.css` (`.tr-*`).

### TFG / TFM files — `data/teaching/tfgs/<ID>.yaml`

```yaml
title: "Title of the Project"            # + title_es / title_it
student: "Student Full Name"
year: 2024
degree: "Degree in Informatics Engineering in Information Technology"                 # optional — chip on the row + filter facet
degree_es: "Ingeniería Informática en Tecnologías de la Información"
degree_it: "Ingegneria Informatica nelle Tecnologie dell'Informazione"
degree_logo: "img/org/org-epigijon.svg"             # optional — school logo inside the degree chip
institution_logo: "img/org/org-uniovi.svg"          # optional — row logo + filter facet
cosupervisor: moranjesus                            # optional — key from data/coauthors/
keywords: []                                        # optional — Keywords filter facet
abstract: ""                                        # optional (+ abstract_es / _it)
documentation: "https://..."                        # optional — "Documentation" button
repo: "https://github.com/..."                      # optional — "Repository" button
email: "student@example.com"                        # optional — Gravatar lookup (see below)
linkedin: "https://www.linkedin.com/in/example/"    # optional — student name links here
```

- The **Documentation/Repository buttons** are fully wired end-to-end (`ThesisSection.astro`, `theses.js`, i18n keys `teaching_documentation`/`teaching_repository`) — filling the URLs above is all it takes for them to appear; empty strings render nothing.
- **Student avatars**: when `email:` is set, the build SHA-256-hashes the trimmed+lowercased address and checks Gravatar (`?d=404`) via `src/lib/gravatar.js`. Students with a Gravatar get their photo; everyone else gets the initials avatar. Only the hash is ever published — never the address. Lookups are promise-cached per email (one HEAD request each per build) and any network failure falls back to initials, so **offline builds never break**. This is the only build-time network access on the site (`buildThesisViewModels` is async because of it).
- **LinkedIn**: when `linkedin:` is set, the student's name in the row links to it (rendered through `AuthorChip`).

---

## Build internals

`astro build` (config in `astro.config.mjs`):

1. Pages under `src/pages/[...lang]/` render every route × 3 languages (`langStaticPaths()`); `src/pages/404.astro` renders the root `404.html`.
2. YAML is loaded through the cached loaders in `src/lib/data.js`; view models are built per language in `src/lib/viewmodels/` and imported through the `src/lib/viewmodels.js` barrel (localization, date formatting, BibTeX venue/doi, related-pubs, chips).
3. The `cite-bib` integration (`src/integrations/cite-bib.mjs`) writes `/cite/<ID>.bib` verbatim into `dist/` at `astro:build:done` (and serves the same URLs via dev-server middleware). `src/pages/sitemap.xml.js` emits the multilingual sitemap; `public/robots.txt` is copied as-is.
4. `public/` (img, fonts, files, favicons, robots.txt) is copied verbatim; CSS and client JS are bundled/hashed into `dist/_astro/`.

---

## JavaScript architecture

Client scripts live in `src/scripts/` and are bundled by Astro from the `<script>` tag in `BaseLayout.astro`.

```
main.js        — entry point; initializes all controllers on DOMContentLoaded
controller.js  — app logic: initTheme, announceNewTab, initNav, initHeaderScroll, initFilters,
                 initFilterDisclosure, initPubDetail, initScrollReveal
model.js       — reads DOM state; returns plain data objects
view.js        — pure DOM mutations; never reads state
```

- **`initTheme()`**: the toggle's label names the **action** ("Switch to light/dark theme", from `data-label-to-light`/`-to-dark` set by `Header.astro`, so no copy lives in the script). Picking the theme that equals the OS preference deletes the stored choice, so the site **returns to "follow system"** (and follows later OS changes). It re-reads the stored theme on a Back/Forward restore (`pageshow`) and on the `storage` event from another tab, and still toggles when the browser blocks storage.
- **`announceNewTab()`**: adds "(opens in a new tab)" (text from `<body data-new-tab>`) to every `target="_blank"` link, including those cloned into the sheet: to the `aria-label` when the link has one, else as visually hidden text. `mailto:` links open in the same tab.
- **`initNav()`**: the mobile menu is a **sheet**: while open, `main`, `footer` and the skip link are `inert`, Tab is trapped inside the header, Esc or an outside tap closes it and focus returns to the toggle.
- **`initFilters()`** is one generic engine for every `FilterBar.astro` on the page: each `[data-filter-root]` filters the `[data-filter-item]` children of its `data-target` list. An item matches a facet when its space-separated `data-<facet>` values intersect the active set (OR within a facet, AND across facets); the optional text input substring-matches `data-<searchField>`. With `data-page-size` set (publications page, `pageSize={10}`; TFG/TFM list, 5, with a `[data-page-size-for]` select offering 5/10/20/All), matched items are paginated client-side: the pager renders into `[data-pager-for="<target>"]` with **First / Previous / numbered pages / Next / Last** (translated names from the pager's `data-label-*`, `aria-current="page"` on the active page) and the visible range into the `.filter-range`/`.filter-count-n` spans of `[data-count-for="<target>"]`. A **"skip to results"** link in each filter bar jumps to that results line (the publications page passes `skipHref="#publications-results"`). On the publications list only, the state is kept in the URL (`q`, one parameter per facet value, `page`) with `history.replaceState`, other parameters are preserved and the language links carry the same query; TFG/TFM student searches stay local.
- **`initFilterDisclosure()`**: the filter `<details>` is collapsible on phones (open and fixed above 56.25em) and long facets (`data-collapse-after`) sit behind a "Show all" toggle; markup ships fully open so everything works with JS off. The mobile panel closes on Esc (focus → pill) / outside tap.
- **`initPubDetail()`**: the detail `<dialog>` sheet. The row title becomes a real `.pub-open` button; the sheet is named by the paper's title (`aria-labelledby`); a `hashchange` listener opens/updates/closes it, so deep links, Back/Forward and the **Related rows** (plain `#id` links) all swap the content in place and **move focus to the new title**; closing by any route returns focus to the row's `.pub-open` and drops the paper hash.
- **`initScrollReveal()`** runs site-wide (skipped under `prefers-reduced-motion: reduce`); reveal targets and the filtered-list container rule live in `revealTargets()` (`model.js`).
- **FilterBar variants**: default `panel` (horizontal boxed bar — TFG/TFM list) and `sidebar` (vertical checkbox groups used by the publications page: left column on desktop via `.pub-layout`, stacked on top below 900px).

No page-specific scripts: only `src/scripts/main.js` ships.

### FOUC prevention

An inline synchronous `<script is:inline>` in `BaseLayout.astro`'s `<head>` reads `localStorage.getItem('theme')` and sets `data-theme` on `<html>` before CSS parses. Do not remove `is:inline` or move the script.

---

## CI/CD

**GitHub Pages** — `.github/workflows/publish.yaml` triggers on push to `main`:
`npm ci` (Node from `.nvmrc`) → `npm run build` → **`npm run check`** → upload `./dist` → deploy Pages.

**Netlify** — `netlify.toml`: `command = "npm run build"`, `publish = "dist"`, `NODE_VERSION = "22"` (the checks are not run there).

No pipeline changes needed when adding new content — just push data files to `main`.

---

## Files not managed by this tooling

- **`README.md`** — never edited by Claude or build scripts.
- **`LICENSE.md`** — never edited by Claude or build scripts.
- **`LEEME.md`** — Spanish quick-start; update manually if the build process changes.
