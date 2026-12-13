// Calvary Control Room release guides: shared behaviour.
// Section highlighting in the contents list, the mobile contents menu,
// before/after sliders, and one-video-at-a-time playback.
(() => {
  const nav = document.querySelector('.rg-nav');
  const menu = document.querySelector('.rg-menu');
  if (menu && nav) {
    menu.addEventListener('click', () => {
      const open = nav.classList.toggle('open');
      menu.setAttribute('aria-expanded', open ? 'true' : 'false');
    });
    nav.addEventListener('click', (e) => {
      if (e.target.closest('a')) { nav.classList.remove('open'); menu.setAttribute('aria-expanded', 'false'); }
    });
    document.addEventListener('keydown', (e) => { if (e.key === 'Escape') nav.classList.remove('open'); });
  }

  // Highlight the section in view
  const links = nav ? [...nav.querySelectorAll('a[href^="#"]')] : [];
  const byId = new Map(links.map(a => [a.getAttribute('href').slice(1), a]));
  const secs = [...byId.keys()].map(id => document.getElementById(id)).filter(Boolean);
  if ('IntersectionObserver' in window && secs.length) {
    const seen = new Set();
    const io = new IntersectionObserver((entries) => {
      entries.forEach(en => en.isIntersecting ? seen.add(en.target.id) : seen.delete(en.target.id));
      const first = secs.find(s => seen.has(s.id));
      if (first) links.forEach(a => a.classList.toggle('on', a === byId.get(first.id)));
    }, { rootMargin: '-80px 0px -60% 0px' });
    secs.forEach(s => io.observe(s));
  }

  // Before / after sliders
  document.querySelectorAll('.compare').forEach(c => {
    const r = c.querySelector('input[type=range]');
    const set = () => c.style.setProperty('--x', r.value + '%');
    r.addEventListener('input', set); set();
  });

  // Tap a screenshot to open it full size
  document.querySelectorAll('figure.shot img, .phone img').forEach(img => {
    img.addEventListener('click', () => window.open(img.currentSrc || img.src, '_blank', 'noopener'));
  });

  // Only one demo plays at a time
  const vids = [...document.querySelectorAll('video')];
  vids.forEach(v => v.addEventListener('play', () => vids.forEach(o => { if (o !== v) o.pause(); })));
})();
