// model.js — reads DOM state; returns plain data objects without mutating the DOM

// Filterable items of a FilterBar target list: every [data-filter-item]
// under `targetSelector`, with its dataset exposed for facet matching.
export function filterItems(targetSelector) {
  return Array.from(document.querySelectorAll(`${targetSelector} [data-filter-item]`))
    .map((el) => ({ el, data: el.dataset }));
}

export function revealTargets() {
  // Filtered lists (publications, TFG/TFM) toggle their items' display, so the
  // items themselves must never carry reveal classes — reveal each list's
  // container once instead.
  const filterContainers = [...new Set(
    [...document.querySelectorAll('[data-filter-item]')].map((el) => el.parentElement),
  )];

  return [
    ...[...document.querySelectorAll('.section-head')]
      .filter((el) => !el.closest('.hero'))
      .map((el) => ({ el, variant: 'default' })),
    ...filterContainers.map((el) => ({ el, variant: 'default' })),
    // Funded-project cards and experience timeline items (stagger = first 6).
    ...[...document.querySelectorAll('.card-link, .proj-item, .timeline-item')]
      .map((el) => ({ el, variant: 'card' })),
  ];
}
