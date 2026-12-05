/* Mobile nav toggle */
const nt = document.querySelector('.nav-toggle');
nt?.addEventListener('click', () => {
  const nav = document.getElementById('sitenav');
  const open = nav.classList.toggle('open');
  nt.setAttribute('aria-expanded', open);
  nt.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
});

/* Close the menu after any link inside it is activated */
document.getElementById('sitenav')?.addEventListener('click', e => {
  if (e.target.closest('a')) {
    document.getElementById('sitenav').classList.remove('open');
    nt.setAttribute('aria-expanded', 'false');
  }
});