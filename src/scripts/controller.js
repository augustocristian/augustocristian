// controller.js — application logic; wires model + view; attaches event listeners

import { filterItems, revealTargets } from './model.js';
import {
  showCard, hideCard, setCount,
  setActive, clearActive,
  scheduleReveal, triggerReveal,
} from './view.js';

// ── Theme ────────────────────────────────────────────────────────────────────
// The button's label names the ACTION (data-label-to-light / -to-dark, from
// Header.astro); without them it falls back to aria-pressed. The stored choice
// is dropped when it equals the OS preference, so the site follows the system again.
export function initTheme() {
  const html = document.documentElement;
  const btn  = document.getElementById('theme-toggle');
  if (!btn) return;
  const mq = globalThis.matchMedia('(prefers-color-scheme: dark)');

  function isDark() {
    const t = html.dataset.theme;
    if (t === 'dark')  return true;
    if (t === 'light') return false;
    return mq.matches;
  }

  function syncLabel() {
    const dark = isDark();
    const label = dark ? btn.dataset.labelToLight : btn.dataset.labelToDark;
    if (label) { btn.setAttribute('aria-label', label); btn.removeAttribute('aria-pressed'); }
    else btn.setAttribute('aria-pressed', String(dark));
  }

  // Storage can be blocked by the browser: the toggle still works for this page view.
  function store(theme) {
    try {
      if (theme) localStorage.setItem('theme', theme);
      else localStorage.removeItem('theme');
    } catch { /* the choice is not remembered */ }
  }

  btn.addEventListener('click', () => {
    const next = isDark() ? 'light' : 'dark';
    const followsSystem = (next === 'dark') === mq.matches;
    if (followsSystem) delete html.dataset.theme;
    else html.dataset.theme = next;
    syncLabel();
    store(followsSystem ? '' : next);
  });

  // The theme may have changed on another page: re-read it when Back/Forward restores
  // this page from memory (the <head> script does not run again) or another tab stores it.
  function resync() {
    let stored;
    try { stored = localStorage.getItem('theme'); } catch { return; }
    if (stored === 'light' || stored === 'dark') html.dataset.theme = stored;
    else delete html.dataset.theme;
    syncLabel();
  }
  globalThis.addEventListener('pageshow', (e) => { if (e.persisted) resync(); });
  globalThis.addEventListener('storage', (e) => { if (e.key === 'theme' || e.key === null) resync(); });
  mq.addEventListener('change', syncLabel);
  syncLabel();
}

// ── New-tab announcement ─────────────────────────────────────────────────────
// Adds " (opens in a new tab)" to target=_blank links once: to the aria-label when the
// link has one (it hides any inner text from assistive tech), else as visually hidden text.
// The text comes from <body data-new-tab>, so no copy lives in the script.
export function announceNewTab(root = document) {
  const label = document.body.dataset.newTab;
  if (!label) return;
  root.querySelectorAll('a[target="_blank"]:not([data-new-tab-done])').forEach((a) => {
    a.dataset.newTabDone = '';
    const name = a.getAttribute('aria-label');
    if (name) { a.setAttribute('aria-label', `${name} (${label})`); return; }
    const span = document.createElement('span');
    span.className = 'visually-hidden';
    span.textContent = ` (${label})`;
    a.append(span);
  });
}

// ── Navigation ───────────────────────────────────────────────────────────────
export function initNav() {
  const toggle = document.getElementById('nav-toggle');
  const links  = document.getElementById('nav-links');
  if (!toggle || !links) return;

  const header = toggle.closest('header');
  // While the sheet is open the page behind it is inert (no focus, hidden from AT).
  const behind = () => document.querySelectorAll('main, footer, .skip-link');
  const setBehind = (on) => behind().forEach((el) => { el.inert = on; });

  toggle.addEventListener('click', () => {
    const isOpen = links.classList.toggle('is-open');
    toggle.classList.toggle('is-open', isOpen);
    toggle.setAttribute('aria-expanded', String(isOpen));
    setBehind(isOpen);
    if (isOpen) links.querySelector('a')?.focus();
  });

  function close() {
    links.classList.remove('is-open');
    toggle.classList.remove('is-open');
    toggle.setAttribute('aria-expanded', 'false');
    setBehind(false);
  }

  matchMedia('(max-width: 45em)').addEventListener('change', () => {
    if (!links.classList.contains('is-open')) return;
    close();
    if (!document.activeElement?.getClientRects().length) links.querySelector('a')?.focus();
  });

  // Keep Tab inside the header (the sheet) while it is open.
  header?.addEventListener('keydown', (e) => {
    if (e.key !== 'Tab' || !links.classList.contains('is-open')) return;
    const items = [...header.querySelectorAll('a[href], button')].filter((el) => el.offsetParent !== null || el === toggle);
    if (!items.length) return;
    const first = items[0], last = items[items.length - 1];
    if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
    else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
  });

  links.addEventListener('click', (e) => {
    if (e.target.closest('a')) close();
  });

  // Sheet behaviour: Escape or a tap outside the sheet dismisses it.
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && links.classList.contains('is-open')) { close(); toggle.focus(); }
  });
  document.addEventListener('click', (e) => {
    if (links.classList.contains('is-open') && !links.contains(e.target) && !toggle.contains(e.target)) close();
  });
}

// ── Header scroll state ───────────────────────────────────────────────────────
// Adds .is-scrolled (hairline border, see header.css) once the page scrolls.
export function initHeaderScroll() {
  const header = document.querySelector('.site-header');
  if (!header) return;
  let ticking = false;

  function update() {
    header.classList.toggle('is-scrolled', window.scrollY > 8);
    ticking = false;
  }

  window.addEventListener('scroll', () => {
    if (!ticking) {
      ticking = true;
      requestAnimationFrame(update);
    }
  }, { passive: true });
  update();
}

// ── Faceted filters ──────────────────────────────────────────────────────────
// One generic engine for every FilterBar on the page. Each [data-filter-root]
// filters the [data-filter-item] children of its data-target list. An item
// matches a facet when its space-separated data-<facet> values intersect the
// active set (OR within a facet, AND across facets); the optional text search
// substring-matches data-<searchField>.
//
// With data-page-size set, matched items are additionally paginated: page
// buttons render into [data-pager-for="<target>"] and the visible range into
// the .filter-range/.filter-count-n spans of [data-count-for="<target>"].
export function initFilters() {
  document.querySelectorAll('[data-filter-root]').forEach((root) => {
    const target = root.dataset.target;
    const items  = filterItems(target);
    if (!items.length) return;

    const searchInput = root.querySelector('[data-search]');
    const searchField = root.dataset.searchField || '';
    const buttons     = Array.from(root.querySelectorAll('.filter-btn'));
    const active      = new Map(); // facet name -> Set of active values
    const normalize = (text) => text.toLowerCase().normalize('NFD').replace(/\p{M}/gu, '').trim();
    for (const item of items) item.search = normalize(item.data[searchField] ?? '');
    let terms = [];

    let pageSize    = Number(root.dataset.pageSize) || 0; // 0 = everything on one page
    const paginated = pageSize > 0;
    const sizeSelect = document.querySelector(`[data-page-size-for="${target}"]`);
    const pager     = paginated ? document.querySelector(`[data-pager-for="${target}"]`) : null;
    const countWrap = document.querySelector(`[data-count-for="${target}"]`);
    const countEl   = root.querySelector('.filter-count-n') || countWrap?.querySelector('.filter-count-n');
    const rangeEl   = countWrap?.querySelector('.filter-range');
    let page = 1;

    // Only public catalog filters belong in shared URLs. Student searches stay local.
    const catalog = target === '#pub-list';
    const facets = new Set(buttons.map(b => b.dataset.filter));
    function readCatalog() {
      const params = new URLSearchParams(location.search);
      searchInput.value = params.get('q') || '';
      terms = normalize(searchInput.value).split(/\s+/).filter(Boolean);
      page = Math.max(1, parseInt(params.get('page'), 10) || 1);
      active.clear();
      for (const btn of buttons) {
        const { filter, value } = btn.dataset;
        const selected = params.getAll(filter).includes(value);
        setActive(btn, selected);
        if (!selected) continue;
        if (!active.has(filter)) active.set(filter, new Set());
        active.get(filter).add(value);
      }
    }

    function updateCatalog() {
      const url = new URL(location.href);
      const params = url.searchParams;
      for (const key of ['q', 'page', ...facets]) params.delete(key);
      if (searchInput.value.trim()) params.set('q', searchInput.value.trim());
      for (const [facet, values] of active) {
        for (const value of values) params.append(facet, value);
      }
      if (page > 1) params.set('page', String(page));
      if (url.href !== location.href) {
        // Browsers may refuse too many URL updates in a short time; filtering must go on.
        try { history.replaceState(history.state, '', url); } catch { /* the next change updates it */ }
      }
      document.querySelectorAll('.lang-switcher a').forEach(link => {
        link.search = url.search;
      });
    }

    function matches(item) {
      for (const [facet, set] of active) {
        if (!set.size) continue;
        const values = new Set((item.data[facet] ?? '').split(/\s+/).filter(Boolean));
        if (![...set].some((v) => values.has(v))) return false;
      }
      return terms.every(term => item.search.includes(term));
    }

    function applyFilters() {
      const matched    = items.filter(matches);
      const totalPages = pageSize ? Math.max(1, Math.ceil(matched.length / pageSize)) : 1;
      if (page > totalPages) page = totalPages;

      const start = pageSize ? (page - 1) * pageSize : 0;
      const shown = pageSize ? matched.slice(start, start + pageSize) : matched;
      const visible = new Set(shown);
      items.forEach((item) => (visible.has(item) ? showCard(item) : hideCard(item)));

      setCount(countEl, matched.length);
      const emptyEl = document.querySelector(`[data-empty-for="${target}"]`);
      if (emptyEl) emptyEl.hidden = matched.length > 0;
      const activeN = [...active.values()].reduce((n, set) => n + set.size, 0);
      if (sizeSelect) {
        const minimum = Number(sizeSelect.options[0].value);
        sizeSelect.closest('label').hidden = matched.length <= minimum;
        root.querySelector('.filter-footer').hidden = !activeN && !terms.length;
      }
      const badge = root.querySelector('[data-active-count]');
      if (badge) {
        const n = activeN - (active.get('kind')?.size || 0);
        badge.textContent = String(n);
        badge.hidden = n === 0;
      }
      if (rangeEl) {
        rangeEl.textContent = shown.length ? `${start + 1}–${start + shown.length}` : '0';
        countWrap.hidden = !catalog && !matched.length;
        countWrap.querySelector('.filter-standard').hidden = matched.length < 2;
        countWrap.querySelector('.filter-small').textContent = matched.length === 0
          ? countWrap.dataset.zero || '' : matched.length === 1 ? countWrap.dataset.one : '';
      }
      if (catalog) {
        document.querySelector('.pub-indicators-note').hidden = !matched.length;
        updateCatalog();
      }
      renderPager(totalPages);
    }

    function renderPager(totalPages) {
      if (!pager) return;
      pager.replaceChildren();
      pager.hidden = totalPages <= 1;
      if (totalPages <= 1) return;

      const { labelFirst, labelPrev, labelNext, labelLast, labelPage } = pager.dataset;
      const add = (label, targetPage, { active: isActive = false, disabled = false, name = '' } = {}) => {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = `pager-btn${isActive ? ' is-active' : ''}`;
        btn.textContent = label;
        if (name) btn.setAttribute('aria-label', name);
        if (isActive) btn.setAttribute('aria-current', 'page');
        btn.disabled = disabled;
        btn.addEventListener('click', () => {
          page = targetPage;
          applyFilters();
          const list = document.querySelector(target);
          list?.scrollIntoView({ block: 'start' });
          // The pager is rebuilt, so the focused button is gone: continue reading
          // at the first visible row instead of dropping focus to <body>.
          const row = [...list?.querySelectorAll('[data-filter-item]') ?? []].find((el) => el.style.display !== 'none');
          const focusable = row?.querySelector('.pub-open, .thesis-body h3') ?? row;
          if (focusable === row && row) row.tabIndex = -1;
          focusable?.focus({ preventScroll: true });
        });
        pager.appendChild(btn);
      };

      if (labelFirst) add('«', 1, { disabled: page === 1, name: labelFirst });
      if (labelPrev)  add('‹', Math.max(page - 1, 1), { disabled: page === 1, name: labelPrev });
      for (let p = 1; p <= totalPages; p++) {
        add(String(p), p, { active: p === page, name: labelPage ? labelPage.replace('{n}', String(p)) : '' });
      }
      add(labelNext, Math.min(page + 1, totalPages), { disabled: page === totalPages });
      add(labelLast, totalPages, { disabled: page === totalPages });
    }

    buttons.forEach((btn) => {
      btn.addEventListener('click', () => {
        const { filter, value } = btn.dataset;
        if (!active.has(filter)) active.set(filter, new Set());
        const set    = active.get(filter);
        const adding = !set.has(value);
        adding ? set.add(value) : set.delete(value);
        setActive(btn, adding);
        page = 1;
        applyFilters();
      });
    });

    searchInput?.addEventListener('input', () => {
      terms = normalize(searchInput.value).split(/\s+/).filter(Boolean);
      page = 1;
      applyFilters();
    });

    root.querySelector('.filter-reset')?.addEventListener('click', () => {
      active.forEach((set) => set.clear());
      clearActive(buttons);
      if (searchInput) searchInput.value = '';
      terms = [];
      page = 1;
      applyFilters();
      if (sizeSelect) searchInput?.focus();
    });

    sizeSelect?.addEventListener('change', () => {
      pageSize = Number(sizeSelect.value) || 0;
      page = 1;
      applyFilters();
    });

    if (catalog) readCatalog();
    root.querySelector('.extra-filters')?.addEventListener('keydown', event => {
      if (event.key !== 'Escape') return;
      event.currentTarget.open = false;
      event.currentTarget.querySelector('summary').focus();
    });
    if (paginated) {
      // Browsers may restore the <select> after a reload: follow what it shows.
      if (sizeSelect) pageSize = Number(sizeSelect.value) || 0;
      applyFilters();
      document.querySelector('[data-empty-reset]')?.addEventListener('click', () => {
        root.querySelector('.filter-reset').click();
        searchInput?.focus();
      });
      document.querySelector(target)?.addEventListener('show-paper', (event) => {
        const row = event.target.closest('[data-filter-item]');
        if (!row || row.style.display !== 'none') return;
        let index = items.filter(matches).findIndex(item => item.el === row);
        if (index < 0) {
          root.querySelector('.filter-reset').click();
          index = items.findIndex(item => item.el === row);
        }
        page = 1 + Math.floor(index / pageSize);
        applyFilters();
        row.scrollIntoView({ block: 'center', behavior: 'instant' });
      });
    }
  });
}

// ── Filter sidebar: collapsible on phones, capped long facets ────────────────
// Markup ships fully open/uncapped so everything works with JS off. Here we
// collapse the <details> below 56.25em (kept open and non-collapsible above) and
// cap facets that carry data-collapse-after behind a "Show all" toggle.
export function initFilterDisclosure() {
  // Mirrors the CSS breakpoint of the sidebar disclosure (research/publications.css, 56.25em).
  const mq = globalThis.matchMedia('(max-width: 56.25em)');
  const panels = document.querySelectorAll('details[data-filter-disclosure]');
  const sync = () => panels.forEach((d) => { d.open = !mq.matches; });
  sync();
  mq.addEventListener('change', sync);
  // Desktop: the panel is always open and a static heading replaces the summary,
  // so the summary leaves the tab order and the accessibility tree there.
  const syncSummary = () => panels.forEach((d) => {
    const s = d.querySelector(':scope > summary');
    if (!s) return;
    s.tabIndex = mq.matches ? 0 : -1;
    if (mq.matches) s.removeAttribute('aria-hidden'); else s.setAttribute('aria-hidden', 'true');
  });
  syncSummary();
  mq.addEventListener('change', syncSummary);
  panels.forEach((d) => d.addEventListener('toggle', () => { if (!mq.matches && !d.open) d.open = true; }));

  // Sheet-like panel on phones: mirror the state on the summary for AT, and let
  // Escape / a tap outside dismiss it (Escape hands focus back to the pill).
  // JS off: nothing here runs, the <details> ships open and stays usable.
  panels.forEach((d) => {
    const pill = d.querySelector(':scope > summary');
    if (!pill) return;
    const mirror = () => pill.setAttribute('aria-expanded', String(d.open));
    mirror();
    d.addEventListener('toggle', mirror);
    mq.addEventListener('change', mirror);

    document.addEventListener('keydown', (e) => {
      if (e.key !== 'Escape' || e.defaultPrevented || !mq.matches || !d.open) return;
      // An open detail <dialog> owns Escape; never double-handle it.
      if (document.querySelector('dialog[open]')) return;
      d.open = false;
      pill.focus();
    });
    document.addEventListener('pointerdown', (e) => {
      if (!mq.matches || !d.open || d.contains(e.target)) return;
      d.open = false;
    });
  });

  document.querySelectorAll('.filter-group[data-collapse-after]').forEach((group) => {
    const limit = Number(group.dataset.collapseAfter);
    const more  = group.querySelector('[data-filter-more]');
    const opts  = [...group.querySelectorAll('.filter-btn')];
    if (!more || opts.length <= limit) return;
    opts.slice(limit).forEach((b) => b.classList.add('filter-extra'));
    const set = (expanded) => {
      group.classList.toggle('is-capped', !expanded);
      more.setAttribute('aria-expanded', String(expanded));
      more.textContent = expanded ? more.dataset.labelLess : more.dataset.labelMore;
    };
    set(false);
    more.hidden = false;
    more.addEventListener('click', () => set(group.classList.contains('is-capped')));
  });
}

// ── Publication detail overlay ────────────────────────────────────────────────
export function initPubDetail() {
  const dialog  = document.getElementById('pub-overlay');
  const body    = document.getElementById('pub-overlay-body');
  const closeBtn= document.getElementById('pub-overlay-close');
  if (!dialog || !body) return;

  let opener = null;

  // The sheet is named by the current paper's title (id comes from the template).
  function label() {
    const title = body.querySelector('#pub-detail-title');
    if (title) {
      dialog.setAttribute('aria-labelledby', 'pub-detail-title');
      dialog.removeAttribute('aria-label');
    }
    return title;
  }

  function fill(tpl) {
    body.replaceChildren(tpl.content.cloneNode(true));
    announceNewTab(body);
    body.scrollTop = 0;
    return label();
  }

  function open(tpl, from) {
    opener = from;
    const paperHash = '#' + from.closest('.pub-card').id;
    if (location.hash !== paperHash) {
      history.pushState({ paper: true }, '', paperHash);
    }
    fill(tpl);
    dialog.showModal();
    body.scrollTop = 0;
    document.body.style.overflow = 'hidden';
  }

  // Same-sheet navigation (Related rows, hash changes): swap the content in
  // place and move focus to the new title so it is announced.
  function swap(tpl) {
    const title = fill(tpl);
    if (title) { title.tabIndex = -1; title.focus({ preventScroll: true }); }
  }

  function templateFor(id) {
    return id ? document.getElementById(id)?.closest('.pub-item')?.querySelector('.pub-detail-tpl') ?? null : null;
  }

  function close() {
    dialog.close();
    document.body.style.overflow = '';
  }

  // Focus goes back to the row's title button however the sheet closed (Esc,
  // scrim, close button) — a bare-row click would otherwise return it to <body>.
  function restoreFocus() {
    document.body.style.overflow = '';
    // Drop a paper hash so a reload does not reopen a sheet the visitor dismissed.
    if (history.state?.paper) {
      history.back();
    } else if (templateFor(globalThis.location.hash.slice(1))) {
      history.replaceState(null, '', globalThis.location.pathname + globalThis.location.search);
    }
    if (opener?.isConnected) opener.focus({ preventScroll: true });
    opener = null;
  }

  // Each row opens the sheet: the title becomes a real button (keyboard + screen
  // reader reachable) whose ::after is stretched over the row; a click on the
  // bare row (not on links or the abstract toggle) does the same for the mouse.
  document.querySelectorAll('.pub-card').forEach((card) => {
    const tpl = () => card.closest('.pub-item')?.querySelector('.pub-detail-tpl');
    const heading = card.querySelector('.pub-card-head :is(h2, h3)');
    if (heading) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'pub-open';
      btn.setAttribute('aria-haspopup', 'dialog');
      btn.append(...heading.childNodes);
      heading.append(btn);
      btn.addEventListener('click', () => { const t = tpl(); if (t) open(t, btn); });
    }
    card.addEventListener('click', (e) => {
      if (e.target.closest('a, button, details, summary')) return;
      const t = tpl();
      if (t) open(t, card.querySelector('.pub-open'));
    });
  });

  closeBtn?.addEventListener('click', close);

  // Click on ::backdrop: the target is the dialog itself and the point lies
  // outside its box. Keyboard-synthesised clicks on inner links report 0,0, so
  // the target test must come first.
  dialog.addEventListener('click', (e) => {
    if (e.target !== dialog) return;
    const r = dialog.getBoundingClientRect();
    if (e.clientX < r.left || e.clientX > r.right ||
        e.clientY < r.top  || e.clientY > r.bottom) close();
  });

  // Native Esc handling: <dialog> dispatches 'cancel' then closes itself;
  // we just need to restore body overflow.
  dialog.addEventListener('cancel', () => {
    document.body.style.overflow = '';
  });
  dialog.addEventListener('close', restoreFocus);

  body.addEventListener('click', async (event) => {
    const button = event.target.closest('[data-copy]');
    if (!button) return;
    const status = body.querySelector('[data-copy-status]');
    status.textContent = '';
    try {
      const value = button.dataset.copy === 'bib'
        ? JSON.parse(body.querySelector('[data-bib]').dataset.bib)
        : location.origin + location.pathname + location.hash;
      await navigator.clipboard.writeText(value);
      status.textContent = status.dataset.success;
    } catch {
      status.textContent = status.dataset.failure;
    }
  });

  // Related papers share one history entry so closing never reopens a previous sheet.
  body.addEventListener('click', (event) => {
    const link = event.target.closest('a[href]');
    if (!link || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    if (link.pathname !== location.pathname || !templateFor(link.hash.slice(1))) return;
    event.preventDefault();
    history.replaceState(history.state, '', link.hash);
    syncFromHash();
  });

  // Hash navigation: deep links on load, Related rows and Back/Forward.
  // An unknown/empty hash while the sheet is open (Back) closes it.
  function syncFromHash() {
    const id  = globalThis.location.hash.slice(1);
    const tpl = templateFor(id);
    // A deep link has no clicked row: focus returns to the paper's own title button.
    if (tpl) {
      const card = document.getElementById(id);
      if (dialog.open) swap(tpl);
      else {
        card.dispatchEvent(new Event('show-paper', { bubbles: true }));
        open(tpl, card.querySelector('.pub-open'));
      }
    }
    else if (dialog.open) close();
  }
  globalThis.addEventListener('hashchange', syncFromHash);
  if (globalThis.location.hash.length > 1) requestAnimationFrame(syncFromHash);
}

// ── Scroll reveal (site-wide) ─────────────────────────────────────────────────
export function initScrollReveal() {
  if (!('IntersectionObserver' in globalThis)) return;
  if (globalThis.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

  const targets = revealTargets();
  if (!targets.length) return;

  const variantOf = new WeakMap(targets.map(({ el, variant }) => [el, variant]));

  // Stagger cards within the same parent container (delay only on appear)
  const byParent = new Map();
  targets.forEach(({ el, variant }) => {
    if (variant !== 'card') return;
    const p = el.parentElement;
    if (!byParent.has(p)) byParent.set(p, []);
    byParent.get(p).push(el);
  });
  byParent.forEach((els) => {
    els.forEach((el, i) => {
      // Stagger only the first screenful (≈ first 6 cards): further down, cards
      // enter one at a time as scrolled to, so a delay would only slow reading.
      if (i > 0 && i < 6) el.dataset.revealDelay = `${i * 0.08}s`;
    });
  });

  // Which elements start on screen is decided by the observer's FIRST callback,
  // never by measuring here: at DOMContentLoaded the layout is not final (images,
  // filters), and a getBoundingClientRect() check marked elements on the wrong side
  // of the fold as "already visible", so they never animated. The observer computes
  // intersection after layout, and again whenever layout changes.
  //
  // One-shot, threshold 0: an element floats in as soon as its leading edge
  // enters the viewport, so the whole animation plays on screen.
  const classified = new WeakSet();

  const observer = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      const el = entry.target;

      // First delivery for this element: classify it.
      if (!classified.has(el)) {
        classified.add(el);
        if (entry.isIntersecting) {
          // On screen at load — leave it exactly as rendered: no reveal classes,
          // no animation, and .card-link keeps its own hover transition.
          observer.unobserve(el);
        } else {
          // Off screen, so hiding it now is invisible to the reader.
          scheduleReveal(el, variantOf.get(el));
        }
        return;
      }

      if (entry.isIntersecting) {
        triggerReveal(el);
        observer.unobserve(el);
      }
    });
  }, { threshold: 0 });

  targets.forEach(({ el }) => observer.observe(el));
}
