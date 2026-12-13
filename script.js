'use strict';

const { profile, abilities, projects, timeline } = window.portfolio;
const root = document.documentElement;
const select = (selector) => document.querySelector(selector);
const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)');
const desktopGallery = matchMedia('(min-width: 981px) and (min-height: 660px) and (pointer: fine) and (prefers-reduced-motion: no-preference)');
const finePointer = matchMedia('(hover: hover) and (pointer: fine)');
const number = (value) => String(value).padStart(2, '0');
const clamp = (value, min, max) => Math.max(min, Math.min(value, max));

function element(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined && text !== null) node.textContent = text;
  return node;
}

function setPhoto(image, photo) {
  if (!photo?.src) return;
  if (image.getAttribute('src') !== photo.src) image.setAttribute('src', photo.src);
  image.alt = photo.alt || '';
  if (photo.position) image.style.objectPosition = photo.position;
}

function photoElement(photo, className) {
  const image = element('img', className);
  image.decoding = 'async';
  setPhoto(image, photo);
  return image;
}

root.classList.add('js');
document.title = `${profile.name} | Marketing Portfolio`;
select('.wordmark').setAttribute('aria-label', `${profile.name}, home`);
document.querySelectorAll('[data-profile]').forEach((node) => {
  if (profile[node.dataset.profile]) node.textContent = profile[node.dataset.profile];
});
document.querySelectorAll('[data-photo]').forEach((image) => setPhoto(image, profile.photos?.[image.dataset.photo]));

/* Hero visual parallax & dark-mode cursor spotlight */
const hero = select('.hero');
const heroVisual = select('.hero-visual');
const heroPhoto = profile.photos?.hero?.src;
if (heroPhoto) {
  const photoUrl = new URL(heroPhoto, document.baseURI);
  heroVisual.style.setProperty('--hero-image', `url(${JSON.stringify(photoUrl.href)})`);
}

let pointerNormX = 0;
let pointerNormY = 0;

if (finePointer.matches && !reduceMotion.matches) {
  document.body.classList.add('has-pointer');
  window.addEventListener('pointermove', (event) => {
    if (event.pointerType !== 'mouse') return;
    root.style.setProperty('--cursor-x', `${event.clientX}px`);
    root.style.setProperty('--cursor-y', `${event.clientY}px`);
    pointerNormX = (event.clientX / Math.max(innerWidth, 1)) - 0.5;
    pointerNormY = (event.clientY / Math.max(innerHeight, 1)) - 0.5;
  }, { passive: true });
}

hero.addEventListener('pointermove', (event) => {
  if (reduceMotion.matches || !finePointer.matches || event.pointerType !== 'mouse') return;
  const bounds = hero.getBoundingClientRect();
  const x = (event.clientX - bounds.left) / bounds.width - .5;
  const y = (event.clientY - bounds.top) / bounds.height - .5;
  heroVisual.style.setProperty('--photo-x', `${x * 18}px`);
  heroVisual.style.setProperty('--photo-y', `${y * 12}px`);
});
hero.addEventListener('pointerleave', () => {
  heroVisual.style.removeProperty('--photo-x');
  heroVisual.style.removeProperty('--photo-y');
});

/* 3D WebGL Backdrop (Three.js) with 2D Canvas Particle Fallback */
const ambientCanvas = select('.ambient-canvas');
if (ambientCanvas) {
  let syncAmbient = () => {};

  function initThreeBackdrop() {
    if (!window.THREE) return false;
    try {
      const { THREE } = window;
      const renderer = new THREE.WebGLRenderer({ canvas: ambientCanvas, alpha: true, antialias: true, powerPreference: 'low-power' });
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));

      const scene = new THREE.Scene();
      const camera = new THREE.PerspectiveCamera(48, 1, 0.1, 100);
      camera.position.z = 8;

      const group = new THREE.Group();
      group.position.set(2.2, 0.2, -1);
      scene.add(group);

      const icoGeo = new THREE.IcosahedronGeometry(1.75, 1);
      const icoMat = new THREE.MeshBasicMaterial({ color: 0xa792ff, wireframe: true, transparent: true, opacity: 0.16 });
      const icoMesh = new THREE.Mesh(icoGeo, icoMat);
      group.add(icoMesh);

      const ringGeo = new THREE.TorusGeometry(2.55, 0.015, 12, 96);
      const ringMat = new THREE.MeshBasicMaterial({ color: 0xdcff98, transparent: true, opacity: 0.24 });
      const ringMesh = new THREE.Mesh(ringGeo, ringMat);
      ringMesh.rotation.x = Math.PI * 0.36;
      ringMesh.rotation.y = Math.PI * 0.12;
      group.add(ringMesh);

      const starCount = 150;
      const positions = new Float32Array(starCount * 3);
      const colors = new Float32Array(starCount * 3);
      const palette = [new THREE.Color(0xdcff98), new THREE.Color(0xa792ff), new THREE.Color(0x6ce8ff)];
      for (let i = 0; i < starCount; i++) {
        positions[i * 3] = (Math.random() - 0.5) * 18;
        positions[i * 3 + 1] = (Math.random() - 0.5) * 11;
        positions[i * 3 + 2] = (Math.random() - 0.5) * 8 - 1;
        const c = palette[i % palette.length];
        colors[i * 3] = c.r;
        colors[i * 3 + 1] = c.g;
        colors[i * 3 + 2] = c.b;
      }
      const starsGeo = new THREE.BufferGeometry();
      starsGeo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
      starsGeo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
      const starsMat = new THREE.PointsMaterial({ size: 0.055, vertexColors: true, transparent: true, opacity: 0.72 });
      const stars = new THREE.Points(starsGeo, starsMat);
      scene.add(stars);

      let rafId = 0;

      function resizeThree() {
        const w = Math.max(hero.clientWidth, 1);
        const h = Math.max(hero.clientHeight, 1);
        renderer.setSize(w, h, false);
        camera.aspect = w / h;
        camera.updateProjectionMatrix();
        group.visible = w > 760;
      }

      function tickThree(time) {
        if (reduceMotion.matches || root.dataset.theme === 'day' || document.hidden) {
          renderer.clear();
          rafId = 0;
          return;
        }
        const t = time * 0.00045;
        icoMesh.rotation.y = t * 0.7 + pointerNormX * 0.6;
        icoMesh.rotation.x = t * 0.4 + pointerNormY * 0.4;
        ringMesh.rotation.z = -t * 0.55;
        stars.rotation.y = t * 0.14 + pointerNormX * 0.25;
        stars.rotation.x = pointerNormY * 0.18;
        renderer.render(scene, camera);
        rafId = requestAnimationFrame(tickThree);
      }

      syncAmbient = () => {
        if (!reduceMotion.matches && root.dataset.theme === 'night' && !document.hidden) {
          if (!rafId) rafId = requestAnimationFrame(tickThree);
        } else if (rafId) {
          cancelAnimationFrame(rafId);
          rafId = 0;
          renderer.clear();
        }
      };

      resizeThree();
      syncAmbient();
      window.addEventListener('resize', resizeThree);
      return true;
    } catch {
      return false;
    }
  }

  function initCanvasFallback() {
    const ctx = ambientCanvas.getContext('2d');
    if (!ctx) return;
    let particles = [];
    let canvasFrame = 0;

    function resizeCanvas() {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const width = hero.clientWidth;
      const height = hero.clientHeight;
      ambientCanvas.width = Math.max(1, Math.floor(width * dpr));
      ambientCanvas.height = Math.max(1, Math.floor(height * dpr));
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const count = clamp(Math.floor((width * height) / 25000), 18, 48);
      const palette = ['rgba(220,255,152,', 'rgba(167,146,255,', 'rgba(108,232,255,'];
      particles = Array.from({ length: count }, (_, idx) => ({
        x: Math.random() * width,
        y: Math.random() * height,
        r: 0.9 + Math.random() * 1.8,
        vx: (Math.random() - 0.5) * 0.24,
        vy: -0.12 - Math.random() * 0.26,
        alpha: 0.24 + Math.random() * 0.48,
        phase: Math.random() * Math.PI * 2,
        color: palette[idx % palette.length],
      }));
    }

    function renderParticles(time) {
      if (reduceMotion.matches || root.dataset.theme === 'day' || document.hidden) {
        ctx.clearRect(0, 0, ambientCanvas.width, ambientCanvas.height);
        canvasFrame = 0;
        return;
      }
      const width = hero.clientWidth;
      const height = hero.clientHeight;
      ctx.clearRect(0, 0, width, height);
      for (const p of particles) {
        p.x += p.vx;
        p.y += p.vy;
        if (p.y < -12) p.y = height + 12;
        if (p.x < -12) p.x = width + 12;
        if (p.x > width + 12) p.x = -12;
        const pulse = 0.65 + 0.35 * Math.sin(time * 0.0018 + p.phase);
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        ctx.fillStyle = `${p.color}${(p.alpha * pulse).toFixed(2)})`;
        ctx.fill();
      }
      canvasFrame = requestAnimationFrame(renderParticles);
    }

    syncAmbient = () => {
      if (!reduceMotion.matches && root.dataset.theme === 'night' && !document.hidden) {
        if (!canvasFrame) canvasFrame = requestAnimationFrame(renderParticles);
      } else if (canvasFrame) {
        cancelAnimationFrame(canvasFrame);
        canvasFrame = 0;
        ctx.clearRect(0, 0, ambientCanvas.width, ambientCanvas.height);
      }
    };

    resizeCanvas();
    syncAmbient();
    window.addEventListener('resize', resizeCanvas);
  }

  if (!initThreeBackdrop()) initCanvasFallback();
  document.addEventListener('visibilitychange', syncAmbient);
  reduceMotion.addEventListener('change', syncAmbient);
  window.__syncParticles = syncAmbient;
}

/* Live clock */
const clock = select('.clock');
const copyrightYear = select('.current-year');
const timeFormat = new Intl.DateTimeFormat('en-IN', { timeZone: profile.timeZone, hour: 'numeric', minute: '2-digit', hour12: true });
const yearFormat = new Intl.DateTimeFormat('en-IN', { timeZone: profile.timeZone, year: 'numeric' });
function updateClock() {
  const now = new Date();
  clock.textContent = timeFormat.format(now);
  clock.dateTime = now.toISOString();
  copyrightYear.textContent = yearFormat.format(now);
}
updateClock();
setInterval(updateClock, 15_000);

/* Pull-cord theme switch */
const cord = select('.theme-cord');
function setTheme(theme) {
  root.dataset.theme = theme;
  const night = theme === 'night';
  cord.setAttribute('aria-checked', String(night));
  cord.title = night ? 'Pull to switch to light mode' : 'Pull to switch to dark mode';
  select('meta[name="theme-color"]').content = night ? '#050711' : '#f4f3fb';
  window.__syncParticles?.();
}
try {
  const saved = localStorage.getItem('portfolio-theme');
  if (saved === 'day' || saved === 'night') setTheme(saved);
} catch { /* Local storage can be unavailable for standalone files. */ }

function toggleTheme() {
  setTheme(root.dataset.theme === 'day' ? 'night' : 'day');
  try { localStorage.setItem('portfolio-theme', root.dataset.theme); } catch { /* Theme still works. */ }
}

let pull;
let suppressCordClickUntil = 0;
cord.addEventListener('pointerdown', (event) => {
  if (!event.isPrimary || event.button !== 0) return;
  pull = { id: event.pointerId, start: event.clientY, distance: 0 };
  cord.classList.add('is-pulling');
  cord.setPointerCapture(event.pointerId);
});
cord.addEventListener('pointermove', (event) => {
  if (pull?.id !== event.pointerId) return;
  pull.distance = clamp(event.clientY - pull.start, 0, 58);
  cord.style.setProperty('--pull', `${pull.distance}px`);
});
function endPull(event) {
  if (pull?.id !== event.pointerId) return;
  const distance = pull.distance;
  pull = null;
  cord.classList.remove('is-pulling');
  cord.style.removeProperty('--pull');
  if (event.type !== 'pointerup' || distance < 18) return;
  suppressCordClickUntil = performance.now() + 350;
  toggleTheme();
}
cord.addEventListener('pointerup', endPull);
cord.addEventListener('pointercancel', endPull);
cord.addEventListener('lostpointercapture', endPull);
cord.addEventListener('click', (event) => {
  if (event.detail && performance.now() < suppressCordClickUntil) return;
  toggleTheme();
  if (!reduceMotion.matches) cord.animate([{ transform: 'translateY(0)' }, { transform: 'translateY(8px)' }, { transform: 'translateY(0)' }], { duration: 280, easing: 'ease-out' });
});

/* Mobile navigation */
const nav = select('.site-nav');
const navLinks = [...nav.querySelectorAll('a')];
const menu = select('.menu-toggle');
function setMenu(open) {
  nav.classList.toggle('is-open', open);
  menu.setAttribute('aria-expanded', String(open));
}
menu.addEventListener('click', () => setMenu(menu.getAttribute('aria-expanded') === 'false'));
document.addEventListener('click', (event) => {
  if (nav.classList.contains('is-open') && !event.target.closest('.site-header')) setMenu(false);
});
document.addEventListener('keydown', (event) => {
  if (event.key !== 'Escape' || !nav.classList.contains('is-open')) return;
  setMenu(false);
  menu.focus();
});
navLinks.forEach((link) => link.addEventListener('click', () => {
  if (!nav.classList.contains('is-open')) return;
  setMenu(false);
  const destination = select(link.hash);
  destination.tabIndex = -1;
  destination.focus({ preventScroll: true });
}));

/* Dialog & New 3D Animated Card Screen */
const dialog = select('.detail-dialog');
const dialogBody = select('.dialog-body');
const doorNavControls = select('.door-nav-controls');
const flowToggle = select('.flow-toggle');
const doorModalPrev = select('.door-modal-prev');
const doorModalNext = select('.door-modal-next');

let dialogTrigger;
let openingDoor = null;
let doorTimer = 0;
let activeModalProjectIndex = -1;
let modalAutoFlowEnabled = true;
let modalFlowRaf = 0;
let modalFlowPaused = false;
let modalFlowTimer = 0;

function stopModalFlow() {
  if (modalFlowRaf) {
    cancelAnimationFrame(modalFlowRaf);
    modalFlowRaf = 0;
  }
  clearTimeout(modalFlowTimer);
}

const dialogCloseBtn = select('.dialog-close');

function showDialog(title, kicker, trigger, mode = '') {
  dialogTrigger = trigger;
  select('#dialog-title').textContent = title;
  select('.dialog-kicker').textContent = kicker;
  if (mode === 'project') {
    dialog.dataset.mode = 'project';
    doorNavControls.hidden = false;
    dialogCloseBtn.textContent = '×';
  } else if (mode === 'ability') {
    dialog.dataset.mode = 'ability';
    delete dialog.dataset.tone;
    doorNavControls.hidden = true;
    activeModalProjectIndex = -1;
    stopModalFlow();
    dialogCloseBtn.textContent = '× Close';
  } else {
    delete dialog.dataset.mode;
    delete dialog.dataset.tone;
    doorNavControls.hidden = true;
    activeModalProjectIndex = -1;
    stopModalFlow();
    dialogCloseBtn.textContent = '×';
  }
  if (!dialog.open) dialog.showModal();
}

function showDetails(title, kicker, summary, details, trigger, extras = [], listClass = '') {
  dialogBody.replaceChildren(element('p', '', summary), ...extras);
  if (details.length) {
    const bullets = element('ul', listClass);
    details.forEach((detail) => bullets.append(element('li', '', detail)));
    dialogBody.append(bullets);
  }
  showDialog(title, kicker, trigger);
}

dialogCloseBtn.addEventListener('click', () => dialog.close());
dialog.addEventListener('click', (event) => { if (event.target === dialog) dialog.close(); });
dialog.addEventListener('close', () => {
  stopModalFlow();
  delete dialog.dataset.mode;
  delete dialog.dataset.tone;
  doorNavControls.hidden = true;
  dialogCloseBtn.textContent = '×';
  openingDoor?.classList.remove('is-open');
  openingDoor = null;
  dialogTrigger?.focus({ preventScroll: true });
});

function buildContactLinksRow() {
  const row = element('div', 'contact-chip-row');
  if (profile.email) {
    const mail = element('a', 'contact-chip', `✉ ${profile.email}`);
    mail.href = `mailto:${profile.email}`;
    row.append(mail);
  }
  if (profile.phone) {
    const tel = element('a', 'contact-chip', `☎ ${profile.phone}`);
    tel.href = `tel:${profile.phoneHref || profile.phone.replace(/\s+/g, '')}`;
    row.append(tel);
  }
  if (profile.linkedin) {
    const li = element('a', 'contact-chip', 'LinkedIn ↗');
    li.href = profile.linkedin;
    li.target = '_blank';
    li.rel = 'noopener noreferrer';
    row.append(li);
  }
  return row;
}

select('[data-profile-open]').addEventListener('click', (event) => {
  const image = profile.photos?.profile;
  const extras = [];
  if (image) extras.push(photoElement(image, 'dialog-portrait'));
  extras.push(buildContactLinksRow());
  if (profile.certifications?.length) {
    const certGrid = element('div', 'cert-grid');
    profile.certifications.forEach((cert) => {
      const card = element('div', 'cert-card');
      card.append(
        element('span', 'cert-issuer', cert.issuer),
        element('strong', '', cert.title),
        element('p', '', cert.description)
      );
      certGrid.append(card);
    });
    extras.push(certGrid);
  }
  showDetails(profile.name, `About me · ${profile.course || 'MBA Marketing'}`, profile.intro, profile.details, event.currentTarget, extras);
});

/* Ability Calendar with 3D mouse tilt */
const calendar = select('.calendar');
const stack = select('.calendar-stack');
const page = select('.calendar-page');
const pageLabel = select('.page-label');
const pageTitle = select('.page-title');
const pageNote = select('.page-note');
const calendarCount = select('.calendar-count');
const calendarTurn = select('.calendar-turn');
const calendarPrevious = select('.calendar-prev');
const calendarNext = select('.calendar-next');
let abilityIndex = 0;
let turningPage;

if (finePointer.matches) {
  calendar.addEventListener('pointermove', (event) => {
    if (reduceMotion.matches || event.pointerType !== 'mouse') return;
    const rect = calendar.getBoundingClientRect();
    const px = (event.clientX - rect.left) / rect.width - 0.5;
    const py = (event.clientY - rect.top) / rect.height - 0.5;
    calendar.style.setProperty('--cal-ry', `${(px * 6).toFixed(2)}deg`);
    calendar.style.setProperty('--cal-rx', `${(-py * 5).toFixed(2)}deg`);
  });
  calendar.addEventListener('pointerleave', () => {
    calendar.style.removeProperty('--cal-rx');
    calendar.style.removeProperty('--cal-ry');
  });
}

function paintAbility(announce = false) {
  const ability = abilities[abilityIndex];
  page.dataset.tone = ability.tone;
  pageLabel.textContent = ability.label;
  pageTitle.textContent = ability.title;
  pageNote.textContent = ability.note;
  calendarCount.textContent = `${number(abilityIndex + 1)} / ${number(abilities.length)}`;
  if (announce) select('.calendar-status').textContent = `${ability.title}, ability ${abilityIndex + 1} of ${abilities.length}`;
}

function turnAbility(direction) {
  if (abilities.length < 2) return;
  turningPage?.remove();
  if (!reduceMotion.matches) {
    const outgoing = page.cloneNode(true);
    outgoing.removeAttribute('id');
    outgoing.querySelectorAll('[id]').forEach((item) => item.removeAttribute('id'));
    outgoing.setAttribute('aria-hidden', 'true');
    outgoing.classList.add('page-flip');
    outgoing.addEventListener('animationend', () => outgoing.remove(), { once: true });
    stack.append(outgoing);
    turningPage = outgoing;
  }
  abilityIndex = (abilityIndex + direction + abilities.length) % abilities.length;
  paintAbility(true);
}

if (abilities.length) {
  paintAbility();
  calendarTurn.disabled = calendarNext.disabled = calendarPrevious.disabled = abilities.length < 2;
  calendarTurn.addEventListener('click', () => turnAbility(1));
  calendarNext.addEventListener('click', () => turnAbility(1));
  calendarPrevious.addEventListener('click', () => turnAbility(-1));
  calendar.addEventListener('keydown', (event) => {
    if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
    event.preventDefault();
    turnAbility(event.key === 'ArrowLeft' ? -1 : 1);
  });
  function buildAbilityTradingCard(ability) {
    const scene = element('div', 'ability-tcg-scene');
    const card = element('div', 'ability-tcg-card');
    card.tabIndex = 0;
    card.setAttribute('role', 'button');
    card.setAttribute('aria-label', `${profile.name} — ${ability.title} ability card. Tap to flip.`);

    const addCorners = (face) => {
      ['tl', 'tr', 'bl', 'br'].forEach((pos) => {
        const c = element('span', `tcg-corner ${pos}`);
        c.setAttribute('aria-hidden', 'true');
        face.append(c);
      });
    };

    /* Front Face */
    const front = element('div', 'tcg-face tcg-front');
    addCorners(front);
    front.append(element('div', 'tcg-banner', profile.name));

    const portraitWrap = element('div', 'tcg-portrait-frame');
    const photo = profile.photos?.ability || profile.photos?.profile || profile.photos?.about;
    if (photo) portraitWrap.append(photoElement(photo, ''));
    front.append(portraitWrap);

    front.append(element('div', 'tcg-substrip', `${ability.title} · ${ability.label}`));

    const statsPanel = element('div', 'tcg-stats-panel');
    const scores = [92, 90, 86, 84];
    (ability.skills || []).slice(0, 4).forEach((skill, idx) => {
      if (idx === 2) statsPanel.append(element('div', 'tcg-stat-divider'));
      const score = scores[idx] ?? 85;
      const filled = Math.round(score / 10);
      const row = element('div', 'tcg-stat-row');
      row.append(element('span', 'tcg-stat-name', skill));

      const pips = element('span', 'tcg-pips');
      pips.setAttribute('aria-hidden', 'true');
      for (let i = 0; i < 10; i++) {
        const pip = element('span', i < filled ? 'is-filled' : 'is-empty', i < filled ? '◆' : '◇');
        pips.append(pip);
      }
      row.append(pips, element('span', 'tcg-stat-score', String(score)));
      statsPanel.append(row);
    });
    front.append(statsPanel);

    const footerBar = element('div', 'tcg-footer-bar');
    const city = (profile.location || 'Ahmedabad').split(',')[0].trim();
    const mkCol = (label, value) => {
      const col = element('span');
      col.append(document.createTextNode(`${label} `), element('b', '', value));
      return col;
    };
    footerBar.append(mkCol('based', city), mkCol('focus', 'MBA+PGPCE'), mkCol('status', 'Open to work'));
    front.append(footerBar);

    /* Back Face */
    const back = element('div', 'tcg-face tcg-back');
    addCorners(back);
    back.append(
      element('div', 'tcg-back-crest', profile.initials || 'MS'),
      element('h3', '', ability.title),
      element('p', '', ability.note)
    );
    const backPills = element('div', 'tcg-back-pills');
    (ability.skills || []).forEach((s) => backPills.append(element('span', '', s)));
    back.append(backPills);

    card.append(front, back);
    scene.append(card);

    /* 3D Interactive Tilt, Drag & Tap-to-Flip */
    let cardDrag = null;
    let suppressFlipUntil = 0;

    card.addEventListener('pointerdown', (e) => {
      if (e.button !== 0) return;
      cardDrag = { id: e.pointerId, startX: e.clientX, startY: e.clientY, moved: false };
      card.classList.add('is-dragging');
      card.setPointerCapture(e.pointerId);
    });

    card.addEventListener('pointermove', (e) => {
      if (reduceMotion.matches) return;
      const rect = card.getBoundingClientRect();
      const nx = clamp((e.clientX - rect.left) / rect.width, 0, 1);
      const ny = clamp((e.clientY - rect.top) / rect.height, 0, 1);
      card.style.setProperty('--tcg-mx', `${(nx * 100).toFixed(1)}%`);
      card.style.setProperty('--tcg-my', `${(ny * 100).toFixed(1)}%`);

      if (cardDrag?.id === e.pointerId) {
        const dx = e.clientX - cardDrag.startX;
        const dy = e.clientY - cardDrag.startY;
        if (Math.hypot(dx, dy) > 6) cardDrag.moved = true;
        card.style.setProperty('--tcg-ry', `${clamp(dx * 0.28, -28, 28).toFixed(2)}deg`);
        card.style.setProperty('--tcg-rx', `${clamp(-dy * 0.24, -22, 22).toFixed(2)}deg`);
      } else if (finePointer.matches && e.pointerType === 'mouse') {
        card.style.setProperty('--tcg-ry', `${((nx - 0.5) * 18).toFixed(2)}deg`);
        card.style.setProperty('--tcg-rx', `${((0.5 - ny) * 14).toFixed(2)}deg`);
      }
    });

    function releaseCard(e) {
      if (cardDrag?.id !== e.pointerId) return;
      const moved = cardDrag.moved;
      cardDrag = null;
      card.classList.remove('is-dragging');
      if (moved) {
        suppressFlipUntil = performance.now() + 260;
        card.style.removeProperty('--tcg-rx');
        card.style.removeProperty('--tcg-ry');
      }
    }
    card.addEventListener('pointerup', releaseCard);
    card.addEventListener('pointercancel', releaseCard);
    card.addEventListener('pointerleave', () => {
      if (!cardDrag) {
        card.style.removeProperty('--tcg-rx');
        card.style.removeProperty('--tcg-ry');
      }
    });
    card.addEventListener('click', () => {
      if (performance.now() < suppressFlipUntil) return;
      card.classList.toggle('is-flipped');
    });
    card.addEventListener('keydown', (e) => {
      if (e.key === ' ' || e.key === 'Enter') {
        e.preventDefault();
        card.classList.toggle('is-flipped');
      }
    });

    const hint = element('p', 'tcg-hint', 'TILT OR DRAG IT · TAP TO FLIP');
    return [scene, hint];
  }

  select('.calendar-details').addEventListener('click', (event) => {
    const ability = abilities[abilityIndex];
    dialogBody.replaceChildren(...buildAbilityTradingCard(ability));
    showDialog(ability.title, 'Ability card', event.currentTarget, 'ability');
  });
} else {
  calendar.hidden = true;
}
reduceMotion.addEventListener('change', () => { if (reduceMotion.matches) turningPage?.remove(); });

/* Contact Dialog */
select('[data-contact-open]').addEventListener('click', (event) => {
  const message = profile.email ? `Draft a message to ${profile.email}.` : 'Contact details are coming soon. You can draft and copy a message here.';
  const form = element('form', 'dialog-form');
  const subject = element('input');
  const body = element('textarea');
  subject.name = 'subject';
  body.name = 'message';
  subject.required = body.required = true;
  const subjectLabel = element('label', '', 'Subject');
  const bodyLabel = element('label', '', 'Message');
  subjectLabel.append(subject);
  bodyLabel.append(body);
  const actions = element('div', 'form-actions');
  const copyButton = element('button', 'button button-primary', 'Copy message');
  copyButton.type = 'submit';
  actions.append(copyButton);
  if (profile.email) {
    const emailButton = element('button', 'button button-outline', 'Open email app');
    emailButton.type = 'submit';
    emailButton.value = 'email';
    actions.append(emailButton);
  }
  const status = element('p', 'form-status');
  status.setAttribute('role', 'status');
  form.append(subjectLabel, bodyLabel, actions, status);
  dialogBody.replaceChildren(element('p', '', message), buildContactLinksRow(), form);
  form.addEventListener('submit', async (submitEvent) => {
    submitEvent.preventDefault();
    if (submitEvent.submitter?.value === 'email') {
      location.href = `mailto:${profile.email}?subject=${encodeURIComponent(subject.value)}&body=${encodeURIComponent(body.value)}`;
      return;
    }
    const draft = `${subject.value}\n\n${body.value}`;
    try {
      await navigator.clipboard.writeText(draft);
      status.textContent = 'Message copied.';
    } catch {
      const fallback = form.querySelector('[readonly]') ?? element('textarea');
      fallback.readOnly = true;
      fallback.value = draft;
      fallback.setAttribute('aria-label', 'Message draft to copy');
      status.textContent = 'Select and copy the draft below.';
      form.append(fallback);
      fallback.select();
    }
  });
  showDialog('Get in touch', 'Contact', event.currentTarget);
});

/* =========================================================
   3D DOORS -> SWING OPEN -> NEW 3D ANIMATED CARD FLOW SCREEN
   ========================================================= */
const work = select('.work');
const gallery = select('.gallery');
const track = select('.gallery-track');
const galleryFooter = select('.gallery-footer');
const galleryTip = select('.gallery-tip');
const previous = select('.gallery-prev');
const next = select('.gallery-next');
const doorButtons = [];

function getProjectCards(project) {
  if (project.cards?.length) return project.cards;
  return (project.details || []).map((detail, idx) => ({
    kicker: `${number(idx + 1)} · Highlight`,
    title: project.title,
    body: detail,
    highlight: idx === 0 ? project.metric : undefined,
  }));
}

function getProjectLinks(project) {
  const seen = new Set();
  const list = [];
  if (project.companyLink?.url) {
    seen.add(project.companyLink.url);
    list.push(project.companyLink);
  }
  (project.cards || []).forEach((card) => {
    (card.links || []).forEach((link) => {
      if (link.url && !seen.has(link.url)) {
        seen.add(link.url);
        list.push(link);
      }
    });
  });
  return list;
}

function buildCardVisual(kind) {
  const wrap = element('div', `card-visual card-visual-${kind}`);
  wrap.setAttribute('aria-hidden', 'true');

  if (kind === 'creators') {
    const rows = [
      ['500+ Profiles Evaluated', 'Instagram · HashFame · Qoruz', '100%'],
      ['Up to 30 Emails / Day', 'Personalized Creator Outreach', '68%'],
      ['2 Exclusive Signings', 'Talent Management Partnerships', '34%'],
    ];
    rows.forEach(([label, sub, width]) => {
      const row = element('div', 'cv-funnel-row');
      const head = element('div', 'cv-funnel-head');
      head.append(element('strong', '', label), element('span', '', sub));
      const bar = element('div', 'cv-funnel-bar');
      const fill = element('span');
      fill.style.width = width;
      bar.append(fill);
      row.append(head, bar);
      wrap.append(row);
    });
  } else if (kind === 'campaigns') {
    const steps = [
      ['30–40 Calls/Day', 'Shortlist & Engage'],
      ['Shipments', 'Product Seeding'],
      ['QA & Approvals', 'Revisions & Timelines'],
      ['8+ Campaigns', 'Live Metrics & Insights'],
    ];
    steps.forEach(([title, sub], idx) => {
      const step = element('div', 'cv-pipe-step');
      step.append(element('b', '', number(idx + 1)), element('strong', '', title), element('span', '', sub));
      wrap.append(step);
    });
  } else if (kind === 'agency') {
    const stats = [
      ['15 Days', 'Competition Sprint'],
      ['2 Clients', 'Networking & Pitch'],
      ['₹41,000', 'Team Revenue'],
      ['1st Place', 'Business Baazigar'],
    ];
    stats.forEach(([val, lbl]) => {
      const tile = element('div', 'cv-metric-tile');
      tile.append(element('strong', '', val), element('span', '', lbl));
      wrap.append(tile);
    });
  } else if (kind === 'research') {
    const cols = [
      ['Primary Survey · 2026', '102 Respondents', 'Likert-scale study on influencer trust & purchase intention (Gen C Media).'],
      ['Field Study · Sep–Nov 2025', 'Street Vendors', 'On-ground study on pricing, demand patterns & consumer behaviour.'],
    ];
    cols.forEach(([tag, head, desc]) => {
      const box = element('div', 'cv-research-col');
      box.append(element('small', '', tag), element('strong', '', head), element('p', '', desc));
      wrap.append(box);
    });
  } else if (kind === 'events') {
    const tiles = [
      ['Cultural Committee', '14–16 Members · 4–5 Institutional Events'],
      ['25th Anniv. & Convocation', 'Production & Logistics Execution'],
      ['TEDxNBS · Nov 2025', 'Decoration, Aesthetics & Stage Flow'],
      ['HubSpot Academy', 'Content & Digital Marketing Certified'],
    ];
    tiles.forEach(([head, sub]) => {
      const tile = element('div', 'cv-event-tile');
      tile.append(element('strong', '', head), element('span', '', sub));
      wrap.append(tile);
    });
  }
  return wrap;
}

function buildLinkPreviewCard(link) {
  const anchor = element('a', 'link-preview-card');
  anchor.href = link.url;
  anchor.target = '_blank';
  anchor.rel = 'noopener noreferrer';

  const avatar = element('span', 'link-preview-avatar');
  avatar.append(element('span', '', link.initials || link.name.slice(0, 2).toUpperCase()));

  const info = element('span', 'link-preview-info');
  const top = element('span', 'link-preview-top');
  top.append(element('strong', '', link.name));
  if (link.role) top.append(element('em', 'link-preview-role', link.role));

  const cleanHandle = link.handle || '';
  const cleanHost = 'instagram.com/' + cleanHandle.replace(/^@/, '');
  const sub = element('span', 'link-preview-sub', `${cleanHandle} · ${cleanHost}`);
  info.append(top, sub);

  const arrow = element('span', 'link-preview-arrow', '↗');
  arrow.setAttribute('aria-hidden', 'true');
  anchor.append(avatar, info, arrow);
  return anchor;
}

function buildProjectPortalScreen(projectIndex) {
  stopModalFlow();
  activeModalProjectIndex = projectIndex;
  const project = projects[projectIndex];
  const triggerBtn = doorButtons[projectIndex];
  dialog.dataset.tone = project.tone;

  doorButtons.forEach((btn, idx) => btn.classList.toggle('is-open', idx === projectIndex));
  openingDoor = triggerBtn;

  const heroStrip = element('div', 'project-hero-strip');
  const heroLeft = element('div', 'project-hero-left');
  heroLeft.append(element('p', 'project-hero-summary', project.summary));
  if (project.companyLink?.url) {
    const companyBtn = element('a', 'company-link-pill');
    companyBtn.href = project.companyLink.url;
    companyBtn.target = '_blank';
    companyBtn.rel = 'noopener noreferrer';
    const dot = element('span', 'company-link-avatar', project.companyLink.initials || 'IG');
    const label = element('span', '', `${project.companyLink.name} (${project.companyLink.handle})`);
    const arrow = element('span', '', '↗');
    companyBtn.append(dot, label, arrow);
    heroLeft.append(companyBtn);
  }
  const metric = element('div', 'case-metric');
  metric.append(element('strong', '', project.metric), element('span', '', project.artLabel));
  heroStrip.append(heroLeft, metric);

  const flowWrap = element('div', 'door-flow-wrap');
  const viewport = element('div', 'door-flow-viewport');
  viewport.tabIndex = 0;
  viewport.setAttribute('aria-label', `${project.title} project cards`);
  const flowTrack = element('div', 'door-flow-track');
  const rail = element('div', 'flow-rail');
  rail.setAttribute('aria-label', 'Card navigation');

  const cardsData = getProjectCards(project);
  const cardNodes = [];
  const railDots = [];

  cardsData.forEach((card, idx) => {
    const cardEl = element('article', 'flow-card is-entering');
    cardEl.style.setProperty('--card-index', String(idx));
    cardEl.addEventListener('animationend', () => cardEl.classList.remove('is-entering'), { once: true });

    const top = element('div', 'flow-card-top');
    top.append(element('span', 'flow-card-kicker', card.kicker || `${number(idx + 1)} · Detail`));
    if (card.highlight) top.append(element('span', 'flow-card-highlight', card.highlight));
    cardEl.append(top);
    cardEl.append(element('h3', '', card.title));
    if (card.body) cardEl.append(element('p', '', card.body));

    if (card.tags?.length) {
      const tagsWrap = element('div', 'flow-card-tags');
      card.tags.forEach((tag) => tagsWrap.append(element('span', '', tag)));
      cardEl.append(tagsWrap);
    }
    if (card.visual) {
      cardEl.append(buildCardVisual(card.visual));
    }
    if (card.links?.length) {
      const linksGrid = element('div', 'link-preview-grid');
      card.links.forEach((link) => linksGrid.append(buildLinkPreviewCard(link)));
      cardEl.append(linksGrid);
    }
    if (card.photos?.length) {
      const photoGrid = element('div', 'case-photos');
      card.photos.forEach((photo) => photoGrid.append(photoElement(photo, 'case-image')));
      cardEl.append(photoGrid);
    }

    flowTrack.append(cardEl);
    cardNodes.push(cardEl);

    const dot = element('button', 'flow-rail-dot');
    dot.type = 'button';
    dot.setAttribute('aria-label', `Jump to card ${idx + 1}: ${card.title}`);
    dot.addEventListener('click', () => {
      pauseModalTemporarily(2500);
      cardEl.scrollIntoView({ behavior: reduceMotion.matches ? 'auto' : 'smooth', block: 'center' });
    });
    rail.append(dot);
    railDots.push(dot);
  });

  viewport.append(flowTrack);
  flowWrap.append(viewport, rail);
  dialogBody.replaceChildren(heroStrip, flowWrap);

  function updateModalFocus() {
    const viewRect = viewport.getBoundingClientRect();
    const viewCenter = viewRect.top + viewRect.height * 0.48;
    let bestIdx = 0;
    let bestDist = Infinity;
    cardNodes.forEach((cardEl, idx) => {
      const rect = cardEl.getBoundingClientRect();
      const dist = Math.abs((rect.top + rect.height * 0.5) - viewCenter);
      const norm = clamp(1 - dist / Math.max(viewRect.height * 0.65, 1), 0, 1);
      cardEl.style.setProperty('--card-focus', norm.toFixed(3));
      if (dist < bestDist) { bestDist = dist; bestIdx = idx; }
    });
    railDots.forEach((dot, idx) => dot.classList.toggle('is-active', idx === bestIdx));
  }

  let flowAccum = 0;
  let lastTime = 0;
  let holdBottom = 0;

  function pauseModalTemporarily(ms = 1400) {
    modalFlowPaused = true;
    clearTimeout(modalFlowTimer);
    modalFlowTimer = setTimeout(() => { modalFlowPaused = false; lastTime = performance.now(); }, ms);
  }

  function stepModalFlow(now) {
    if (!dialog.open || dialog.dataset.mode !== 'project') { modalFlowRaf = 0; return; }
    if (!lastTime) lastTime = now;
    const dt = Math.min(now - lastTime, 50);
    lastTime = now;
    if (modalAutoFlowEnabled && !reduceMotion.matches && !modalFlowPaused) {
      const maxScroll = Math.max(0, viewport.scrollHeight - viewport.clientHeight);
      if (maxScroll > 4) {
        if (viewport.scrollTop >= maxScroll - 1) {
          if (!holdBottom) holdBottom = now + 1700;
          if (now >= holdBottom) {
            holdBottom = 0;
            viewport.scrollTo({ top: 0, behavior: 'smooth' });
            pauseModalTemporarily(1100);
          }
        } else {
          holdBottom = 0;
          flowAccum += dt * 0.028;
          if (flowAccum >= 1) {
            const step = Math.floor(flowAccum);
            flowAccum -= step;
            viewport.scrollTop += step;
          }
        }
      }
    }
    updateModalFocus();
    modalFlowRaf = requestAnimationFrame(stepModalFlow);
  }

  viewport.addEventListener('scroll', updateModalFocus, { passive: true });
  viewport.addEventListener('pointerenter', () => { modalFlowPaused = true; clearTimeout(modalFlowTimer); });
  viewport.addEventListener('pointerleave', () => pauseModalTemporarily(700));
  viewport.addEventListener('wheel', () => pauseModalTemporarily(2200), { passive: true });
  viewport.addEventListener('touchstart', () => pauseModalTemporarily(2400), { passive: true });

  flowToggle.setAttribute('aria-pressed', String(modalAutoFlowEnabled && !reduceMotion.matches));
  flowToggle.disabled = reduceMotion.matches;

  const kickerText = project.timeframe
    ? `Door ${number(projectIndex + 1)} · ${project.category} · ${project.organization} · ${project.timeframe}`
    : `Door ${number(projectIndex + 1)} · ${project.category} · ${project.organization}`;
  showDialog(project.title, kickerText, triggerBtn, 'project');

  requestAnimationFrame(() => {
    updateModalFocus();
    if (!reduceMotion.matches) {
      lastTime = 0;
      pauseModalTemporarily(900);
      modalFlowRaf = requestAnimationFrame(stepModalFlow);
    }
  });
}

flowToggle.addEventListener('click', () => {
  modalAutoFlowEnabled = !modalAutoFlowEnabled;
  flowToggle.setAttribute('aria-pressed', String(modalAutoFlowEnabled));
  if (modalAutoFlowEnabled) modalFlowPaused = false;
});
doorModalPrev.addEventListener('click', () => {
  if (activeModalProjectIndex < 0) return;
  buildProjectPortalScreen((activeModalProjectIndex - 1 + projects.length) % projects.length);
});
doorModalNext.addEventListener('click', () => {
  if (activeModalProjectIndex < 0) return;
  buildProjectPortalScreen((activeModalProjectIndex + 1) % projects.length);
});

dialog.addEventListener('keydown', (event) => {
  if (dialog.dataset.mode !== 'project') return;
  if (event.key === 'ArrowLeft') { event.preventDefault(); doorModalPrev.click(); }
  else if (event.key === 'ArrowRight') { event.preventDefault(); doorModalNext.click(); }
});

function openDoorAndLaunchScreen(projectIndex, button) {
  if (dialog.open) return;
  clearTimeout(doorTimer);
  openingDoor?.classList.remove('is-open');
  openingDoor = button;
  button.classList.add('is-open');

  const launch = () => {
    if (dialog.open) { button.classList.remove('is-open'); return; }
    buildProjectPortalScreen(projectIndex);
  };
  if (reduceMotion.matches) launch();
  else doorTimer = setTimeout(launch, 300);
}

const doors = projects.map((project, projectIndex) => {
  const door = element('article', 'door');
  door.dataset.tone = project.tone;

  const button = element('button', 'door-button');
  button.type = 'button';
  button.setAttribute('aria-haspopup', 'dialog');
  button.setAttribute('aria-label', `Open ${project.category}: ${project.title}`);

  const inside = element('span', 'door-reveal');
  inside.setAttribute('aria-hidden', 'true');
  if (project.photos?.[0]) {
    const preview = photoElement({ src: project.photos[0].src }, 'door-photo');
    preview.loading = 'lazy';
    inside.append(preview);
  }
  const doorLinks = getProjectLinks(project);
  if (doorLinks.length) {
    const portalLinks = element('span', 'door-portal-links');
    doorLinks.slice(0, 3).forEach((link) => {
      const chip = element('span', 'door-portal-chip');
      chip.append(element('b', '', link.initials || 'IG'), element('span', '', link.handle || link.name));
      portalLinks.append(chip);
    });
    if (doorLinks.length > 3) {
      portalLinks.append(element('span', 'door-portal-more', `+${doorLinks.length - 3} more`));
    }
    inside.append(portalLinks);
  }
  inside.append(
    element('strong', '', project.metric),
    element('small', '', project.artLabel),
    element('span', 'door-portal-cta', doorLinks.length ? `Explore ${doorLinks.length} preview${doorLinks.length > 1 ? 's' : ''} →` : 'Enter case study →')
  );

  const leaf = element('span', 'door-leaf');
  const sheen = element('span', 'door-sheen');
  sheen.setAttribute('aria-hidden', 'true');
  const handle = element('span', 'door-handle');
  handle.setAttribute('aria-hidden', 'true');
  const subLabel = doorLinks.length > 1
    ? `${project.metric} · ${doorLinks.length} Live Links`
    : doorLinks.length === 1
      ? `${project.metric} · ${doorLinks[0].handle}`
      : `${project.metric} · ${project.organization}`;
  leaf.append(
    sheen,
    element('span', 'door-index', number(projectIndex + 1)),
    element('span', 'door-plaque', project.category),
    element('span', 'door-subplaque', subLabel),
    handle
  );

  button.append(inside, leaf);
  door.append(button);
  track.append(door);
  doorButtons.push(button);

  if (finePointer.matches) {
    button.addEventListener('pointermove', (event) => {
      if (reduceMotion.matches || event.pointerType !== 'mouse' || button.classList.contains('is-open')) return;
      const rect = button.getBoundingClientRect();
      const px = (event.clientX - rect.left) / rect.width;
      const py = (event.clientY - rect.top) / rect.height;
      button.style.setProperty('--mx', `${(px * 100).toFixed(1)}%`);
      button.style.setProperty('--my', `${(py * 100).toFixed(1)}%`);
      button.style.setProperty('--door-ry', `${((px - 0.5) * 8).toFixed(2)}deg`);
      button.style.setProperty('--door-rx', `${((0.5 - py) * 5).toFixed(2)}deg`);
    });
    button.addEventListener('pointerleave', () => {
      button.style.removeProperty('--door-rx');
      button.style.removeProperty('--door-ry');
    });
  }

  button.addEventListener('click', () => openDoorAndLaunchScreen(projectIndex, button));
  return door;
});

/* =========================================================
   MY STORY — 5 STORY POINTS + 5 CROSSFADING 3D PHOTOS
   ========================================================= */
const story = select('.story');
const timelineList = select('.timeline');
const storyPhotoStack = select('.story-photo-stack');
const storyDotsContainer = select('.story-dots');
const storyYear = select('.story-year');
const storyMilestoneLabel = select('.story-milestone-label');
const storyPosition = select('.story-position');

const storyPhotoLayers = [];
const storyDotButtons = [];

const rows = timeline.map((entry, idx) => {
  const row = element('li', 'timeline-item');
  row.setAttribute('data-reveal', '');
  row.append(
    element('span', 'timeline-date eyebrow', entry.date),
    element('h3', '', entry.title),
    element('p', 'timeline-org', entry.organization),
    element('p', 'timeline-desc', entry.description)
  );
  timelineList.append(row);

  const photoData = entry.photo || profile.photos?.about;
  const img = photoElement(photoData, 'story-photo-layer');
  if (idx === 0) img.classList.add('is-active');
  img.loading = idx === 0 ? 'eager' : 'lazy';
  storyPhotoStack.append(img);
  storyPhotoLayers.push(img);

  const dot = element('button', 'story-dot');
  dot.type = 'button';
  dot.setAttribute('aria-label', `Story milestone ${idx + 1}: ${entry.title}`);
  if (idx === 0) dot.classList.add('is-active');
  dot.addEventListener('click', () => {
    setStoryActive(idx);
    row.scrollIntoView({ behavior: reduceMotion.matches ? 'auto' : 'smooth', block: 'center' });
  });
  storyDotsContainer.append(dot);
  storyDotButtons.push(dot);

  row.addEventListener('click', () => setStoryActive(idx));
  return row;
});

let storyIndex = -1;
function setStoryActive(index) {
  if (!rows.length || index === storyIndex) return;
  rows[storyIndex]?.classList.remove('is-active');
  storyPhotoLayers[storyIndex]?.classList.remove('is-active');
  storyDotButtons[storyIndex]?.classList.remove('is-active');

  rows[index].classList.add('is-active');
  storyPhotoLayers[index]?.classList.add('is-active');
  storyDotButtons[index]?.classList.add('is-active');

  if (storyYear.textContent !== timeline[index].year) {
    storyYear.classList.remove('is-changing');
    storyYear.textContent = timeline[index].year;
    if (!reduceMotion.matches) {
      storyYear.getBoundingClientRect();
      storyYear.classList.add('is-changing');
    }
  }
  if (storyMilestoneLabel) storyMilestoneLabel.textContent = timeline[index].title;
  storyPosition.textContent = `${number(index + 1)} / ${number(rows.length)}`;
  storyIndex = index;
}
setStoryActive(0);

/* Scroll & Gallery Navigation */
const contact = select('.contact');
const header = select('.site-header');

const scrollRatio = 1.15;
let travel = 0;
let pinned = false;
let frame = 0;
let drag;
let suppressDoorClick = false;

function measureGallery() {
  travel = Math.max(0, gallery.scrollWidth - gallery.clientWidth);
  pinned = desktopGallery.matches && travel > 0;
  work.classList.toggle('is-pinned', pinned);
  work.style.setProperty('--work-pane', `${innerHeight - header.offsetHeight}px`);
  work.style.setProperty('--work-travel', `${travel * scrollRatio}px`);
  galleryFooter.hidden = travel === 0;
  galleryTip.textContent = pinned ? 'Scroll to slide the doors · Open any door to step inside' : 'Swipe or drag to browse · Open any door';
  scheduleUpdate();
  window.ScrollTrigger?.refresh();
}

function updateScroll() {
  frame = 0;
  const workTop = work.getBoundingClientRect().top;
  const storyTop = story.getBoundingClientRect().top;
  const contactTop = contact.getBoundingClientRect().top;
  const pageTravel = Math.max(root.scrollHeight - innerHeight, 1);
  root.style.setProperty('--reading-progress', String(clamp(scrollY / pageTravel, 0, 1)));
  if (!reduceMotion.matches && scrollY <= hero.offsetHeight + header.offsetHeight) {
    heroVisual.style.setProperty('--photo-scroll', `${clamp(scrollY * .13, 0, 130)}px`);
  }
  if (pinned && !drag?.active) gallery.scrollLeft = clamp((header.offsetHeight - workTop) / scrollRatio, 0, travel);
  previous.disabled = gallery.scrollLeft < 2;
  next.disabled = gallery.scrollLeft >= travel - 2;
  galleryFooter.style.setProperty('--gallery-progress', String(travel ? .14 + .86 * (gallery.scrollLeft / travel) : 1));

  let index = 0;
  rows.forEach((row, rowIndex) => { if (row.getBoundingClientRect().top <= innerHeight * .56) index = rowIndex; });
  if (rows.length && index !== storyIndex) setStoryActive(index);

  const boundary = header.offsetHeight + innerHeight * .25;
  const atBottom = scrollY > 0 && pageTravel - scrollY < 3;
  const activeSection = contactTop < boundary || atBottom ? '#contact' : storyTop < boundary ? '#story' : workTop < boundary ? '#work' : '';
  const section = activeSection ? activeSection.slice(1) : 'home';
  if (root.dataset.section !== section) root.dataset.section = section;
  navLinks.forEach((link) => {
    if (link.hash === activeSection) link.setAttribute('aria-current', 'location');
    else link.removeAttribute('aria-current');
  });
}

function scheduleUpdate() {
  if (!frame) frame = requestAnimationFrame(updateScroll);
}

function scrollGallery(offset, smooth = !reduceMotion.matches) {
  const left = clamp(offset, 0, travel);
  const behavior = smooth ? 'smooth' : 'instant';
  if (pinned) {
    if (!smooth) gallery.scrollLeft = left;
    const start = work.getBoundingClientRect().top + scrollY - header.offsetHeight;
    window.scrollTo({ top: start + left * scrollRatio, behavior });
  } else {
    gallery.scrollTo({ left, behavior });
  }
}

function navigateGallery(direction) {
  if (!travel) return;
  const stops = doors.map((door) => clamp(door.offsetLeft - doors[0].offsetLeft, 0, travel));
  const left = gallery.scrollLeft;
  const closest = direction > 0 ? stops.find((stop) => stop > left + 2) : stops.findLast((stop) => stop < left - 2);
  scrollGallery(closest ?? (direction > 0 ? travel : 0));
}

previous.addEventListener('click', () => navigateGallery(-1));
next.addEventListener('click', () => navigateGallery(1));
gallery.addEventListener('keydown', (event) => {
  if (!['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(event.key) || event.altKey || event.ctrlKey || event.metaKey) return;
  event.preventDefault();
  if (event.key === 'Home' || event.key === 'End') scrollGallery(event.key === 'End' ? travel : 0);
  else navigateGallery(event.key === 'ArrowLeft' ? -1 : 1);
});
gallery.addEventListener('focusin', (event) => {
  if (!pinned) return;
  const door = event.target.closest('.door');
  if (!door) return;
  const visible = gallery.getBoundingClientRect();
  const bounds = door.getBoundingClientRect();
  if (bounds.left < visible.left || bounds.right > visible.right) {
    scrollGallery(door.offsetLeft - doors[0].offsetLeft, false);
  }
});
gallery.addEventListener('wheel', (event) => {
  if (!pinned || (!event.shiftKey && Math.abs(event.deltaX) <= Math.abs(event.deltaY))) return;
  event.preventDefault();
  const unit = event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? gallery.clientWidth : 1;
  scrollGallery(gallery.scrollLeft + (event.deltaX || event.deltaY) * unit, false);
}, { passive: false });

gallery.addEventListener('pointerdown', (event) => {
  if (event.pointerType !== 'mouse' || event.button !== 0 || !travel) return;
  drag = { id: event.pointerId, x: event.clientX, start: gallery.scrollLeft, active: false };
});
window.addEventListener('pointermove', (event) => {
  if (!drag || drag.id !== event.pointerId) return;
  const delta = event.clientX - drag.x;
  if (!drag.active && Math.abs(delta) < 6) return;
  if (!drag.active) {
    drag.active = true;
    gallery.classList.add('is-dragging');
    gallery.setPointerCapture(event.pointerId);
  }
  scrollGallery(drag.start - delta, false);
});
function finishDrag(event) {
  if (!drag || drag.id !== event.pointerId) return;
  if (drag.active) {
    gallery.classList.remove('is-dragging');
    suppressDoorClick = true;
    setTimeout(() => { suppressDoorClick = false; }, 0);
  }
  drag = null;
  scheduleUpdate();
}
window.addEventListener('pointerup', finishDrag);
window.addEventListener('pointercancel', finishDrag);
gallery.addEventListener('lostpointercapture', finishDrag);
gallery.addEventListener('click', (event) => {
  if (!suppressDoorClick) return;
  event.preventDefault();
  event.stopPropagation();
}, true);

gallery.addEventListener('scroll', scheduleUpdate, { passive: true });
window.addEventListener('scroll', scheduleUpdate, { passive: true });
window.addEventListener('resize', measureGallery);
desktopGallery.addEventListener('change', measureGallery);
measureGallery();

/* GSAP + ScrollTrigger Motion Layer (with native fallback) */
function initAnimations() {
  if (reduceMotion.matches) return;

  if (window.gsap) {
    const { gsap } = window;
    if (window.ScrollTrigger) gsap.registerPlugin(ScrollTrigger);

    if (finePointer.matches) {
      document.querySelectorAll('.button-primary, .contact-action').forEach((btn) => {
        btn.addEventListener('pointermove', (event) => {
          const rect = btn.getBoundingClientRect();
          const dx = (event.clientX - rect.left - rect.width / 2) * 0.16;
          const dy = (event.clientY - rect.top - rect.height / 2) * 0.22;
          gsap.to(btn, { x: dx, y: dy, duration: 0.3, ease: 'power2.out' });
        });
        btn.addEventListener('pointerleave', () => {
          gsap.to(btn, { x: 0, y: 0, duration: 0.45, ease: 'elastic.out(1, 0.5)' });
        });
      });
    }

    const impactCard = select('.hero-impact-card');
    if (impactCard) {
      gsap.to(impactCard, { y: -8, duration: 3, repeat: -1, yoyo: true, ease: 'sine.inOut' });
    }

    if (window.ScrollTrigger) {
      gsap.from('.door', {
        y: 36,
        rotateX: -10,
        opacity: 0,
        duration: 0.78,
        stagger: 0.08,
        ease: 'power3.out',
        clearProps: 'transform,opacity',
        scrollTrigger: { trigger: '.gallery-hall', start: 'top 84%', once: true },
      });

      document.querySelectorAll('[data-reveal]').forEach((item) => {
        gsap.from(item, {
          y: 24,
          opacity: 0,
          duration: 0.68,
          ease: 'power3.out',
          clearProps: 'transform,opacity',
          scrollTrigger: { trigger: item, start: 'top 86%', once: true },
        });
      });
      return;
    }
  }

  if ('IntersectionObserver' in window) {
    const entrances = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        entrances.unobserve(entry.target);
        entry.target.animate([
          { opacity: 0, transform: 'translateY(17px)' },
          { opacity: 1, transform: 'translateY(0)' },
        ], { duration: 600, easing: 'cubic-bezier(.22, 1, .36, 1)' });
      });
    }, { threshold: .16 });
    document.querySelectorAll('[data-reveal]').forEach((item) => entrances.observe(item));
  }
}

initAnimations();
