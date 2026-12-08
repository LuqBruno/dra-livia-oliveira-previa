document.documentElement.classList.add('js');
const reduce = matchMedia('(prefers-reduced-motion: reduce)');

// cabeçalho e dock móvel
const bar = document.querySelector('[data-top]');
const dock = document.querySelector('[data-dock]');
const hero = document.querySelector('.hero');
const onScroll = () => {
  bar.classList.toggle('scrolled', scrollY > 20);
  if (dock) dock.classList.toggle('show', scrollY > hero.offsetHeight * 0.75 && innerHeight + scrollY < document.body.scrollHeight - 140);
};
const sweep = () => document.querySelectorAll('.reveal:not(.in)').forEach(el => { if (el.getBoundingClientRect().top < innerHeight) el.classList.add('in'); });
addEventListener('scroll', () => { onScroll(); sweep(); }, { passive: true });
onScroll();

// revelação por rolagem
const io = new IntersectionObserver(entries => {
  for (const e of entries) if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); }
}, { rootMargin: '0px 0px -8% 0px' });
document.querySelectorAll('.reveal').forEach(el => {
  const sibs = [...el.parentElement.children].filter(c => c.classList.contains('reveal'));
  el.style.setProperty('--d', Math.min(sibs.indexOf(el), 4) * 80 + 'ms');
  io.observe(el);
});

// hero: retrato desce devagar com a rolagem; espiral acompanha o ponteiro
const visual = document.querySelector('[data-drift]');
const phi = document.querySelector('.phi');
let raf = 0;
const paint = () => {
  raf = 0;
  if (reduce.matches) return;
  const r = hero.getBoundingClientRect();
  const p = Math.min(1, Math.max(0, -r.top / r.height));
  visual.style.setProperty('--drift', (p * 60).toFixed(1) + 'px');
};
addEventListener('scroll', () => { if (!raf) raf = requestAnimationFrame(paint); }, { passive: true });
if (matchMedia('(pointer:fine)').matches) {
  hero.addEventListener('pointermove', e => {
    if (reduce.matches) return;
    const x = e.clientX / innerWidth - 0.5, y = e.clientY / innerHeight - 0.5;
    phi.style.setProperty('--px', (x * -18).toFixed(1) + 'px');
    phi.style.setProperty('--py', (y * -14).toFixed(1) + 'px');
  });
}

// antes e depois
document.querySelectorAll('[data-ba]').forEach(ba => {
  const range = ba.querySelector('.ba-range');
  const set = v => { ba.style.setProperty('--pos', v + '%'); range.value = v; };
  range.addEventListener('input', () => set(range.value));
  const fromPointer = e => { const r = ba.getBoundingClientRect(); set(Math.round(Math.min(100, Math.max(0, (e.clientX - r.left) / r.width * 100)))); };
  ba.addEventListener('pointerdown', e => { ba.classList.add('dragging'); fromPointer(e); ba.setPointerCapture(e.pointerId); });
  ba.addEventListener('pointermove', e => { if (ba.classList.contains('dragging')) fromPointer(e); });
  const end = () => ba.classList.remove('dragging');
  ba.addEventListener('pointerup', end); ba.addEventListener('pointercancel', end);
  // pequena demonstração quando aparece
  if (!reduce.matches) {
    const demo = new IntersectionObserver(([e]) => {
      if (!e.isIntersecting) return; demo.disconnect();
      const t0 = performance.now();
      const step = t => {
        if (ba.classList.contains('dragging')) return;
        const k = Math.min(1, (t - t0) / 1800);
        set(Math.round(50 + Math.sin(k * Math.PI * 2) * 22 * (1 - k)));
        if (k < 1) requestAnimationFrame(step);
      };
      setTimeout(() => requestAnimationFrame(step), 500);
    }, { threshold: 0.6 });
    demo.observe(ba);
  }
});

// galeria horizontal
const rail = document.querySelector('[data-rail]');
const prev = document.querySelector('[data-prev]');
const next = document.querySelector('[data-next]');
const stepBy = dir => { const w = rail.querySelector('.work').getBoundingClientRect().width + 24; rail.scrollBy({ left: dir * w, behavior: reduce.matches ? 'auto' : 'smooth' }); };
prev.addEventListener('click', () => stepBy(-1));
next.addEventListener('click', () => stepBy(1));
const navState = () => { prev.disabled = rail.scrollLeft < 8; next.disabled = rail.scrollLeft + rail.clientWidth > rail.scrollWidth - 8; };
rail.addEventListener('scroll', navState, { passive: true });
addEventListener('resize', navState);
navState();
rail.addEventListener('keydown', e => { if (e.key === 'ArrowRight') { e.preventDefault(); stepBy(1); } if (e.key === 'ArrowLeft') { e.preventDefault(); stepBy(-1); } });

// abas de procedimentos
const tabs = [...document.querySelectorAll('[role=tab]')];
const ink = document.querySelector('.tab-ink');
const moveInk = t => { ink.style.width = t.offsetWidth + 'px'; ink.style.transform = `translateX(${t.offsetLeft}px)`; };
const select = t => {
  tabs.forEach(x => {
    const on = x === t;
    x.setAttribute('aria-selected', on); x.tabIndex = on ? 0 : -1;
    document.getElementById(x.getAttribute('aria-controls')).hidden = !on;
  });
  document.querySelectorAll(`#${t.getAttribute('aria-controls')} .cards li`).forEach((li, i) => li.style.setProperty('--k', i));
  moveInk(t);
};
tabs.forEach((t, i) => {
  t.addEventListener('click', () => select(t));
  t.addEventListener('keydown', e => {
    const d = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0;
    if (!d) return; e.preventDefault();
    const n = tabs[(i + d + tabs.length) % tabs.length]; n.focus(); select(n);
  });
});
select(tabs[0]);
addEventListener('resize', () => moveInk(tabs.find(t => t.getAttribute('aria-selected') === 'true')));
document.fonts && document.fonts.ready.then(() => moveInk(tabs.find(t => t.getAttribute('aria-selected') === 'true')));

// ampliação dos registros
const viewer = document.querySelector('.viewer');
if (typeof viewer.showModal === 'function') {
  const large = viewer.querySelector('.large');
  const title = viewer.querySelector('h2');
  const close = viewer.querySelector('.close');
  document.querySelectorAll('.work').forEach(work => {
    const frame = work.querySelector('.frame');
    const img = frame.querySelector('img');
    const label = work.querySelector('h3').textContent;
    const b = document.createElement('button');
    b.type = 'button'; b.className = 'enlarge'; b.textContent = '⤢';
    b.setAttribute('aria-label', 'Ampliar ' + label);
    frame.append(b);
    b.addEventListener('click', () => {
      title.textContent = label; large.src = img.currentSrc || img.src; large.alt = img.alt;
      viewer.showModal(); document.body.classList.add('viewing'); close.focus();
    });
  });
  close.addEventListener('click', () => viewer.close());
  viewer.addEventListener('close', () => document.body.classList.remove('viewing'));
  viewer.addEventListener('click', e => { if (e.target === viewer) viewer.close(); });
}
