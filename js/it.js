// IT department sections: hero offers, results, spotlight, degree switchers, tech sphere, perks, social proof.
import { icon, badge } from './icons.js?v=7';
import { BRANCH, IT_PLACEMENTS, IT_HIRERS, SWITCHERS, WHY_IT, PERKS, TECH_CLOUD, PLACEMENTS, CORE_OFFICIAL } from './data.js?v=7';

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];

export const TRACK_FILTERS = ['All', 'Java Full Stack', 'Python Full Stack', 'MERN Full Stack', 'Data Analytics'];

// Which real placements belong to which course card.
const TRACK_MAP = {
  java: ['Java Full Stack'],
  python: ['Python Full Stack', 'MERN Full Stack'],
  analytics: ['Data Analytics'],
  ds: ['Data Analytics'],
};
export const placedFor = (courseId) => IT_PLACEMENTS.filter((p) => (TRACK_MAP[courseId] || []).includes(p.course));

const top = [...IT_PLACEMENTS].sort((a, b) => b.lpa - a.lpa);
const companies = new Set(IT_PLACEMENTS.map((p) => p.company));
const avg = Math.round((IT_PLACEMENTS.reduce((s, p) => s + p.lpa, 0) / IT_PLACEMENTS.length) * 10) / 10;

export function renderIT({ openCourse }) {
  /* Hero chips */
  $('#hero-chips').innerHTML = [
    [`₹${top[0].lpa} LPA`, `top IT offer @ ${top[0].company}`],
    [`${IT_PLACEMENTS.length}+`, 'IT offers on record'],
    [`${companies.size}`, 'IT hiring companies'],
    ['1,200+', 'placed across PUMO'],
  ].map(([b, t]) => `<span class="chip"><b>${b}</b> ${t}</span>`).join('');

  /* Ticker */
  const tick = IT_PLACEMENTS.map((p) => `<span>${icon('spark', 14)} <b>${p.name}</b> → ${p.company} <em>${p.lpa} LPA</em></span>`).join('');
  $('#ticker').innerHTML = tick + tick;

  /* IT stats */
  const colors = ['#f5a91c', '#8fb3ff', '#ffd36b', '#e8890c'];
  $('#it-stats').innerHTML = [
    [IT_PLACEMENTS.length, '', 'IT offers shown here'],
    [top[0].lpa, ' LPA', `Top offer · ${top[0].company}`],
    [avg, ' LPA', 'Average IT offer'],
    [companies.size, '', 'IT hiring companies'],
  ].map(([v, s, l], i) => `<div class="stat glass" style="--c:${colors[i]}"><b data-count="${v}" data-suffix="${s}">0</b><span>${l}</span></div>`).join('');

  /* Spotlight */
  const s = top[0];
  $('#spotlight').innerHTML = `
    <div class="spot-poster tilt" data-zoom="${s.img}"><img src="${s.img}" alt="${s.name} placed at ${s.company}" /><div class="spot-shine"></div></div>
    <div class="spot-body">
      <span class="sec-tag">Spotlight · Highest IT offer</span>
      <div class="spot-lpa"><b>₹${s.lpa}</b><span>LPA</span></div>
      <h3>${s.name} <span>${s.role} @ ${s.company}</span></h3>
      <div class="spot-path">
        <div><small>Degree</small><b>${s.degree} · ${s.yop}</b><span>${s.college}</span></div>
        <i>→</i>
        <div><small>Trained at PUMO</small><b>${s.course}</b><span>Live labs + mock interviews</span></div>
        <i>→</i>
        <div class="hl"><small>Hired</small><b>${s.company}</b><span>${s.role}</span></div>
      </div>
      <div class="spot-next">
        ${top.slice(1, 4).map((p) => `<div class="tilt" data-zoom="${p.img}"><img src="${p.img}" alt="" loading="lazy"/><div><b>${p.lpa} LPA</b><span>${p.name}</span><small>${p.company}</small></div></div>`).join('')}
      </div>
    </div>`;

  /* Leaderboard + hirers */
  /* Salary bands: tap to open the popup filtered to that range */
  const maxBand = Math.max(...BANDS.map((b) => IT_PLACEMENTS.filter(b.test).length));
  $('#bands').innerHTML = BANDS.map((b, i) => {
    const list = IT_PLACEMENTS.filter(b.test);
    return `<button class="band" data-band="${i}" style="--h:${(list.length / maxBand) * 100}%">
      <span class="band-bar"><i></i></span>
      <b>${list.length}</b><em>students</em>
      <span class="band-label">${b.label}</span>
      <span class="band-faces">${list.slice(0, 4).map((p) => `<img src="${p.img}" alt="" loading="lazy">`).join('')}</span>
    </button>`;
  }).join('');
  $('#bands').addEventListener('click', (e) => { const b = e.target.closest('[data-band]'); if (b) openAll({ dept: 'IT', band: +b.dataset.band }); });
  document.addEventListener('click', (e) => { if (e.target.closest('[data-open-all]')) openAll({ dept: 'All' }); });
  setupAll();
  $('#it-hirers').innerHTML = [...IT_HIRERS, ...IT_HIRERS].map((x) => `<span class="mq-item">${x}</span>`).join('');

  /* Degree-switch flip cards */
  $('#flip-grid').innerHTML = SWITCHERS.map((n) => IT_PLACEMENTS.find((p) => p.name === n)).filter(Boolean).map((p) => `
    <div class="flip" tabindex="0">
      <div class="flip-inner">
        <div class="flip-front glass">
          <small>Started as</small>
          <b>${p.degree}</b>
          <span>${p.college} · ${p.yop}</span>
          <div class="flip-arrow">↻ <em>Where are they now?</em></div>
        </div>
        <div class="flip-back">
          <img src="${p.img}" alt="${p.name} placed at ${p.company}" loading="lazy" />
          <div class="flip-tag"><b>${p.role}</b><span>@ ${p.company} · ${p.lpa} LPA</span></div>
        </div>
      </div>
    </div>`).join('');
  $$('.flip').forEach((f) => {
    f.addEventListener('click', () => f.classList.toggle('on'));
    f.addEventListener('keydown', (e) => e.key === 'Enter' && f.classList.toggle('on'));
  });

  /* Why IT + perks */
  $('#why-grid').innerHTML = WHY_IT.map(([i, t, d]) => `<div class="why glass tilt">${badge(i)}<h4>${t}</h4><p>${d}</p></div>`).join('');
  $('#perk-grid').innerHTML = PERKS.map(([i, t, d], n) => `<div class="perk glass tilt ${n === 0 || n === 5 ? 'wide' : ''}">${badge(i, 30)}<h4>${t}</h4><p>${d}</p></div>`).join('');

  /* 3D tech sphere (projected tag cloud) */
  techSphere($('#tech-sphere'));

  /* Generic 3D tilt */
  $$('.tilt').forEach((el) => {
    el.addEventListener('pointermove', (e) => {
      const b = el.getBoundingClientRect(), x = (e.clientX - b.left) / b.width - 0.5, y = (e.clientY - b.top) / b.height - 0.5;
      el.style.transform = `perspective(900px) rotateY(${x * 16}deg) rotateX(${-y * 14}deg) translateZ(8px)`;
    });
    el.addEventListener('pointerleave', () => (el.style.transform = ''));
  });

  /* WhatsApp FAB + social-proof toast */
  const d = BRANCH.phone.replace(/\D/g, '');
  $('#wa-fab').href = `https://wa.me/${d.length === 10 ? '91' + d : d}?text=${encodeURIComponent('Hi PUMO KCT! I want to know about your IT courses and a free demo class.')}`;
  const toast = $('#toast');
  let t = 0;
  const all = [...IT_PLACEMENTS];
  function showToast() {
    if (scrollY < innerHeight * 0.7) return; // the hero already has its own offer cards
    const p = all[t++ % all.length];
    toast.innerHTML = `<img src="${p.img}" alt="" /><div><b>${p.name}</b> was placed at <b>${p.company}</b><span>${p.role} · ${p.lpa} LPA · ${p.course}</span><u>See all placed students →</u></div>`;
    toast.classList.add('show');
    setTimeout(() => toast.classList.remove('show'), 5000);
  }
  setTimeout(() => { showToast(); setInterval(showToast, 9000); }, 7000);
  toast.addEventListener('click', () => openAll({ dept: 'All' }));

  // Clicking a course chip inside a toast/offer is not needed; keep openCourse available for future hooks.
  void openCourse; void PLACEMENTS;
}

/* ---------- All-placements popup ---------- */
export const BANDS = [
  { label: '5 LPA & above', test: (p) => p.lpa >= 5 },
  { label: '4 - 5 LPA', test: (p) => p.lpa >= 4 && p.lpa < 5 },
  { label: '3 - 4 LPA', test: (p) => p.lpa >= 3 && p.lpa < 4 },
  { label: 'Below 3 LPA', test: (p) => p.lpa < 3 },
];
const EVERYONE = [
  ...IT_PLACEMENTS.map((p) => ({ ...p, dept: 'IT' })),
  ...CORE_OFFICIAL.map((p) => ({ ...p, dept: 'Core Engineering' })),
  ...PLACEMENTS.map((p) => ({ ...p, role: 'Design Engineer', course: 'Mechanical / Core', dept: 'Core Engineering' })),
];
const state = { dept: 'IT', band: -1, q: '', sort: 'desc' };

function setupAll() {
  const modal = $('#allp');
  $('#allp-dept').innerHTML = ['All', 'IT', 'Core Engineering', 'International'].map((d) => `<button data-dept="${d}">${d}</button>`).join('');
  $('#allp-band').innerHTML = ['Any salary', ...BANDS.map((b) => b.label)].map((l, i) => `<button data-b="${i - 1}">${l}</button>`).join('');
  $('#allp-dept').addEventListener('click', (e) => { const b = e.target.closest('button'); if (b) { state.dept = b.dataset.dept; drawAll(); } });
  $('#allp-band').addEventListener('click', (e) => { const b = e.target.closest('button'); if (b) { state.band = +b.dataset.b; drawAll(); } });
  $('#allp-search').addEventListener('input', (e) => { state.q = e.target.value.toLowerCase(); drawAll(); });
  $('#allp-sort').addEventListener('change', (e) => { state.sort = e.target.value; drawAll(); });
  modal.addEventListener('click', (e) => { if (e.target.closest('[data-allp-close]')) closeAll(); });
  addEventListener('keydown', (e) => e.key === 'Escape' && closeAll());
}

export function openAll(opts = {}) {
  Object.assign(state, { dept: 'IT', band: -1, q: '' }, opts);
  $('#allp-search').value = '';
  drawAll();
  const m = $('#allp');
  m.classList.add('open'); m.setAttribute('aria-hidden', 'false');
  document.body.style.overflow = 'hidden';
  window.__lenis?.stop();
}
function closeAll() {
  const m = $('#allp');
  if (!m.classList.contains('open')) return;
  m.classList.remove('open'); m.setAttribute('aria-hidden', 'true');
  document.body.style.overflow = '';
  window.__lenis?.start();
}
function drawAll() {
  $$('#allp-dept button').forEach((b) => b.classList.toggle('active', b.dataset.dept === state.dept));
  $$('#allp-band button').forEach((b) => b.classList.toggle('active', +b.dataset.b === state.band));
  let list = EVERYONE.filter((p) => state.dept === 'All' || p.dept === state.dept || (state.dept === 'International' && p.intl));
  if (state.band >= 0) list = list.filter(BANDS[state.band].test);
  if (state.q) list = list.filter((p) => `${p.name} ${p.company} ${p.college} ${p.role}`.toLowerCase().includes(state.q));
  list.sort(state.sort === 'name' ? (a, b) => a.name.localeCompare(b.name) : state.sort === 'asc' ? (a, b) => a.lpa - b.lpa : (a, b) => b.lpa - a.lpa);
  $('#allp-count').textContent = `${list.length} student${list.length === 1 ? '' : 's'} · tap a poster to enlarge`;
  $('#allp-grid').innerHTML = list.length
    ? list.map((p) => `<figure data-zoom="${p.img}"><img src="${p.img}" alt="${p.name} placed at ${p.company}" loading="lazy">${p.intl ? '<em class="intl">International</em>' : ''}<figcaption><b>${p.lpa} LPA</b><span>${p.name}</span><small>${p.role} · ${p.company}</small><small>${p.college}</small></figcaption></figure>`).join('')
    : '<p class="allp-empty">No students match this filter yet.</p>';
}

function techSphere(el) {
  const N = TECH_CLOUD.length;
  const pts = TECH_CLOUD.map((name, i) => {
    const y = 1 - (i / (N - 1)) * 2, r = Math.sqrt(1 - y * y), th = i * Math.PI * (3 - Math.sqrt(5));
    const tag = document.createElement('span');
    tag.textContent = name;
    el.appendChild(tag);
    return { x: Math.cos(th) * r, y, z: Math.sin(th) * r, tag };
  });
  let ax = 0.003, ay = 0.006, tx = ax, ty = ay, visible = false;
  el.parentElement.addEventListener('pointermove', (e) => {
    const b = el.getBoundingClientRect();
    ty = ((e.clientX - b.left) / b.width - 0.5) * 0.04;
    tx = -((e.clientY - b.top) / b.height - 0.5) * 0.04;
  });
  el.parentElement.addEventListener('pointerleave', () => { tx = 0.003; ty = 0.006; });
  new IntersectionObserver(([e]) => (visible = e.isIntersecting)).observe(el);
  (function loop() {
    requestAnimationFrame(loop);
    if (!visible) return;
    ax += (tx - ax) * 0.05; ay += (ty - ay) * 0.05;
    const R = el.offsetWidth * 0.42, cx = Math.cos(ax), sx = Math.sin(ax), cy = Math.cos(ay), sy = Math.sin(ay);
    pts.forEach((p) => {
      let y = p.y * cx - p.z * sx, z = p.y * sx + p.z * cx;
      const x = p.x * cy + z * sy; z = -p.x * sy + z * cy;
      p.x = x; p.y = y; p.z = z;
      const k = (z + 2) / 3;
      p.tag.style.transform = `translate(-50%,-50%) translate(${x * R}px, ${y * R}px) scale(${0.6 + k * 0.6})`;
      p.tag.style.opacity = 0.25 + k * 0.75;
      p.tag.style.zIndex = Math.round(k * 100);
    });
  })();
}
