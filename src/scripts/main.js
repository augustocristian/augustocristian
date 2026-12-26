// main.js — entry point; imports and initializes all controllers
// FOUC prevention (localStorage → data-theme) is handled by the inline script in <head>

import { initTheme, initNav, initHeaderScroll, initFilters, initFilterDisclosure, initScrollReveal, initPubDetail, announceNewTab } from './controller.js';

document.addEventListener('DOMContentLoaded', () => {
  if (document.querySelector('.proj-card')) {
    const revealProject = () => {
      const card = document.getElementById(location.hash.slice(1))?.querySelector('.proj-card');
      if (!card) return;
      card.open = true;
      card.scrollIntoView({ block: 'start', behavior: 'instant' });
    };
    revealProject();
    window.addEventListener('hashchange', revealProject);
  }
  initTheme();
  initNav();
  initHeaderScroll();
  initFilters();
  initFilterDisclosure();
  initScrollReveal();
  initPubDetail();
  announceNewTab();
});
