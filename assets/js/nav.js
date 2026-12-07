/* Mobile nav toggle */
const nt = document.querySelector('.nav-toggle');
const nav = document.getElementById('sitenav');

function closeNav() {
  if (!nav?.classList.contains('open')) return;
  nav.classList.add('closing');
  setTimeout(() => {
    nav.classList.remove('open', 'closing');
    nt?.setAttribute('aria-expanded', 'false');
    nt?.setAttribute('aria-label', 'Open menu');
    document.documentElement.classList.remove('nav-locked');
    document.body.classList.remove('nav-locked');
    document.documentElement.classList.remove('menu-open');
}, 260);
}

nt?.addEventListener('click', () => {
  const open = nav.classList.toggle('open');
  nt.setAttribute('aria-expanded', open);
  nt.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
  document.documentElement.classList.toggle('nav-locked', open);
  document.body.classList.toggle('nav-locked', open);
  document.documentElement.classList.toggle('menu-open', open);   // ← add this line
});

document.querySelector('.nav-close')?.addEventListener('click', closeNav);

/* Close after any nav link is activated */
nav?.addEventListener('click', e => {
  if (e.target.closest('a')) closeNav();
});

/* Close after tapping escape key */
document.addEventListener('keydown', e => {
  if (e.key === 'Escape' && nav?.classList.contains('open')) closeNav();
});