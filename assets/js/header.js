/* Injects the shared site header on every page. */

const headerHTML = `
<header class="site-header">
  <div class="site-header-inner">
    <a class="site-brand" href="./">
      <svg class="logo" viewBox="0 0 32 32" aria-hidden="true">
        <rect width="32" height="32" rx="7" fill="#0a0e1a"/>
        <circle cx="16" cy="16" r="7" fill="none" stroke="#7c6cff" stroke-width="2.5"/>
        <circle cx="16" cy="16" r="2.5" fill="#22d3ee"/>
      </svg>
      My Threat Model
    </a>
    <button class="nav-toggle" aria-expanded="false" aria-controls="sitenav" aria-label="Open menu">
      <svg viewBox="0 0 24 24" width="26" height="26" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" aria-hidden="true">
        <path d="M4 7h16M4 12h16M4 17h16"/>
      </svg>
    </button>
    <nav class="site-nav" id="sitenav">
      <button class="nav-close" aria-label="Close menu">
        <svg viewBox="0 0 24 24" width="26" height="26" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" aria-hidden="true">
          <path d="M6 6l12 12M18 6l-12 12"/>
        </svg>
      </button>
      <a href="threat-model">What is a Threat Model?</a>
      <a href="about">About</a>
      <a href="https://github.com/signaljam/whatsmythreatmodel" target="_blank" rel="noopener">GitHub
        <svg class="ext-ic" viewBox="0 0 24 24" width="11" height="11" aria-hidden="true" fill="currentColor">
          <path d="M14 3h7v7h-2V6.41l-9.29 9.3-1.42-1.42 9.3-9.29H14V3zM5 5h4V3H5a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-4h-2v4H5V5z"/>
        </svg>
      </a>
      <a class="btn nav-cta" href="assessment">My Threat Model</a>
    </nav>
  </div>
</header>`;

document.body.insertAdjacentHTML('afterbegin', headerHTML);

/* Highlight the current page's nav link (exempt CTA button) */
const path = location.pathname.replace(/\.html$/, "").replace(/\/$/, "");
for (const a of document.querySelectorAll('.site-nav a[href]')) {
  const href = a.getAttribute('href');
  const target = '/' + href.replace(/^\.\//, '').replace(/\.html$/, '');
  if (path && !a.classList.contains('nav-cta') &&
      (path === target || path.endsWith(target))) {
    a.setAttribute('aria-current', 'page');
  }
}