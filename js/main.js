import { BRANCH, COMPANY, LOCATIONS, PLACEMENTS, COURSES, JOURNEY, QUIZ, IT_PLACEMENTS } from './data.js?v=7';
import { renderIT, placedFor, TRACK_FILTERS } from './it.js?v=7';
import { icon, badge } from './icons.js?v=7';

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const byId = Object.fromEntries(COURSES.map((c) => [c.id, c]));
const hasGsap = typeof window.gsap !== 'undefined';
// Reveal tween that always lands at the element's real position and then hands styling back to CSS.
const from = (targets, vars) =>
  gsap.from(targets, { overwrite: 'auto', ...vars, clearProps: 'transform,opacity' });
const lpa = ([a, b]) => `₹${a}-${b} LPA`;
const telHref = (n) => 'tel:' + n.replace(/[^\d+]/g, '');
const waNumber = () => {
  const d = (BRANCH.whatsapp || BRANCH.phone).replace(/\D/g, '');
  return d.length === 10 ? '91' + d : d;
};

document.body.classList.add('loading');
$('#year').textContent = new Date().getFullYear();

/* ---------- Smooth scroll ---------- */
let lenis = null;
if (window.Lenis) {
  lenis = new Lenis({ lerp: 0.09 });
  window.__lenis = lenis;
  if (hasGsap) {
    gsap.registerPlugin(ScrollTrigger);
    lenis.on('scroll', ScrollTrigger.update);
    gsap.ticker.add((t) => lenis.raf(t * 1000));
    gsap.ticker.lagSmoothing(0);
  } else {
    (function raf(t) { lenis.raf(t); requestAnimationFrame(raf); })(0);
  }
}
$$('a[href^="#"]').forEach((a) =>
  a.addEventListener('click', (e) => {
    const t = $(a.getAttribute('href'));
    if (!t) return;
    e.preventDefault();
    $('#nav').classList.remove('open');
    lenis ? lenis.scrollTo(t, { offset: -70 }) : t.scrollIntoView({ behavior: 'smooth' });
  })
);

/* ---------- Render: about ---------- */
const statColors = ['#f5a91c', '#8fb3ff', '#ffd36b', '#ff9f1c', '#e8890c'];
$('#stats').innerHTML = COMPANY.stats
  .map((s, i) => `<div class="stat glass" style="--c:${statColors[i]}"><b data-count="${s.value}" data-suffix="${s.suffix}">0</b><span>${s.label}</span></div>`)
  .join('');
$('#pillars').innerHTML = COMPANY.pillars.map((p) => `<div class="pillar glass">${badge(p.icon)}<h4>${p.title}</h4><p>${p.text}</p></div>`).join('');
$('#md-quote').textContent = COMPANY.md.quote;
$('#md-name').textContent = COMPANY.md.name;
$('#md-role').textContent = COMPANY.md.role;
const marquee = (list) => [...list, ...list].map((x) => `<span class="mq-item">${x}</span>`).join('');
$('#partners').innerHTML = marquee(COMPANY.partners);
$('#core-posters').innerHTML = [...PLACEMENTS, ...PLACEMENTS].map((p) => `<img loading="lazy" src="${p.img}" alt="${p.name} placed at ${p.company}">`).join('');

/* ---------- Render: courses ---------- */
const groups = ['All', ...new Set(COURSES.map((c) => c.group))];
$('#filters').innerHTML = groups.map((g, i) => `<button class="${i ? '' : 'active'}" data-g="${g}">${g}</button>`).join('');
$('#course-grid').innerHTML = COURSES.map(
  (c) => `
  <article class="ccard glass" data-id="${c.id}" data-g="${c.group}" style="--c:${c.color}; --d:${c.demand}%" tabindex="0">
    <div class="cc-orb"></div><div class="glare"></div>
    <span class="cc-group">${c.group}</span>
    <h3>${c.name}</h3>
    <p class="cc-hook">${c.hook}</p>
    <div class="cc-meta"><span>${c.level}</span><span>${c.duration}</span><span>${c.hours}</span></div>
    <div class="cc-bottom">
      <div class="cc-sal"><small>Fresher salary</small><b>${lpa(c.salary[0])}</b></div>
      <div class="cc-demand" title="Industry demand ${c.demand}/100"><i></i></div>
      <span class="cc-go">Explore roadmap →</span>
    </div>
  </article>`
).join('');

$('#filters').addEventListener('click', (e) => {
  const b = e.target.closest('button');
  if (!b) return;
  $$('#filters button').forEach((x) => x.classList.toggle('active', x === b));
  const g = b.dataset.g;
  $('#aiml-banner').style.display = g === 'All' || g === 'AI / ML' ? '' : 'none';
  const cards = $$('.ccard');
  cards.forEach((c) => c.classList.toggle('hide', g !== 'All' && c.dataset.g !== g));
  if (hasGsap) gsap.fromTo(cards.filter((c) => !c.classList.contains('hide')), { y: 30, opacity: 0, rotateX: -12 }, { y: 0, opacity: 1, rotateX: 0, stagger: 0.05, duration: 0.6, ease: 'power3.out' });
});

// 3D tilt + glare
$$('.ccard').forEach((card) => {
  card.addEventListener('pointermove', (e) => {
    const b = card.getBoundingClientRect();
    const x = (e.clientX - b.left) / b.width, y = (e.clientY - b.top) / b.height;
    card.style.transform = `rotateY(${(x - 0.5) * 14}deg) rotateX(${(0.5 - y) * 12}deg) translateZ(10px)`;
    card.style.setProperty('--mx', x * 100 + '%');
    card.style.setProperty('--my', y * 100 + '%');
  });
  card.addEventListener('pointerleave', () => (card.style.transform = ''));
  card.addEventListener('click', () => openCourse(card.dataset.id));
  card.addEventListener('keydown', (e) => e.key === 'Enter' && openCourse(card.dataset.id));
});

/* ---------- Course panel ---------- */
const panel = $('#panel');
function openCourse(id) {
  const c = byId[id];
  if (!c) return;
  const max = Math.max(...c.salary.map((s) => s[1]));
  const circ = 2 * Math.PI * 50;
  $('#panel-body').innerHTML = `
    <div class="p-hero" style="--c:${c.color}">
      <div class="p-orb"></div>
      <span class="p-group">${c.group} · KCT Branch</span>
      <h2 id="p-title">${c.name}</h2>
      <p class="p-hook">${c.hook}</p>
      <div class="p-facts">
        <div><small>Level</small><b>${c.level}</b></div>
        <div><small>Duration</small><b>${c.duration}</b></div>
        <div><small>Training</small><b>${c.hours}</b></div>
        <div><small>Internship</small><b>Guaranteed</b></div>
      </div>
    </div>
    <div class="p-body" style="--c:${c.color}">
      <section class="p-block glass">
        <h3>${icon('route', 22)} Your roadmap</h3>
        <div class="rmap">${c.roadmap.map(([when, t, d]) => `<div class="rnode"><small>${when}</small><h5>${t}</h5><p>${d}</p></div>`).join('')}</div>
      </section>
      <div class="p-two">
        <section class="p-block glass">
          <h3>${icon('rupee', 22)} Salary ladder</h3>
          <div class="ladder">
            ${c.salary.map((s, i) => `<div class="rung"><div class="rung-bar" data-h="${(s[1] / max) * 100}">${s[0]}-${s[1]}</div><small>${['Fresher', '2-4 years', '5+ years'][i]}<br>LPA</small></div>`).join('')}
          </div>
          <p class="fine">Indicative Indian market ranges. Actual pay depends on company, city and skill.</p>
        </section>
        <section class="p-block glass">
          <h3>${icon('growth', 22)} Industry scope</h3>
          <div class="gauge">
            <svg viewBox="0 0 120 120"><circle class="g-bg" cx="60" cy="60" r="50"/><circle class="g-fg" cx="60" cy="60" r="50" stroke-dasharray="${circ}" stroke-dashoffset="${circ}" data-off="${circ * (1 - c.demand / 100)}"/></svg>
            <div><div class="gauge-num" data-count="${c.demand}" data-suffix="">0</div><small>Hiring demand score / 100</small></div>
          </div>
          <div class="tags-label">Job roles you can apply for</div>
          <div class="tags roles">${c.roles.map((r) => `<span>${r}</span>`).join('')}</div>
          <div class="tags-label">Industries hiring</div>
          <div class="tags">${c.sectors.map((r) => `<span>${r}</span>`).join('')}</div>
        </section>
      </div>
      ${placedFor(c.id).length ? `<section class="p-block glass">
        <h3>${icon('trophy', 22)} Real PUMO students placed from this track</h3>
        <div class="p-placed">${placedFor(c.id).map((p) => `<figure data-zoom="${p.img}"><img loading="lazy" src="${p.img}" alt="${p.name} placed at ${p.company}"><figcaption><b>${p.lpa} LPA</b>${p.name} · ${p.company}</figcaption></figure>`).join('')}</div>
      </section>` : ''}
      <section class="p-block glass">
        <h3>${icon('gear', 22)} Tools &amp; technologies</h3>
        <div class="tags stack">${c.stack.map((r) => `<span>${r}</span>`).join('')}</div>
      </section>
      <section class="p-block glass">
        <h3>${icon('build', 22)} Projects you'll build</h3>
        <div class="projects">${c.projects.map((p, i) => `<div><small>Project 0${i + 1}</small>${p}</div>`).join('')}</div>
      </section>
      <div class="p-cta">
        <div><h4>Ready to start ${c.short}?</h4><p class="fine" style="margin:4px 0 0">Free counselling and a live lab demo at the KCT branch.</p></div>
        <div style="display:flex;gap:10px;flex-wrap:wrap">
          <a class="btn btn-ghost" href="${telHref(BRANCH.phone)}">Call ${BRANCH.phone}</a>
          <a class="btn btn-primary" target="_blank" rel="noopener" href="https://wa.me/${waNumber()}?text=${encodeURIComponent(`Hi PUMO KCT, I'd like details about ${c.name}.`)}">Enquire on WhatsApp</a>
        </div>
      </div>
    </div>`;
  panel.classList.add('open');
  panel.setAttribute('aria-hidden', 'false');
  $('#panel-body').scrollTop = 0;
  lenis?.stop();
  document.body.style.overflow = 'hidden';

  requestAnimationFrame(() =>
    setTimeout(() => {
      $$('.rung-bar', panel).forEach((b) => (b.style.height = b.dataset.h + '%'));
      const g = $('.g-fg', panel); g.style.strokeDashoffset = g.dataset.off;
      countUp($('.gauge-num', panel));
      if (hasGsap) {
        from($$('.rnode', panel), { y: 30, opacity: 0, stagger: 0.08, duration: 0.6, ease: 'back.out(1.6)', delay: 0.1 });
        from($$('.tags span', panel), { scale: 0.6, opacity: 0, stagger: 0.015, duration: 0.4, ease: 'back.out(2)', delay: 0.3 });
        from($$('.projects div', panel), { rotateY: -40, opacity: 0, stagger: 0.1, duration: 0.7, ease: 'power3.out', delay: 0.4 });
      }
    }, 250)
  );
}
function closeCourse() {
  panel.classList.remove('open');
  panel.setAttribute('aria-hidden', 'true');
  lenis?.start();
  document.body.style.overflow = '';
}
panel.addEventListener('click', (e) => e.target.closest('[data-close]') && closeCourse());
addEventListener('keydown', (e) => e.key === 'Escape' && closeCourse());

/* ---------- Salary chart ---------- */
// Course list on the left; 3D salary columns for the selected course on the right.
const SCALE = 56; // LPA at the top of the column area, shared by every course so they compare honestly
const bestOf = (id) => {
  const list = placedFor(id);
  return list.length ? list.reduce((a, b) => (b.lpa > a.lpa ? b : a)) : null;
};
$('#sal-list').innerHTML = COURSES.map((c, i) => {
  const best = bestOf(c.id);
  return `<button class="sal-item${i ? '' : ' active'}" data-id="${c.id}" style="--c:${c.color}">
    <i></i><span><b>${c.short}</b><small>Fresher ₹${c.salary[0][0]}-${c.salary[0][1]} LPA</small></span>
    ${best ? `<em title="Best PUMO offer">${icon('trophy', 14)} ${best.lpa}</em>` : ''}
  </button>`;
}).join('');
let salId = COURSES[0].id;
function showSalary(id = salId) {
  salId = id;
  const c = byId[id], best = bestOf(id);
  const growth = Math.round(c.salary[2][1] / c.salary[0][0]);
  $$('.sal-item').forEach((b) => b.classList.toggle('active', b.dataset.id === id));
  $('#sal-stage').style.setProperty('--c', c.color);
  $('#sal-stage').innerHTML = `
    <div class="sal-top">
      <div><small>${c.group} · ${c.level} · ${c.duration}</small><h3>${c.name}</h3></div>
      <div class="sal-growth"><b>${growth}x</b><span>possible growth from<br>first job to senior</span></div>
    </div>
    <div class="sal-cols">
      ${best ? `<div class="sal-best" style="bottom:${(best.lpa / SCALE) * 100}%"><span>${icon('trophy', 14)} Best PUMO offer · <b>${best.lpa} LPA</b> · ${best.name} @ ${best.company}</span></div>` : ''}
      ${c.salary.map(([lo, hi], i) => `
        <div class="sal-col">
          <div class="prism" style="--hi:${(hi / SCALE) * 100}%; --lo:${(lo / hi) * 100}%">
            <div class="prism-label"><b>₹${lo}-${hi}</b><span>LPA</span></div>
            <div class="prism-body"><div class="prism-lo"></div></div>
          </div>
          <span class="sal-stage-name">${['Fresher', '2-4 years', '5+ years'][i]}</span>
        </div>`).join('')}
    </div>
    <div class="sal-foot">
      <div class="tags roles">${c.roles.slice(0, 4).map((r) => `<span>${r}</span>`).join('')}</div>
      <button class="btn btn-primary" data-open-course="${id}">See full roadmap</button>
    </div>`;
  if (hasGsap) gsap.fromTo('.prism', { height: 0 }, { height: (i, el) => el.style.getPropertyValue('--hi'), duration: 1, stagger: 0.12, ease: 'power3.out', clearProps: 'height' });
}
$('#sal-list').addEventListener('click', (e) => { const b = e.target.closest('.sal-item'); if (b) showSalary(b.dataset.id); });
$('#sal-stage').addEventListener('click', (e) => { const b = e.target.closest('[data-open-course]'); if (b) openCourse(b.dataset.openCourse); });
showSalary();

/* ---------- Journey ---------- */
$('#journey-steps').innerHTML = JOURNEY.map(([t, d, ic], i) => `<div class="jstep glass"><div class="jn">${icon(ic, 30)}<small>${i + 1}</small></div><div><h4>${t}</h4><p>${d}</p></div></div>`).join('');

/* ---------- IT sections + IT placement wall (3D ring) ---------- */
renderIT({ openCourse, countUp: (el) => countUp(el) });
const ring = $('#ring');
let ringList = IT_PLACEMENTS;
// Two stacked rows on one rotating cylinder, so every poster fits at a readable size.
function layoutRing() {
  const N = ringList.length, two = N > 6;
  const w = ring.offsetWidth, per = Math.max(6, two ? Math.ceil(N / 2) : N), step = 360 / per;
  const radius = Math.round((w + 16) / 2 / Math.tan(Math.PI / per));
  const dy = two ? w * 0.54 : 0;
  ring.innerHTML = ringList.map((p, i) => {
    const row = two ? i % 2 : 0, k = two ? Math.floor(i / 2) : i;
    return `<div class="pcard" data-zoom="${p.img}" style="transform: translateY(${row ? dy : -dy}px) rotateY(${k * step + (row ? step / 2 : 0)}deg) translateZ(${radius}px)"><img loading="lazy" src="${p.img}" alt="${p.name} placed at ${p.company}"><div class="ptag"><b>${p.lpa} LPA</b> · ${p.company}</div></div>`;
  }).join('');
  ring.dataset.r = radius;
}
layoutRing();
addEventListener('resize', layoutRing);
$('#it-filters').innerHTML = TRACK_FILTERS.map((f, i) => `<button class="${i ? '' : 'active'}" data-f="${f}">${f}</button>`).join('');
$('#it-filters').addEventListener('click', (e) => {
  const b = e.target.closest('button');
  if (!b) return;
  $$('#it-filters button').forEach((x) => x.classList.toggle('active', x === b));
  ringList = b.dataset.f === 'All' ? IT_PLACEMENTS : IT_PLACEMENTS.filter((p) => p.course === b.dataset.f);
  layoutRing();
  // Animate only the images: each .pcard's inline transform is what places it on the ring.
  if (hasGsap) gsap.fromTo('.pcard img', { scale: 0.5, opacity: 0 }, { scale: 1, opacity: 1, stagger: 0.03, duration: 0.6, ease: 'back.out(1.6)', clearProps: 'transform,opacity' });
  stage.classList.toggle('one-row', ringList.length <= 6);
});
let rot = 0, vel = 0.12, drag = false, lastX = 0, moved = 0;
const stage = $('#ring-stage');
stage.addEventListener('pointerdown', (e) => { drag = true; moved = 0; lastX = e.clientX; });
addEventListener('pointerup', () => (drag = false));
stage.addEventListener('pointermove', (e) => { if (!drag) return; moved += Math.abs(e.clientX - lastX); vel = (e.clientX - lastX) * 0.25; lastX = e.clientX; });
stage.addEventListener('click', (e) => { const c = e.target.closest('[data-zoom]'); if (c && moved < 6) zoom(c.dataset.zoom); });

/* ---------- Poster lightbox ---------- */
const lb = $('#lightbox');
function zoom(src) { $('img', lb).src = src; lb.classList.add('open'); lb.setAttribute('aria-hidden', 'false'); }
lb.addEventListener('click', () => { lb.classList.remove('open'); lb.setAttribute('aria-hidden', 'true'); });
document.addEventListener('click', (e) => {
  const z = e.target.closest('.p-placed [data-zoom], .spotlight [data-zoom], .offer-card[data-zoom], .allp-grid [data-zoom]');
  if (z) zoom(z.dataset.zoom);
});
let ringVisible = false;
new IntersectionObserver(([e]) => (ringVisible = e.isIntersecting)).observe(stage);
(function spin() {
  requestAnimationFrame(spin);
  if (!ringVisible) return;
  if (!drag) vel += (0.12 - vel) * 0.02;
  rot += vel;
  ring.style.transform = `translateZ(-${ring.dataset.r}px) rotateY(${rot}deg)`;
})();

/* ---------- Quiz ---------- */
let step = 0, score = {};
function renderQuiz() {
  const body = $('#quiz-body');
  $('#quiz-bar').style.width = (step / QUIZ.length) * 100 + '%';
  if (step < QUIZ.length) {
    const q = QUIZ[step];
    body.innerHTML = `<div class="quiz-step">Question ${step + 1} of ${QUIZ.length}</div><div class="quiz-q">${q.q}</div><div class="quiz-opts">${q.a.map(([t], i) => `<button data-i="${i}">${t}</button>`).join('')}</div>`;
  } else {
    const ranked = Object.entries(score).sort((a, b) => b[1] - a[1]).map(([id]) => byId[id]);
    const best = ranked[0];
    body.innerHTML = `<div class="result" style="--c:${best.color}">
      <div class="quiz-step">Your best-fit track</div>
      <div class="result-top"><div class="result-orb"></div><div><h3>${best.name}</h3><p class="alts">${best.duration} · Fresher ${lpa(best.salary[0])} · Demand ${best.demand}/100</p></div></div>
      <p class="alts">Also a strong match: ${ranked.slice(1, 3).map((c) => c.name).join(' and ')}</p>
      <div class="result-actions"><button class="btn btn-primary" data-open="${best.id}">See full roadmap</button><button class="btn btn-ghost" data-restart>Retake</button></div>
    </div>`;
  }
  if (hasGsap) from(body.children, { x: 40, opacity: 0, stagger: 0.06, duration: 0.5, ease: 'power3.out' });
}
$('#quiz-body').addEventListener('click', (e) => {
  const b = e.target.closest('button');
  if (!b) return;
  if (b.dataset.open) return openCourse(b.dataset.open);
  if ('restart' in b.dataset) { step = 0; score = {}; return renderQuiz(); }
  Object.entries(QUIZ[step].a[+b.dataset.i][1]).forEach(([k, v]) => (score[k] = (score[k] || 0) + v));
  step++;
  renderQuiz();
});
renderQuiz();

/* ---------- Contact ---------- */
$('#branch-name').textContent = BRANCH.name;
$('#branch-phone').textContent = BRANCH.phone;
$('#branch-phone').href = telHref(BRANCH.phone);
$('#global-phones').innerHTML = [
  ['India HQ', BRANCH.hq], ['UAE', '+971 561016865'], ['Malaysia', '+60 162592727'], ['USA', '+1 619-203-3624'],
].map(([c, n]) => `<a href="${telHref(n)}"><small>${c}</small>${n}</a>`).join('');
$('#course-select').innerHTML = COURSES.map((c) => `<option>${c.name}</option>`).join('') + '<option>Not sure yet</option>';
// The enquiry goes to the KCT branch WhatsApp, pre-filled with the visitor's details.
$('#enquiry').addEventListener('submit', (e) => {
  e.preventDefault();
  const form = e.target, f = new FormData(form);
  const name = String(f.get('name')).trim();
  const phone = String(f.get('phone')).replace(/[^\d]/g, '').replace(/^91(?=\d{10}$)/, '');
  const err = $('.form-err', form) || form.insertBefore(Object.assign(document.createElement('p'), { className: 'form-err' }), $('button[type=submit]', form));
  if (name.length < 2) { err.textContent = 'Please enter your name.'; return; }
  if (!/^[6-9]\d{9}$/.test(phone)) { err.textContent = 'Please enter a valid 10-digit mobile number.'; return; }
  err.textContent = '';

  const msg = [
    'Hi PUMO KCT Branch! I would like to book a free demo class.',
    `Name: ${name}`,
    `Phone: +91 ${phone}`,
    `Qualification: ${String(f.get('qual')).trim() || '-'}`,
    `Interested in: ${f.get('course')}`,
  ].join('\n');
  const url = `https://wa.me/${waNumber()}?text=${encodeURIComponent(msg)}`;
  // Phones open the WhatsApp app directly; desktops open WhatsApp Web / Desktop in a new tab.
  if (matchMedia('(pointer: coarse)').matches) location.href = url;
  else window.open(url, '_blank', 'noopener');

  form.classList.add('sent');
  $('.form-done', form)?.remove();
  form.insertAdjacentHTML('beforeend', `<div class="form-done">
    <b>${icon('zap', 18)} Almost done, ${name.split(' ')[0]}!</b>
    <p>WhatsApp has opened with your details filled in. Tap <strong>Send</strong> in WhatsApp so our KCT team receives it.</p>
    <div class="form-done-actions"><a class="btn btn-primary" href="${url}" target="_blank" rel="noopener">WhatsApp didn't open? Tap here</a><a class="btn btn-ghost" href="${telHref(BRANCH.phone)}">Call ${BRANCH.phone}</a></div>
  </div>`);
});

/* ---------- Nav ---------- */
$('.nav-burger').addEventListener('click', () => $('#nav').classList.toggle('open'));
const navLinks = $$('.nav-links a');
const sections = navLinks.map((a) => $(a.getAttribute('href')));
addEventListener('scroll', () => {
  $('#nav').classList.toggle('scrolled', scrollY > 40);
  const y = scrollY + innerHeight * 0.4;
  let cur = -1;
  sections.forEach((s, i) => { if (s && s.offsetTop <= y) cur = i; });
  navLinks.forEach((a, i) => a.classList.toggle('active', i === cur));
}, { passive: true });

/* ---------- Cursor glow ---------- */
const glow = $('.cursor-glow');
let gx = innerWidth / 2, gy = innerHeight / 2, cx = gx, cy = gy;
addEventListener('pointermove', (e) => { gx = e.clientX; gy = e.clientY; });
(function follow() { cx += (gx - cx) * 0.12; cy += (gy - cy) * 0.12; glow.style.transform = `translate(${cx - 230}px, ${cy - 230}px)`; requestAnimationFrame(follow); })();

/* ---------- Count-up ---------- */
function countUp(el) {
  const end = +el.dataset.count, suf = el.dataset.suffix || '', dec = end % 1 ? 1 : 0, t0 = performance.now();
  (function f(now) {
    const k = Math.min((now - t0) / 1400, 1), e = 1 - Math.pow(1 - k, 4);
    el.textContent = (end * e).toLocaleString('en-IN', { minimumFractionDigits: dec, maximumFractionDigits: dec }) + suf;
    if (k < 1) requestAnimationFrame(f);
  })(t0);
}

/* ---------- Scroll animations ---------- */
function splitTitles() {
  $$('.reveal-title').forEach((h) => {
    const walk = (node) => {
      [...node.childNodes].forEach((n) => {
        if (n.nodeType === 3) {
          const frag = document.createDocumentFragment();
          n.textContent.split(/(\s+)/).forEach((part) => {
            if (!part.trim()) return frag.append(part);
            const w = document.createElement('span'); w.className = 'w';
            const i = document.createElement('span'); i.textContent = part; w.append(i); frag.append(w);
          });
          n.replaceWith(frag);
        } else if (n.nodeType === 1 && !n.classList.contains('grad')) walk(n);
        else if (n.nodeType === 1) { const w = document.createElement('span'); w.className = 'w'; n.replaceWith(w); const i = document.createElement('span'); i.append(n); w.append(i); }
      });
    };
    walk(h);
  });
}

function animations() {
  if (!hasGsap) { $$('[data-count]').forEach(countUp); return; }
  splitTitles();
  $$('.reveal-title').forEach((h) =>
    from($$('.w > span', h), { yPercent: 110, rotate: 4, duration: 1, stagger: 0.06, ease: 'power4.out', scrollTrigger: { trigger: h, start: 'top 85%' } })
  );
  $$('.sec-lead, .partners, .aiml-banner, .filters, .bands, .quiz, .enquiry, .branch-card').forEach((el) =>
    from(el, { y: 40, opacity: 0, duration: 1, ease: 'power3.out', scrollTrigger: { trigger: el, start: 'top 88%' } })
  );
  $$('.stats, .pstats').forEach((g) =>
    ScrollTrigger.create({ trigger: g, start: 'top 85%', once: true, onEnter: () => {
      from(g.children, { y: 50, opacity: 0, rotateX: -30, stagger: 0.08, duration: 0.9, ease: 'power3.out' });
      $$('[data-count]', g).forEach(countUp);
    } })
  );
  from('.pillar', { y: 40, opacity: 0, stagger: 0.1, duration: 0.8, ease: 'power3.out', scrollTrigger: { trigger: '.pillars', start: 'top 85%' } });
  from('.md-card', { x: 60, opacity: 0, duration: 1, ease: 'power3.out', scrollTrigger: { trigger: '.md-card', start: 'top 88%' } });
  from('.globe-card', { scale: 0.9, opacity: 0, duration: 1.2, ease: 'power3.out', scrollTrigger: { trigger: '.globe-card', start: 'top 85%' } });
  from('.ccard', { y: 80, opacity: 0, rotateX: -25, stagger: 0.07, duration: 1, ease: 'power3.out', scrollTrigger: { trigger: '#course-grid', start: 'top 85%' } });
  ScrollTrigger.create({ trigger: '#sal', start: 'top 75%', once: true, onEnter: () => showSalary() });
  from('.sal-item', { x: -40, opacity: 0, stagger: 0.05, duration: 0.6, ease: 'power3.out', scrollTrigger: { trigger: '#sal', start: 'top 80%' } });
  from('.band', { y: 60, opacity: 0, stagger: 0.1, duration: 0.8, ease: 'back.out(1.4)', scrollTrigger: { trigger: '#bands', start: 'top 85%' } });

  // IT sections
  from('.spot-poster', { rotateY: -35, x: -80, opacity: 0, duration: 1.2, ease: 'power3.out', scrollTrigger: { trigger: '#spotlight', start: 'top 80%' } });
  from('.spot-body > *', { y: 40, opacity: 0, stagger: 0.1, duration: 0.9, ease: 'power3.out', scrollTrigger: { trigger: '#spotlight', start: 'top 80%' } });
  from('.flip', { rotateY: 90, opacity: 0, stagger: 0.12, duration: 1, ease: 'back.out(1.4)', scrollTrigger: { trigger: '#flip-grid', start: 'top 85%' } });
  from('.why', { y: 60, rotateX: -30, opacity: 0, stagger: 0.08, duration: 0.9, ease: 'power3.out', scrollTrigger: { trigger: '#why-grid', start: 'top 85%' } });
  from('.perk', { z: -300, scale: 0.7, opacity: 0, stagger: 0.07, duration: 0.9, ease: 'back.out(1.5)', scrollTrigger: { trigger: '#perk-grid', start: 'top 85%' } });
  from('.tech-sphere-wrap', { scale: 0.5, opacity: 0, duration: 1.4, ease: 'power3.out', scrollTrigger: { trigger: '#tech', start: 'top 75%' } });

  // Journey path draws as you scroll
  const path = $('#jp-fg'), len = path.getTotalLength();
  gsap.set(path, { strokeDasharray: len, strokeDashoffset: len });
  gsap.to(path, { strokeDashoffset: 0, ease: 'none', scrollTrigger: { trigger: '.journey-wrap', start: 'top 70%', end: 'bottom 70%', scrub: 0.6 } });
  $$('.jstep').forEach((s, i) =>
    from(s, { x: i % 2 ? 80 : -80, opacity: 0, rotateY: i % 2 ? -25 : 25, duration: 0.9, ease: 'power3.out', scrollTrigger: { trigger: s, start: 'top 85%' } })
  );
  from('#ring-stage', { scale: 0.7, opacity: 0, duration: 1.4, ease: 'power3.out', scrollTrigger: { trigger: '#ring-stage', start: 'top 85%' } });

  // Hero intro
  gsap.timeline()
    .from('.eyebrow', { y: 20, opacity: 0, duration: 0.6 })
    .from('.hero-title .line > span', { yPercent: 110, duration: 1.1, stagger: 0.12, ease: 'power4.out' }, '-=.3')
    .from('.hero-sub, .hero-ctas, .hero-chips', { y: 30, opacity: 0, stagger: 0.1, duration: 0.8, ease: 'power3.out' }, '-=.6')
    .from('.nav', { y: -80, opacity: 0, duration: 0.8, ease: 'power3.out' }, '-=1');
  gsap.to('.hero-content', { y: -120, opacity: 0, ease: 'none', scrollTrigger: { trigger: '#hero', start: 'top top', end: 'bottom top', scrub: true } });
  // Layout shifts after fonts and the 3D canvases load, so recalculate trigger points.
  document.fonts?.ready.then(() => ScrollTrigger.refresh());
  setTimeout(() => ScrollTrigger.refresh(), 1500);
}

/* ---------- 3D scenes (loaded separately so the page still works if WebGL/CDN fails) ---------- */
import('./bg3d.js?v=4')
  .then((m) => m.initBackground($('#bg3d')))
  .catch((e) => console.warn('Background 3D disabled:', e));
import('./hero3d.js?v=7')
  .then((m) => m.initHero({ canvas: $('#hero3d'), labelsEl: $('#orbit-labels'), courses: COURSES, onPick: openCourse }))
  .catch((e) => console.warn('Hero 3D disabled:', e));
import('./globe.js?v=4')
  .then((m) => m.initGlobe({ canvas: $('#globe'), tipEl: $('#globe-tip'), locations: LOCATIONS }))
  .catch((e) => console.warn('Globe disabled:', e));

/* ---------- Preloader ---------- */
let pct = 0;
const plCount = $('#pl-count');
const plTimer = setInterval(() => { pct = Math.min(pct + Math.ceil(Math.random() * 9), 96); plCount.textContent = pct; }, 60);
function finishLoad() {
  clearInterval(plTimer);
  plCount.textContent = 100;
  const pl = $('#preloader');
  const done = () => { pl.remove(); document.body.classList.remove('loading'); animations(); };
  if (hasGsap) gsap.to(pl, { clipPath: 'circle(0% at 50% 50%)', duration: 0.9, ease: 'power3.inOut', delay: 0.2, onComplete: done });
  else done();
}
if (document.readyState === 'complete') setTimeout(finishLoad, 600);
else addEventListener('load', () => setTimeout(finishLoad, 400));
