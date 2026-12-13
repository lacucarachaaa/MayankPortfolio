'use strict';

const { profile, abilities, projects, timeline } = window.portfolio;
const root = document.documentElement;
const select = (selector) => document.querySelector(selector);
const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)');
const desktopGallery = matchMedia('(min-width: 981px) and (min-height: 660px) and (pointer: fine) and (prefers-reduced-motion: no-preference)');
const finePointer = matchMedia('(hover: hover) and (pointer: fine)');
const isLowPower = Boolean(navigator.hardwareConcurrency && navigator.hardwareConcurrency <= 4);
const number = (value) => String(value).padStart(2, '0');
const clamp = (value, min, max) => Math.max(min, Math.min(value, max));

const MOTION = {
  micro: 0.28,
  component: 0.5,
  entrance: 0.82,
  cinematic: 1.15,
  stagger: 0.08,
  easeIn: 'power3.out',
  easeOut: 'power2.inOut',
};

function animateCountUp(node, finalText, durationSec = 1.1, delaySec = 0) {
  if (!node || !finalText || reduceMotion.matches) {
    if (node && finalText !== undefined) node.textContent = finalText;
    return;
  }
  const clean = String(finalText).trim();
  /* Skip ranges like 30-40, 14-16, ordinals like 1st, or non-numeric labels */
  if (/[–-]/.test(clean) || /^\d+(st|nd|rd|th)$/i.test(clean)) {
    if (window.gsap) {
      window.gsap.fromTo(node, { opacity: 0, y: 10 }, { opacity: 1, y: 0, duration: MOTION.component, delay: delaySec, ease: MOTION.easeIn });
    }
    return;
  }
  const match = clean.match(/^([^\d]*)([\d,]+)(.*)$/);
  if (!match) return;
  const [, prefix, numStr, suffix] = match;
  const target = parseInt(numStr.replace(/,/g, ''), 10);
  if (!Number.isFinite(target) || target <= 0) return;

  const hasComma = numStr.includes(',');
  const formatter = hasComma ? new Intl.NumberFormat('en-IN') : null;
  const state = { value: 0 };
  node.textContent = `${prefix}0${suffix}`;

  if (window.gsap) {
    window.gsap.to(state, {
      value: target,
      duration: durationSec,
      delay: delaySec,
      ease: MOTION.easeIn,
      onUpdate: () => {
        const rounded = Math.round(state.value);
        node.textContent = `${prefix}${formatter ? formatter.format(rounded) : rounded}${suffix}`;
      },
      onComplete: () => {
        node.textContent = clean;
      },
    });
  } else {
    const startTime = performance.now() + delaySec * 1000;
    const ms = durationSec * 1000;
    const step = (now) => {
      if (now < startTime) { requestAnimationFrame(step); return; }
      const p = clamp((now - startTime) / ms, 0, 1);
      const eased = 1 - Math.pow(1 - p, 3);
      const rounded = Math.round(target * eased);
      node.textContent = `${prefix}${formatter ? formatter.format(rounded) : rounded}${suffix}`;
      if (p < 1) requestAnimationFrame(step);
      else node.textContent = clean;
    };
    requestAnimationFrame(step);
  }
}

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
  if (className === 'case-image') {
    const syncOrientation = () => {
      if (!image.naturalWidth || !image.naturalHeight) return;
      image.classList.toggle('is-landscape', image.naturalWidth > image.naturalHeight * 1.08);
    };
    if (image.complete) syncOrientation();
    else image.addEventListener('load', syncOrientation, { once: true });
  }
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
  if (reduceMotion.matches || !finePointer.matches || isLowPower || event.pointerType !== 'mouse') return;
  const bounds = hero.getBoundingClientRect();
  const x = (event.clientX - bounds.left) / bounds.width - .5;
  const y = (event.clientY - bounds.top) / bounds.height - .5;
  /* Independent subtle parallax separation: moon halo (+/-12px) vs portrait (+/-9px opposing) */
  heroVisual.style.setProperty('--moon-x', `${clamp(x * 24, -12, 12).toFixed(1)}px`);
  heroVisual.style.setProperty('--moon-y', `${clamp(y * 18, -12, 12).toFixed(1)}px`);
  heroVisual.style.setProperty('--photo-x', `${clamp(-x * 18, -10, 10).toFixed(1)}px`);
  heroVisual.style.setProperty('--photo-y', `${clamp(-y * 14, -8, 8).toFixed(1)}px`);
});
hero.addEventListener('pointerleave', () => {
  heroVisual.style.removeProperty('--moon-x');
  heroVisual.style.removeProperty('--moon-y');
  heroVisual.style.removeProperty('--photo-x');
  heroVisual.style.removeProperty('--photo-y');
});

/* 3D WebGL Backdrop (Three.js) with 2D Canvas Particle Fallback + Offscreen Pause */
const ambientCanvas = select('.ambient-canvas');
let isHeroOnScreen = true;
if (ambientCanvas) {
  let syncAmbient = () => {};

  function initThreeBackdrop() {
    if (!window.THREE || isLowPower) return false;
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
        if (reduceMotion.matches || root.dataset.theme === 'day' || document.hidden || !isHeroOnScreen) {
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
        if (!reduceMotion.matches && root.dataset.theme === 'night' && !document.hidden && isHeroOnScreen) {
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
      if (reduceMotion.matches || root.dataset.theme === 'day' || document.hidden || !isHeroOnScreen) {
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
      if (!reduceMotion.matches && root.dataset.theme === 'night' && !document.hidden && isHeroOnScreen) {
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
  if ('IntersectionObserver' in window) {
    new IntersectionObserver(([entry]) => {
      isHeroOnScreen = Boolean(entry?.isIntersecting);
      syncAmbient();
    }, { threshold: 0.02 }).observe(hero);
  }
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

/* Pull-cord theme switch with spring pendulum & circular origin reveal */
const cord = select('.theme-cord');
const cordHandle = select('.cord-handle');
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

function swayCord(intensity = 1) {
  if (reduceMotion.matches || !window.gsap) return;
  window.gsap.killTweensOf(cord);
  window.gsap.fromTo(
    cord,
    { rotation: 4.2 * intensity, y: 6 * intensity },
    { rotation: 0, y: 0, duration: 1.15, ease: 'elastic.out(1, 0.34)' }
  );
}

function toggleTheme() {
  const nextTheme = root.dataset.theme === 'day' ? 'night' : 'day';
  const apply = () => {
    setTheme(nextTheme);
    try { localStorage.setItem('portfolio-theme', root.dataset.theme); } catch { /* Theme still works. */ }
  };

  if (!reduceMotion.matches && typeof document.startViewTransition === 'function' && cordHandle) {
    const rect = cordHandle.getBoundingClientRect();
    const ox = rect.left + rect.width * 0.5;
    const oy = rect.top + rect.height * 0.5;
    const radius = Math.hypot(Math.max(ox, innerWidth - ox), Math.max(oy, innerHeight - oy));
    root.style.setProperty('--theme-origin-x', `${ox.toFixed(1)}px`);
    root.style.setProperty('--theme-origin-y', `${oy.toFixed(1)}px`);
    root.style.setProperty('--theme-radius', `${radius.toFixed(1)}px`);
    document.startViewTransition(apply);
  } else {
    apply();
  }
}

let pull;
let suppressCordClickUntil = 0;
cord.addEventListener('pointerdown', (event) => {
  if (!event.isPrimary || event.button !== 0) return;
  pull = { id: event.pointerId, start: event.clientY, startX: event.clientX, distance: 0 };
  cord.classList.add('is-pulling');
  cord.setPointerCapture(event.pointerId);
});
cord.addEventListener('pointermove', (event) => {
  if (pull?.id !== event.pointerId) return;
  pull.distance = clamp(event.clientY - pull.start, 0, 58);
  const dx = clamp((event.clientX - pull.startX) * -0.12, -5, 5);
  cord.style.setProperty('--pull', `${pull.distance}px`);
  if (!reduceMotion.matches) cord.style.transform = `rotate(${dx.toFixed(2)}deg)`;
});
function endPull(event) {
  if (pull?.id !== event.pointerId) return;
  const distance = pull.distance;
  pull = null;
  cord.classList.remove('is-pulling');
  cord.style.removeProperty('--pull');
  cord.style.removeProperty('transform');
  if (event.type !== 'pointerup' || distance < 18) {
    swayCord(0.45);
    return;
  }
  suppressCordClickUntil = performance.now() + 350;
  toggleTheme();
  swayCord(1);
}
cord.addEventListener('pointerup', endPull);
cord.addEventListener('pointercancel', endPull);
cord.addEventListener('lostpointercapture', endPull);
cord.addEventListener('click', (event) => {
  if (event.detail && performance.now() < suppressCordClickUntil) return;
  toggleTheme();
  swayCord(0.8);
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
const doorBackBtn = select('.door-back-btn');
const dialogSubtitle = select('.dialog-subtitle');

doorBackBtn.addEventListener('click', () => dialog.close());

function showDialog(title, kicker, trigger, mode = '', subtitle = '') {
  dialogTrigger = trigger;
  const titleNode = select('#dialog-title');
  titleNode.textContent = title;
  select('.dialog-kicker').textContent = kicker;
  if (mode === 'project') {
    const dot = element('span', 'heading-dot', '.');
    titleNode.append(dot);
    dialog.dataset.mode = 'project';
    doorNavControls.hidden = false;
    doorBackBtn.hidden = false;
    dialogSubtitle.textContent = subtitle;
    dialogSubtitle.hidden = !subtitle;
    dialogCloseBtn.textContent = '×';
  } else if (mode === 'ability' || mode === 'about') {
    dialog.dataset.mode = mode;
    delete dialog.dataset.tone;
    doorNavControls.hidden = true;
    doorBackBtn.hidden = true;
    dialogSubtitle.hidden = true;
    activeModalProjectIndex = -1;
    stopModalFlow();
    dialogCloseBtn.textContent = '× Close';
  } else {
    delete dialog.dataset.mode;
    delete dialog.dataset.tone;
    doorNavControls.hidden = true;
    doorBackBtn.hidden = true;
    dialogSubtitle.hidden = true;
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

const galleryHall = select('.gallery-hall');
let doorOpenTl = null;
let projectOpenTl = null;

function resetDoorVisuals(doorBtn) {
  if (!doorBtn) return;
  doorBtn.classList.remove('is-open', 'is-opening');
  doorBtn.style.removeProperty('--door-swing');
  doorBtn.style.removeProperty('--handle-rot');
  doorBtn.style.removeProperty('--light-spill');
  const leaf = doorBtn.querySelector('.door-leaf');
  if (leaf) leaf.style.removeProperty('transform');
}

dialogCloseBtn.addEventListener('click', () => dialog.close());
dialog.addEventListener('click', (event) => { if (event.target === dialog) dialog.close(); });
dialog.addEventListener('close', () => {
  stopModalFlow();
  projectOpenTl?.kill();
  projectOpenTl = null;
  doorOpenTl?.kill();
  doorOpenTl = null;

  delete dialog.dataset.mode;
  delete dialog.dataset.tone;
  doorNavControls.hidden = true;
  doorBackBtn.hidden = true;
  dialogSubtitle.hidden = true;
  dialogCloseBtn.textContent = '×';

  const closingDoor = openingDoor;
  openingDoor = null;

  if (closingDoor && window.gsap && !reduceMotion.matches) {
    const leaf = closingDoor.querySelector('.door-leaf');
    window.gsap.to(galleryHall, { scale: 1, duration: 0.42, ease: MOTION.easeOut, clearProps: 'transform,transformOrigin' });
    if (leaf) {
      window.gsap.to(leaf, {
        rotateY: 0,
        duration: 0.44,
        ease: MOTION.easeOut,
        clearProps: 'transform',
        onComplete: () => resetDoorVisuals(closingDoor),
      });
    } else {
      resetDoorVisuals(closingDoor);
    }
  } else {
    galleryHall?.style.removeProperty('transform');
    galleryHall?.style.removeProperty('transform-origin');
    resetDoorVisuals(closingDoor);
  }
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
  if (profile.resume?.src) {
    const cv = element('a', 'contact-chip', '⬇ Resume (PDF)');
    cv.href = profile.resume.src;
    cv.download = profile.resume.filename || 'Mayank_Shrivastava_Resume.pdf';
    row.append(cv);
  }
  return row;
}

function makeAboutDoodleSvg(kind) {
  const ns = 'http://www.w3.org/2000/svg';
  const svg = document.createElementNS(ns, 'svg');
  svg.setAttribute('viewBox', '0 0 28 28');
  svg.setAttribute('fill', 'none');
  svg.setAttribute('class', 'about-doodle');
  svg.setAttribute('aria-hidden', 'true');
  const map = {
    star: '<path d="M14 3v22M4.5 8.5l19 11M23.5 8.5l-19 11" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>',
    bulb: '<path d="M10 20h8M11 23h6M14 5a6 6 0 0 0-4 10.5c.8.8 1.2 1.7 1.3 2.5h5.4c.1-.8.5-1.7 1.3-2.5A6 6 0 0 0 14 5Z" fill="#fde047" stroke="#181622" stroke-width="1.6" stroke-linejoin="round"/>',
    medal: '<circle cx="14" cy="11" r="6" fill="#fda4af" stroke="#181622" stroke-width="1.6"/><path d="M11 16l-2 8 5-3 5 3-2-8" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"/>',
    camera: '<rect x="4" y="8" width="20" height="14" rx="3" fill="#fbcfe8" stroke="#181622" stroke-width="1.6"/><path d="M10 8l1.6-3h4.8L18 8" stroke="#181622" stroke-width="1.6"/><circle cx="14" cy="15" r="3.5" fill="#fff" stroke="#181622" stroke-width="1.5"/>',
    plane: '<path d="M24 5L4 13l7 3 3 7 10-18Z" fill="#fbcfe8" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"/><path d="M11 16l13-11" stroke="currentColor" stroke-width="1.4"/>',
    sparkles: '<path d="M10 5l1.4 3.6L15 10l-3.6 1.4L10 15l-1.4-3.6L5 10l3.6-1.4L10 5ZM20 15l1 2.5 2.5 1-2.5 1-1 2.5-1-2.5-2.5-1 2.5-1 1-2.5Z" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round"/>',
    stage: '<path d="M14 4l1.8 5.2H21l-4.2 3 1.6 5.2-4.4-3.2-4.4 3.2 1.6-5.2-4.2-3h5.2L14 4Z" fill="#fde047" stroke="#181622" stroke-width="1.5" stroke-linejoin="round"/>',
    pin: '<path d="M18 5l5 5-4 3v5l-3-3-6 6-1-1 6-6-3-3h5l1-6Z" fill="#c4b5fd" stroke="#181622" stroke-width="1.5" stroke-linejoin="round"/>',
  };
  svg.innerHTML = map[kind] || map.star;
  return svg;
}

function buildAboutScrapbookCard() {
  const sheet = element('div', 'about-scrapbook');
  sheet.append(element('span', 'about-signoff', `made with craft, ${profile.firstName || 'Mayank'}`));

  /* Top Ransom-Cutout Title */
  const header = element('div', 'about-scrapbook-header');
  header.append(element('span', 'about-top-word', 'about'));

  const titleRow = element('div', 'about-title-row');
  const makeBurst = (flip = false) => {
    const ns = 'http://www.w3.org/2000/svg';
    const b = document.createElementNS(ns, 'svg');
    b.setAttribute('viewBox', '0 0 32 32');
    b.setAttribute('fill', 'none');
    b.setAttribute('class', 'about-burst');
    b.setAttribute('aria-hidden', 'true');
    if (flip) b.style.transform = 'scaleX(-1)';
    b.innerHTML = '<path d="M24 8l-10 4M26 16H12M24 24l-10-4" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/>';
    return b;
  };

  const cutouts = element('div', 'about-cutouts');
  (profile.firstName || 'Mayank').toUpperCase().split('').forEach((ch) => {
    cutouts.append(element('span', 'about-cutout-letter', ch));
  });
  titleRow.append(makeBurst(false), cutouts, makeBurst(true));
  header.append(titleRow);
  sheet.append(header);

  /* 3-Column Scrapbook Stage */
  const stage = element('div', 'about-collage-stage');

  const mkNote = (icon, text, { looped = false, iconRight = false } = {}) => {
    const note = element('div', `about-note${looped ? ' is-looped' : ''}`);
    const span = element('span', 'about-note-text', text);
    if (icon) {
      const doodle = makeAboutDoodleSvg(icon);
      if (iconRight) note.append(span, doodle);
      else note.append(doodle, span);
    } else {
      note.append(span);
    }
    return note;
  };

  const leftCol = element('div', 'about-notes-col about-notes-left');
  leftCol.append(
    mkNote('star', 'Influencer marketing & creator strategy'),
    mkNote('bulb', 'MBA+PGPCE student at NBS · GTU'),
    mkNote('medal', '500+ creators scouted · 8+ campaigns'),
    mkNote('camera', 'Photography, Content Creation & Music'),
    mkNote('plane', 'Shivpuri, MP → Ahmedabad, India')
  );

  const centerWrap = element('div', 'about-center-wrap');
  const cutoutFrame = element('div', 'about-portrait-cutout');
  const portraitData = profile.photos?.profile || profile.photos?.about;
  if (portraitData) {
    cutoutFrame.append(photoElement({ ...portraitData, position: '50% 60%' }, ''));
  }
  centerWrap.append(cutoutFrame);

  const sticky = element('div', 'about-sticky-note');
  const arrowNs = 'http://www.w3.org/2000/svg';
  const stickyArrow = document.createElementNS(arrowNs, 'svg');
  stickyArrow.setAttribute('viewBox', '0 0 28 28');
  stickyArrow.setAttribute('fill', 'none');
  stickyArrow.setAttribute('class', 'about-sticky-arrow');
  stickyArrow.setAttribute('aria-hidden', 'true');
  stickyArrow.innerHTML = '<path d="M12 24C21 20 23 11 19 5M19 5l-4 3m4-3l3 4" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/>';
  sticky.append(stickyArrow, document.createTextNode('Backed by real market data & Generative AI tools'));
  centerWrap.append(sticky);

  const rightCol = element('div', 'about-notes-col about-notes-right');
  rightCol.append(
    mkNote(null, 'Business Baazigar Winner (₹41K / 15d)', { looped: true }),
    mkNote('sparkles', '8+ exclusive creator signings', { iconRight: true }),
    mkNote('stage', 'Cultural Committee & TEDxNBS Ops', { iconRight: true }),
    mkNote(null, 'Qoruz, HashFame, Canva & Excel'),
    mkNote('pin', 'Speaks English & Hindi fluently', { iconRight: true })
  );

  stage.append(leftCol, centerWrap, rightCol);
  sheet.append(stage);

  /* Contact & Certifications Footer inside Scrapbook */
  const footer = element('div', 'about-scrapbook-footer');
  footer.append(buildContactLinksRow());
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
    footer.append(certGrid);
  }
  sheet.append(footer);
  return sheet;
}

select('[data-profile-open]').addEventListener('click', (event) => {
  const sheet = buildAboutScrapbookCard();
  dialogBody.replaceChildren(sheet);
  showDialog(profile.name, `About me · ${profile.course || 'MBA Marketing'}`, event.currentTarget, 'about');

  if (!reduceMotion.matches && window.gsap) {
    const { gsap } = window;
    gsap.from(sheet, { scale: 0.94, opacity: 0, duration: 0.42, ease: MOTION.easeIn });
    gsap.from(sheet.querySelectorAll('.about-cutout-letter'), { y: -14, scale: 0.7, opacity: 0, duration: 0.45, stagger: 0.045, delay: 0.1, ease: 'back.out(1.7)' });
    gsap.from(sheet.querySelector('.about-portrait-cutout'), { scale: 0.9, opacity: 0, duration: 0.5, delay: 0.14, ease: MOTION.easeIn });
    gsap.from(sheet.querySelector('.about-sticky-note'), { y: 16, opacity: 0, duration: 0.45, delay: 0.24, ease: MOTION.easeIn });
    gsap.from(sheet.querySelectorAll('.about-note'), { y: 10, opacity: 0, duration: 0.38, stagger: 0.04, delay: 0.18, ease: MOTION.easeIn });
  }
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
  page.classList.remove('page-flip-reverse');
  if (!reduceMotion.matches) {
    const outgoing = page.cloneNode(true);
    outgoing.removeAttribute('id');
    outgoing.querySelectorAll('[id]').forEach((item) => item.removeAttribute('id'));
    outgoing.setAttribute('aria-hidden', 'true');
    if (direction >= 0) {
      outgoing.classList.add('page-flip');
      outgoing.addEventListener('animationend', () => outgoing.remove(), { once: true });
      stack.append(outgoing);
      turningPage = outgoing;
    } else {
      /* Reverse turn: previous top page rests underneath while incoming flips back down */
      outgoing.style.zIndex = '0';
      outgoing.style.pointerEvents = 'none';
      stack.append(outgoing);
      turningPage = outgoing;
      page.getBoundingClientRect();
      page.classList.add('page-flip-reverse');
      page.addEventListener('animationend', () => {
        page.classList.remove('page-flip-reverse');
        outgoing.remove();
      }, { once: true });
    }
    calendarCount.classList.remove('is-updating');
    calendarCount.getBoundingClientRect();
    calendarCount.classList.add('is-updating');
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
    const scores = ability.scores || [92, 90, 88, 86];
    (ability.skills || []).slice(0, 4).forEach((skill, idx) => {
      if (idx === 2) statsPanel.append(element('div', 'tcg-stat-divider'));
      const score = scores[idx] ?? 85;
      const filled = Math.floor(score / 10);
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
    footerBar.append(mkCol('based', city), mkCol('langs', 'EN · HI'), mkCol('certified', 'HubSpot ×2'));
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
function openContactDialog(trigger) {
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
  showDialog('Get in touch', 'Contact', trigger);
}

document.querySelectorAll('[data-contact-open]').forEach((trigger) => {
  trigger.addEventListener('click', (event) => openContactDialog(event.currentTarget));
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

function createFlowSvg(iconName) {
  const ns = 'http://www.w3.org/2000/svg';
  const svg = document.createElementNS(ns, 'svg');
  svg.setAttribute('viewBox', '0 0 40 40');
  svg.setAttribute('fill', 'none');
  svg.setAttribute('aria-hidden', 'true');
  const paths = {
    users: '<circle cx="15" cy="14" r="5" stroke="currentColor" stroke-width="2"/><path d="M6 31c0-5 4-8 9-8s9 3 9 8" stroke="currentColor" stroke-width="2" stroke-linecap="round"/><circle cx="27" cy="15" r="3.8" stroke="currentColor" stroke-width="1.8"/><path d="M26 23.5c3.8.5 6.8 3 6.8 7.5" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/>',
    chat: '<path d="M7 11a4 4 0 0 1 4-4h13a4 4 0 0 1 4 4v9a4 4 0 0 1-4 4H14l-5 4v-4H11a4 4 0 0 1-4-4v-9Z" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/><circle cx="14" cy="15.5" r="1.4" fill="currentColor"/><circle cx="19" cy="15.5" r="1.4" fill="currentColor"/><circle cx="24" cy="15.5" r="1.4" fill="currentColor"/>',
    chart: '<rect x="6" y="8" width="28" height="19" rx="2.5" stroke="currentColor" stroke-width="2"/><path d="M13 27l-3 6m17-6l3 6M20 27v4" stroke="currentColor" stroke-width="2" stroke-linecap="round"/><path d="M13 21v-4m6 4v-7m6 7v-9" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/>',
    search: '<circle cx="18" cy="18" r="9" stroke="currentColor" stroke-width="2"/><path d="M25 25l8 8" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/><circle cx="18" cy="18" r="3.5" stroke="currentColor" stroke-width="1.6"/>',
    mail: '<rect x="6" y="10" width="28" height="20" rx="3" stroke="currentColor" stroke-width="2"/><path d="M7 12l13 10 13-10" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/>',
    award: '<circle cx="20" cy="15" r="7.5" stroke="currentColor" stroke-width="2"/><path d="M15.5 21.5L13 33l7-4 7 4-2.5-11.5" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/><path d="M17 15l2 2 4-4" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>',
    phone: '<path d="M12 8h5l2 5-3 2c1.4 2.8 3.6 5 6.4 6.4l2-3 5 2v5a3 3 0 0 1-3 3C16 28.5 9.5 22 9 11a3 3 0 0 1 3-3Z" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/>',
    box: '<path d="M20 6l12 6.5v15L20 34 8 27.5v-15L20 6Z" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/><path d="M8 12.5L20 19l12-6.5M20 19v15" stroke="currentColor" stroke-width="2"/>',
    check: '<rect x="8" y="8" width="24" height="24" rx="5" stroke="currentColor" stroke-width="2"/><path d="M14 20l4 4 8-8" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/>',
    radar: '<circle cx="20" cy="20" r="12" stroke="currentColor" stroke-width="1.8"/><circle cx="20" cy="20" r="6.5" stroke="currentColor" stroke-width="1.8"/><circle cx="20" cy="20" r="2" fill="currentColor"/><path d="M20 20l8.5-8.5" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>',
    store: '<path d="M7 16l2.5-7h21L33 16" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/><path d="M9 16v15h22V16M16 31v-9h8v9" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/>',
    stage: '<path d="M10 10l10 18 10-18" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/><rect x="7" y="28" width="26" height="4" rx="2" stroke="currentColor" stroke-width="2"/>',
    reel: '<rect x="8" y="7" width="24" height="26" rx="4" stroke="currentColor" stroke-width="2"/><path d="M17 15.5l8 4.5-8 4.5v-9Z" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/>',
  };
  svg.innerHTML = paths[iconName] || paths.chart;
  return svg;
}

function buildBannerEmblemSvg(type) {
  const ns = 'http://www.w3.org/2000/svg';
  const svg = document.createElementNS(ns, 'svg');
  svg.setAttribute('class', `banner-emblem-svg is-${type}`);
  svg.setAttribute('viewBox', '0 0 64 64');
  svg.setAttribute('fill', 'none');
  svg.setAttribute('aria-hidden', 'true');
  if (type === 'trophy') {
    svg.innerHTML = `
      <defs>
        <linearGradient id="goldCup" x1="14" y1="8" x2="50" y2="54" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stop-color="#fff8d1"/><stop offset="35%" stop-color="#f8cb56"/><stop offset="72%" stop-color="#d89b24"/><stop offset="100%" stop-color="#8b5a08"/>
        </linearGradient>
        <linearGradient id="goldRim" x1="20" y1="10" x2="44" y2="26" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stop-color="#ffffff" stop-opacity=".85"/><stop offset="100%" stop-color="#f5c451" stop-opacity=".1"/>
        </linearGradient>
        <linearGradient id="trophyShine" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stop-color="#ffffff" stop-opacity="0"/>
          <stop offset="48%" stop-color="#ffffff" stop-opacity=".75"/>
          <stop offset="100%" stop-color="#ffffff" stop-opacity="0"/>
        </linearGradient>
        <clipPath id="cupClip">
          <path d="M20 12h24v14c0 8-5 14-12 14s-12-6-12-14V12Z"/>
        </clipPath>
      </defs>
      <path d="M20 15h-6c0 7 2 11 6 12M44 15h6c0 7-2 11-6 12" stroke="#f5c451" stroke-width="2.6" stroke-linecap="round"/>
      <path d="M20 12h24v14c0 8-5 14-12 14s-12-6-12-14V12Z" fill="url(#goldCup)" stroke="#ffe89c" stroke-width="1.5"/>
      <path d="M23 14c1.5 9 4 17 6 20" stroke="url(#goldRim)" stroke-width="2" stroke-linecap="round"/>
      <g clip-path="url(#cupClip)">
        <rect class="trophy-shine-rect" x="-26" y="8" width="18" height="36" transform="rotate(20 20 20)" fill="url(#trophyShine)"/>
      </g>
      <path d="M32 40v9M22 53h20l-3-4H25l-3 4Z" fill="url(#goldCup)" stroke="#ffe89c" stroke-width="1.4" stroke-linejoin="round"/>
      <circle cx="32" cy="24" r="4.5" stroke="#7a4f0a" stroke-width="1.5"/>
      <path class="trophy-sparkle" d="M12 10l1 2.8 2.8 1-2.8 1-1 2.8-1-2.8-2.8-1 2.8-1 1-2.8Z" fill="#fff3b8"/>
      <path class="trophy-sparkle" d="M52 14l.8 2.2 2.2.8-2.2.8-.8 2.2-.8-2.2-2.2-.8 2.2-.8.8-2.2Z" fill="#dcff98"/>
      <circle class="trophy-sparkle" cx="50" cy="40" r="1.6" fill="#ffe89c"/>
    `;
  } else if (type === 'medal') {
    svg.innerHTML = `
      <path d="M22 10l6 16h8l6-16" stroke="#ff94ca" stroke-width="2.5" stroke-linejoin="round"/>
      <circle cx="32" cy="38" r="14" fill="rgba(255,148,202,0.18)" stroke="#ffcaeb" stroke-width="2.4"/>
      <path d="M32 30l2.5 5 5.5.8-4 3.8 1 5.4-5-2.6-5 2.6 1-5.4-4-3.8 5.5-.8L32 30Z" fill="#ffe89c"/>
    `;
  } else {
    svg.innerHTML = `
      <circle cx="32" cy="32" r="22" stroke="var(--tone-color, #dcff98)" stroke-opacity="0.35" stroke-width="1.5" stroke-dasharray="4 4"/>
      <circle cx="32" cy="32" r="13" fill="color-mix(in srgb, var(--tone-color, #dcff98) 18%, transparent)" stroke="var(--tone-color, #dcff98)" stroke-width="2"/>
      <path d="M32 23l2.2 6.8h7.1l-5.7 4.2 2.2 6.8-5.8-4.2-5.8 4.2 2.2-6.8-5.7-4.2h7.1L32 23Z" fill="var(--tone-color, #dcff98)"/>
    `;
  }
  return svg;
}

function makeCheckSvg() {
  const ns = 'http://www.w3.org/2000/svg';
  const svg = document.createElementNS(ns, 'svg');
  svg.setAttribute('viewBox', '0 0 20 20');
  svg.setAttribute('fill', 'none');
  svg.setAttribute('class', 'cv-creator-check');
  svg.innerHTML = '<circle cx="10" cy="10" r="8" stroke="currentColor" stroke-width="1.6" stroke-opacity=".4"/><path class="svg-draw" d="M6.5 10.3l2.4 2.4 4.8-5.2" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>';
  return svg;
}

function buildCardVisual(kind) {
  const wrap = element('div', `card-visual card-visual-${kind}`);
  if (kind !== 'research') wrap.setAttribute('aria-hidden', 'true');

  if (kind === 'creators') {
    const stage = element('div', 'cv-creators-stage');
    const row = element('div', 'cv-scan-row');
    row.append(element('div', 'cv-scan-beam', ''));
    const creators = [
      { initials: 'C1', title: '500+ Evaluated', sub: 'Instagram · Qoruz', active: false },
      { initials: 'C2', title: '30 Outreach / Day', sub: 'Personalized Mail', active: true },
      { initials: 'C3', title: '8+ Exclusive', sub: 'Talent Managed', active: true },
    ];
    creators.forEach((c) => {
      const chip = element('div', `cv-creator-chip${c.active ? ' is-shortlisted' : ''}`);
      chip.append(element('span', 'cv-creator-avatar', c.initials));
      const meta = element('div', 'cv-creator-meta');
      meta.append(element('strong', '', c.title), element('span', '', c.sub));
      chip.append(meta, makeCheckSvg());
      row.append(chip);
    });
    stage.append(row);
    wrap.append(stage);
  }

  if (kind === 'campaigns') {
    const stage = element('div', 'cv-campaigns-stage');
    const bar = element('div', 'cv-lifecycle-bar');
    [
      ['search', 'Discovery'],
      ['phone', 'Outreach'],
      ['check', 'Approval'],
      ['reel', 'Publishing'],
      ['chart', 'Reporting'],
    ].forEach(([icon, label]) => {
      const pill = element('div', 'cv-stage-pill');
      pill.append(createFlowSvg(icon), element('span', '', label));
      bar.append(pill);
    });
    stage.append(bar);
    wrap.append(stage);
  }

  if (kind === 'research') {
    const stage = element('div', 'cv-research-stage');
    const grid = element('div', 'cv-research-grid');
    const ns = 'http://www.w3.org/2000/svg';
    const chartSvg = document.createElementNS(ns, 'svg');
    chartSvg.setAttribute('class', 'cv-research-svg');
    chartSvg.setAttribute('viewBox', '0 0 260 112');
    chartSvg.setAttribute('fill', 'none');
    chartSvg.setAttribute('aria-hidden', 'true');
    chartSvg.innerHTML = `
      <line x1="14" y1="92" x2="246" y2="92" stroke="currentColor" stroke-opacity=".22" stroke-width="1.5"/>
      <path class="svg-draw" d="M22 76 L74 58 L128 62 L182 34 L234 22" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/>
      <circle class="svg-node" cx="22" cy="76" r="4" fill="currentColor"/>
      <circle class="svg-node" cx="74" cy="58" r="4" fill="currentColor"/>
      <circle class="svg-node" cx="128" cy="62" r="4" fill="currentColor"/>
      <circle class="svg-node" cx="182" cy="34" r="4" fill="currentColor"/>
      <circle class="svg-node" cx="234" cy="22" r="4.5" fill="#dcff98"/>
      <g class="research-lens">
        <circle cx="182" cy="34" r="16" stroke="currentColor" stroke-width="2" fill="color-mix(in srgb, currentColor 10%, transparent)"/>
        <path d="M194 46l12 12" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"/>
      </g>
    `;
    const nodesCol = element('div', 'cv-research-nodes');
    const detailBar = element('p', 'timeline-desc', 'Hover or focus a study node to inspect actual scope.');
    detailBar.style.margin = '0';
    detailBar.style.fontSize = '.78rem';

    [
      { label: 'Gen C Media Survey', badge: '102 Respondents', detail: 'Likert-scale survey evaluating consumer trust & purchase intention.' },
      { label: 'Street Vendor Field Study', badge: 'Sep–Nov 2025', detail: 'On-ground interviews on pricing strategies & daily demand patterns.' },
      { label: 'Spreadsheet Synthesis', badge: 'Excel & Sheets', detail: 'Actionable purchasing insights informing IMC & GTM positioning.' },
    ].forEach((pt) => {
      const btn = element('button', 'cv-research-point');
      btn.type = 'button';
      btn.append(element('strong', '', pt.label), element('span', '', pt.badge));
      const showDetail = () => { detailBar.textContent = pt.detail; };
      btn.addEventListener('pointerenter', showDetail);
      btn.addEventListener('focus', showDetail);
      btn.addEventListener('click', showDetail);
      nodesCol.append(btn);
    });

    grid.append(chartSvg, nodesCol);
    stage.append(grid, detailBar);
    wrap.append(stage);
    return wrap;
  }

  if (kind === 'events') {
    const stage = element('div', 'cv-events-stage');
    const trackBox = element('div', 'cv-events-track');
    [
      ['Aug 2025', 'Cultural Committee · 14–16 Team'],
      ['Nov 2025', 'TEDxNBS · Stage & Aesthetics'],
      ['HubSpot', 'Content & Digital Certified'],
    ].forEach(([k, v]) => {
      const node = element('div', 'cv-event-node');
      node.append(element('b', '', k), element('strong', '', v));
      trackBox.append(node);
    });
    stage.append(trackBox);
    wrap.append(stage);
  }

  if (kind === 'social') {
    const stage = element('div', 'cv-social-stage');
    const trackBox = element('div', 'cv-events-track');
    [
      ['Collab', 'NBS × Menstrupedia'],
      ['Format', 'Social Awareness Reel'],
      ['Award', '1st Runner-Up'],
    ].forEach(([k, v]) => {
      const node = element('div', 'cv-event-node');
      node.append(element('b', '', k), element('strong', '', v));
      trackBox.append(node);
    });
    stage.append(trackBox);
    wrap.append(stage);
  }

  const flowMap = {
    creators: [
      ['search', '500+ Scouted'],
      ['mail', '30 Emails / Day'],
      ['award', '8+ Exclusive Signings'],
    ],
    campaigns: [
      ['phone', '30–40 Calls/Day'],
      ['box', 'Product Shipments'],
      ['check', 'QA & Approvals'],
      ['chart', '8+ Live Campaigns'],
    ],
    agency: [
      ['users', 'Personal Outreach'],
      ['chat', 'Needs Assessment'],
      ['chart', 'Tailored Pitch'],
    ],
    events: [
      ['users', '14–16 Team Ops'],
      ['stage', 'TEDxNBS Aesthetics'],
      ['award', 'HubSpot Certified'],
    ],
    social: [
      ['chat', 'Stigma Awareness'],
      ['reel', 'Social Reel Craft'],
      ['award', '1st Runner-Up'],
    ],
  };

  const steps = flowMap[kind];
  if (steps) {
    const flow = element('div', 'cv-icon-flow');
    steps.forEach(([icon, label], idx) => {
      if (idx > 0) flow.append(element('span', 'cv-flow-arrow', ''));
      const node = element('div', 'cv-flow-node');
      const iconBox = element('span', 'cv-flow-icon');
      const iconSvg = createFlowSvg(icon);
      iconSvg.querySelectorAll('path, rect, circle').forEach((s) => s.classList.add('svg-draw'));
      iconBox.append(iconSvg);
      node.append(iconBox, element('strong', '', label));
      flow.append(node);
    });
    wrap.append(flow);
  }
  return wrap;
}

function animateCardGraphics(scope) {
  if (reduceMotion.matches || !window.gsap || !scope) return;
  const { gsap } = window;
  scope.querySelectorAll('.svg-draw').forEach((el, idx) => {
    el.setAttribute('pathLength', '100');
    gsap.fromTo(
      el,
      { strokeDasharray: 100, strokeDashoffset: 100 },
      { strokeDashoffset: 0, duration: 0.65, delay: 0.16 + (idx % 6) * 0.06, ease: MOTION.easeIn }
    );
  });
  scope.querySelectorAll('.cv-flow-arrow').forEach((arr, idx) => {
    gsap.fromTo(arr, { scaleX: 0, opacity: 0 }, { scaleX: 1, opacity: 0.78, transformOrigin: 'left center', duration: 0.36, delay: 0.26 + idx * 0.12, ease: MOTION.easeIn });
  });
  const scanBeam = scope.querySelector('.cv-scan-beam');
  if (scanBeam) {
    gsap.fromTo(scanBeam, { xPercent: -100, opacity: 0 }, { xPercent: 480, opacity: 1, duration: 1.5, repeat: 2, repeatDelay: 1.4, ease: 'power2.inOut' });
  }
  const lens = scope.querySelector('.research-lens');
  if (lens) {
    gsap.fromTo(lens, { x: -45, y: 18, opacity: 0 }, { x: 0, y: 0, opacity: 1, duration: 0.8, delay: 0.24, ease: MOTION.easeIn });
  }
  scope.querySelectorAll('.svg-node').forEach((dot, idx) => {
    gsap.fromTo(dot, { scale: 0, opacity: 0, transformOrigin: 'center center' }, { scale: 1, opacity: 1, duration: 0.3, delay: 0.24 + idx * 0.08, ease: 'back.out(1.7)' });
  });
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

function buildProjectBanner(project) {
  const banner = element('div', 'project-impact-banner');
  const stats = project.banner?.stats || [{ value: project.metric, label: project.artLabel }];
  const statsWrap = element('div', 'banner-stats');
  stats.forEach((item, idx) => {
    if (idx > 0) statsWrap.append(element('span', 'banner-divider', ''));
    const stat = element('div', 'banner-stat');
    const valEl = element('strong', idx === 0 ? 'is-primary' : '', item.value);
    valEl.dataset.statValue = item.value;
    stat.append(valEl, element('span', '', item.label));
    statsWrap.append(stat);
  });

  const emblemData = project.banner?.emblem || { type: 'award', title: project.artLabel, subtitle: project.organization };
  const emblem = element('div', 'banner-emblem');
  const svgEl = buildBannerEmblemSvg(emblemData.type);
  if (emblemData.type === 'trophy') {
    const trophyWrap = element('div', 'banner-trophy-wrap');
    trophyWrap.append(svgEl, element('span', 'banner-trophy-shadow', ''));
    emblem.append(trophyWrap);
  } else {
    emblem.append(svgEl);
  }
  const emblemText = element('div', 'banner-emblem-text');
  emblemText.append(element('strong', '', emblemData.title), element('span', '', emblemData.subtitle));
  emblem.append(emblemText);

  banner.append(statsWrap, emblem);
  return banner;
}

function buildProjectBottomBar(project, projectIndex, viewport) {
  const bar = element('div', 'project-bottom-bar');
  const back = element('button', 'button button-outline door-ext-btn', '← Back to the doors');
  back.type = 'button';
  back.addEventListener('click', () => dialog.close());
  bar.append(back);

  const rightGroup = element('div', 'bottom-right-actions');
  if (project.companyLink?.url) {
    const ext = element('a', 'button button-outline door-ext-btn', `View ${project.companyLink.name} `);
    ext.append(element('span', 'arrow-glyph', '↗'));
    ext.href = project.companyLink.url;
    ext.target = '_blank';
    ext.rel = 'noopener noreferrer';
    rightGroup.append(ext);
  }
  const nextBtn = element('button', 'button door-next-cta', 'Next door ');
  nextBtn.type = 'button';
  nextBtn.append(element('span', 'arrow-glyph', '→'));
  nextBtn.addEventListener('click', () => buildProjectPortalScreen((projectIndex + 1) % projects.length));

  const topBtn = element('button', 'door-top-pill', '↑');
  topBtn.type = 'button';
  topBtn.setAttribute('aria-label', 'Scroll to top of project');
  topBtn.addEventListener('click', () => {
    viewport?.scrollTo({ top: 0, behavior: reduceMotion.matches ? 'auto' : 'smooth' });
  });

  rightGroup.append(nextBtn, topBtn);
  bar.append(rightGroup);
  return bar;
}

function getCardBadgeIcon(project, card) {
  if (card.visual) {
    if (card.visual === 'creators') return 'users';
    if (card.visual === 'campaigns') return 'reel';
    if (card.visual === 'agency') return 'award';
    if (card.visual === 'research') return 'search';
    if (card.visual === 'events') return 'stage';
    if (card.visual === 'social') return 'award';
  }
  if (card.links?.length) return 'radar';
  if (card.photos?.length) return 'reel';
  const cat = (project.category || '').toLowerCase();
  if (cat.includes('creator')) return 'users';
  if (cat.includes('campaign')) return 'check';
  if (cat.includes('client')) return 'chart';
  if (cat.includes('research')) return 'search';
  if (cat.includes('leadership')) return 'stage';
  return 'award';
}

function buildLuxuryMediaStage(photos) {
  const stage = element('div', 'luxury-media-stage');
  const frame = element('div', 'luxury-stage-frame');
  const mainImg = element('img', 'case-image');
  mainImg.decoding = 'async';

  const syncFrameRatio = () => {
    if (!mainImg.naturalWidth || !mainImg.naturalHeight) return;
    frame.classList.toggle('is-landscape', mainImg.naturalWidth > mainImg.naturalHeight * 1.08);
  };
  mainImg.addEventListener('load', syncFrameRatio);

  const showPhotoAt = (idx) => {
    const item = photos[idx];
    if (!item) return;
    setPhoto(mainImg, item);
    if (!item.position) mainImg.style.removeProperty('object-position');
    if (mainImg.complete) syncFrameRatio();
    thumbButtons.forEach((btn, i) => btn.classList.toggle('is-active', i === idx));
  };

  frame.append(mainImg);
  stage.append(frame);

  const thumbButtons = [];
  if (photos.length > 1) {
    const thumbs = element('div', 'luxury-thumbs');
    photos.forEach((p, idx) => {
      const btn = element('button', 'luxury-thumb-btn');
      btn.type = 'button';
      btn.setAttribute('aria-label', p.alt || `Preview image ${idx + 1}`);
      const thumbImg = photoElement(p, '');
      thumbImg.loading = 'lazy';
      btn.append(thumbImg);
      btn.addEventListener('click', () => showPhotoAt(idx));
      thumbs.append(btn);
      thumbButtons.push(btn);
    });
    stage.append(thumbs);
  }

  showPhotoAt(0);
  return stage;
}

function playProjectOpenSequence(project, editorialHead, impactBanner, flowTrack, bottomBar) {
  if (reduceMotion.matches || !window.gsap) return;
  const { gsap } = window;
  projectOpenTl?.kill();

  const headerTitle = editorialHead.querySelector('.project-editorial-title');
  const headerSub = editorialHead.querySelector('.project-editorial-sub');
  const kickerRow = select('.dialog-breadcrumb');
  const statValues = [...impactBanner.querySelectorAll('[data-stat-value]')];
  const emblemEl = impactBanner.querySelector('.banner-emblem');
  const trophySvg = impactBanner.querySelector('.banner-emblem-svg.is-trophy');

  projectOpenTl = gsap.timeline();
  projectOpenTl
    .fromTo(kickerRow, { opacity: 0, y: 8 }, { opacity: 1, y: 0, duration: MOTION.component * 0.7, ease: MOTION.easeIn }, 0.04)
    .fromTo(headerTitle, { clipPath: 'inset(0 0 100% 0)', y: 18 }, { clipPath: 'inset(0 0 0% 0)', y: 0, duration: 0.64, ease: MOTION.easeIn, clearProps: 'clipPath,transform' }, 0.08)
    .fromTo(headerSub, { opacity: 0, y: 12 }, { opacity: 1, y: 0, duration: MOTION.component * 0.8, ease: MOTION.easeIn }, 0.16)
    .fromTo(impactBanner, { opacity: 0, y: 18 }, { opacity: 1, y: 0, duration: 0.56, ease: MOTION.easeIn }, 0.2)
    .fromTo([doorNavControls, bottomBar], { opacity: 0, y: 10 }, { opacity: 1, y: 0, duration: 0.45, ease: MOTION.easeIn }, 0.34);

  statValues.forEach((node, idx) => {
    const val = node.dataset.statValue;
    const isCurrency = val.includes('41,000');
    animateCountUp(node, val, isCurrency ? 1.4 : 1.0, 0.24 + idx * 0.14);
  });

  if (trophySvg) {
    gsap.fromTo(
      trophySvg,
      { scale: 0.85, rotation: -12, opacity: 0, transformOrigin: '50% 60%' },
      { scale: 1, rotation: 0, opacity: 1, duration: 0.85, delay: 0.28, ease: MOTION.easeIn }
    );
    const shineRect = trophySvg.querySelector('.trophy-shine-rect');
    if (shineRect) {
      gsap.fromTo(shineRect, { x: -20 }, { x: 64, duration: 0.92, delay: 0.58, ease: 'power2.inOut' });
    }
    const sparkles = trophySvg.querySelectorAll('.trophy-sparkle');
    if (sparkles.length) {
      gsap.fromTo(
        sparkles,
        { scale: 0, opacity: 0, transformOrigin: 'center center' },
        { scale: 1.15, opacity: 0.95, duration: 0.42, stagger: 0.09, delay: 0.5, ease: 'back.out(2)', yoyo: true, repeat: 1 }
      );
    }
  } else if (emblemEl) {
    projectOpenTl.fromTo(emblemEl, { opacity: 0, x: 14 }, { opacity: 1, x: 0, duration: 0.55, ease: MOTION.easeIn }, 0.3);
  }

  animateCardGraphics(flowTrack);
}

function buildProjectPortalScreen(projectIndex) {
  stopModalFlow();
  activeModalProjectIndex = projectIndex;
  const project = projects[projectIndex];
  const triggerBtn = doorButtons[projectIndex];
  dialog.dataset.tone = project.tone;

  doorButtons.forEach((btn, idx) => {
    if (idx !== projectIndex) resetDoorVisuals(btn);
    else {
      btn.classList.remove('is-opening');
      btn.classList.add('is-open');
    }
  });
  openingDoor = triggerBtn;

  const editorialHead = element('header', 'project-editorial-head');
  const editorialTitle = element('h2', 'project-editorial-title', project.title);
  editorialTitle.append(element('span', 'heading-dot', '.'));
  const editorialMeta = element(
    'p',
    'project-editorial-meta',
    project.timeframe ? `${project.organization} · ${project.timeframe}` : project.organization
  );
  const editorialSub = element('p', 'project-editorial-sub', project.summary);
  editorialHead.append(editorialMeta, editorialTitle, editorialSub);

  const impactBanner = buildProjectBanner(project);
  const flowWrap = element('div', 'door-flow-wrap');
  const viewport = element('div', 'door-flow-viewport');
  viewport.tabIndex = 0;
  viewport.setAttribute('aria-label', `${project.title} project cards`);
  const bottomBar = buildProjectBottomBar(project, projectIndex, viewport);

  const tabsBar = element('nav', 'door-tabs-bar');
  tabsBar.setAttribute('aria-label', 'Project doors');
  projects.forEach((proj, tabIdx) => {
    const tab = element('button', `door-tab-btn${tabIdx === projectIndex ? ' is-active' : ''}`, proj.category);
    tab.type = 'button';
    if (tabIdx === projectIndex) tab.setAttribute('aria-current', 'page');
    tab.addEventListener('click', () => {
      if (tabIdx !== projectIndex) buildProjectPortalScreen(tabIdx);
    });
    tabsBar.append(tab);
  });

  const flowTrack = element('div', 'door-flow-track');
  flowTrack.append(editorialHead, impactBanner);

  const rail = element('div', 'flow-rail');
  rail.setAttribute('aria-label', 'Card navigation');

  const cardsData = getProjectCards(project);
  const cardNodes = [];
  const railDots = [];
  let photoSplitIndex = 0;

  cardsData.forEach((card, idx) => {
    const cardEl = element('article', 'flow-card is-entering');
    cardEl.style.setProperty('--card-index', String(idx));
    cardEl.style.setProperty('--card-tint', String((idx % 3) + 1));
    cardEl.addEventListener('animationend', () => cardEl.classList.remove('is-entering'), { once: true });

    const badgeRow = element('div', 'flow-card-badge-row');
    const badgeBox = element('span', 'flow-card-badge');
    badgeBox.setAttribute('aria-hidden', 'true');
    badgeBox.append(createFlowSvg(getCardBadgeIcon(project, card)));

    const topMeta = element('div', 'flow-card-top');
    topMeta.style.marginBottom = '0';
    topMeta.style.flex = '1';
    topMeta.append(element('span', 'flow-card-kicker', card.kicker || `${number(idx + 1)} · Detail`));
    if (card.highlight) topMeta.append(element('span', 'flow-card-highlight', card.highlight));
    badgeRow.append(badgeBox, topMeta);

    const copyCol = element('div', 'flow-card-copy');
    copyCol.append(badgeRow, element('h3', '', card.title));
    if (card.body) copyCol.append(element('p', '', card.body));

    if (card.tags?.length) {
      const tagsWrap = element('div', 'flow-card-tags');
      card.tags.forEach((tag) => tagsWrap.append(element('span', '', tag)));
      copyCol.append(tagsWrap);
    }

    if (card.photos?.length) {
      const split = element('div', `flow-card-split${photoSplitIndex % 2 === 1 ? ' is-reversed' : ''}`);
      photoSplitIndex += 1;
      split.append(copyCol, buildLuxuryMediaStage(card.photos));
      cardEl.append(split);
    } else {
      cardEl.append(copyCol);
    }

    if (card.visual) {
      cardEl.append(buildCardVisual(card.visual));
    }
    if (card.links?.length) {
      const linksGrid = element('div', 'link-preview-grid');
      card.links.forEach((link) => linksGrid.append(buildLinkPreviewCard(link)));
      cardEl.append(linksGrid);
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
  dialogBody.replaceChildren(tabsBar, flowWrap, bottomBar);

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
    cardNodes.forEach((cardEl, idx) => cardEl.classList.toggle('is-focused', idx === bestIdx));
    railDots.forEach((dot, idx) => dot.classList.toggle('is-active', idx === bestIdx));

    const maxScroll = Math.max(0, viewport.scrollHeight - viewport.clientHeight);
    const scrollFrac = maxScroll > 4 ? clamp(viewport.scrollTop / maxScroll, 0, 1) : 1;
    flowToggle.style.setProperty('--flow-progress', scrollFrac.toFixed(3));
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
  viewport.addEventListener('focusin', () => { modalFlowPaused = true; clearTimeout(modalFlowTimer); });
  viewport.addEventListener('focusout', () => pauseModalTemporarily(900));
  viewport.addEventListener('wheel', () => pauseModalTemporarily(2200), { passive: true });
  viewport.addEventListener('touchstart', () => pauseModalTemporarily(2400), { passive: true });

  flowToggle.setAttribute('aria-pressed', String(modalAutoFlowEnabled && !reduceMotion.matches));
  flowToggle.disabled = reduceMotion.matches;

  const kickerText = `Door ${number(projectIndex + 1)} / ${project.category}`;
  const subtitleText = project.timeframe
    ? `${project.organization} · ${project.timeframe}`
    : project.organization;
  showDialog(project.title, kickerText, triggerBtn, 'project', subtitleText);

  requestAnimationFrame(() => {
    const activeTab = tabsBar.querySelector('.is-active');
    activeTab?.scrollIntoView({ inline: 'center', block: 'nearest' });
    updateModalFocus();
    playProjectOpenSequence(project, editorialHead, impactBanner, flowTrack, bottomBar);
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
  doorOpenTl?.kill();
  if (openingDoor && openingDoor !== button) resetDoorVisuals(openingDoor);
  openingDoor = button;

  if (reduceMotion.matches || !window.gsap) {
    button.classList.add('is-open');
    if (reduceMotion.matches) buildProjectPortalScreen(projectIndex);
    else doorTimer = setTimeout(() => buildProjectPortalScreen(projectIndex), 280);
    return;
  }

  button.classList.add('is-opening');
  button.style.removeProperty('--door-rx');
  button.style.removeProperty('--door-ry');
  button.style.setProperty('--handle-rot', '12deg');
  button.style.setProperty('--light-spill', '1');

  const leaf = button.querySelector('.door-leaf');
  if (galleryHall) {
    const hallRect = galleryHall.getBoundingClientRect();
    const btnRect = button.getBoundingClientRect();
    const ox = clamp(((btnRect.left + btnRect.width * 0.5 - hallRect.left) / Math.max(hallRect.width, 1)) * 100, 10, 90);
    galleryHall.style.transformOrigin = `${ox.toFixed(1)}% 52%`;
  }

  doorOpenTl = window.gsap.timeline();
  if (leaf) {
    window.gsap.set(leaf, { transformPerspective: 1400, transformOrigin: 'right center' });
    doorOpenTl.to(
      leaf,
      { rotateY: -84, duration: 0.6, ease: 'power2.inOut', force3D: true },
      0
    );
  }
  if (galleryHall) {
    doorOpenTl.to(galleryHall, { scale: 1.036, duration: 0.56, ease: 'power2.inOut', force3D: true }, 0.06);
  }
  doorOpenTl.call(() => {
    if (!dialog.open) buildProjectPortalScreen(projectIndex);
  }, null, 0.38);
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
  leaf.append(
    sheen,
    element('span', 'door-index', number(projectIndex + 1)),
    element('span', 'door-plaque', project.category),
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
    root.classList.add('gsap-ready');
    if (window.ScrollTrigger) gsap.registerPlugin(ScrollTrigger);

    /* Hero Entrance Sequence (< 1.8s total) */
    const heroMoon = select('.hero-moon-halo');
    const heroPortrait = select('.hero-photo');
    const heroTl = gsap.timeline({ defaults: { ease: MOTION.easeIn } });

    if (heroMoon) {
      heroTl.fromTo(heroMoon, { opacity: 0, '--moon-scale': 1.05 }, { opacity: 1, '--moon-scale': 1, duration: 1.15 }, 0);
    }
    if (heroPortrait) {
      heroTl.fromTo(heroPortrait, { opacity: 0, '--photo-scale': 1.05 }, { opacity: 1, '--photo-scale': 1.015, duration: 1.2 }, 0.05);
    }
    heroTl
      .from('.hero-kicker', { y: 14, opacity: 0, duration: 0.55 }, 0.08)
      .from('.reveal-line', { yPercent: 108, opacity: 0, duration: 0.72 }, 0.16)
      .from('.word-inner', { yPercent: 112, opacity: 0, duration: 0.58, stagger: 0.08 }, 0.34)
      .from('.hero-description', { y: 16, opacity: 0, duration: 0.55 }, 0.52)
      .from('.calendar', { y: 18, opacity: 0, duration: 0.58 }, 0.64)
      .from('.hero-actions', { y: 16, opacity: 0, duration: 0.54 }, 0.76)
      .from('.hero-impact-card', { y: 20, opacity: 0, duration: 0.6 }, 0.8)
      .from('.hero-meta', { opacity: 0, duration: 0.5 }, 0.96);

    document.querySelectorAll('.impact-metrics strong').forEach((node, idx) => {
      animateCountUp(node, node.textContent, 1.0, 0.85 + idx * 0.1);
    });

    /* Subtle Magnetic Hover on Primary & CTA Buttons */
    if (finePointer.matches && !isLowPower) {
      document.querySelectorAll('.button-primary, .contact-action').forEach((btn) => {
        btn.addEventListener('pointermove', (event) => {
          const rect = btn.getBoundingClientRect();
          const dx = clamp((event.clientX - rect.left - rect.width / 2) * 0.14, -9, 9);
          const dy = clamp((event.clientY - rect.top - rect.height / 2) * 0.18, -7, 7);
          gsap.to(btn, { x: dx, y: dy, duration: MOTION.micro, ease: 'power2.out' });
        });
        btn.addEventListener('pointerleave', () => {
          gsap.to(btn, { x: 0, y: 0, duration: 0.5, ease: 'elastic.out(1, 0.45)' });
        });
      });
    }

    if (window.ScrollTrigger) {
      /* Sequential Door Entrance */
      gsap.from('.door', {
        y: 35,
        opacity: 0,
        duration: 0.8,
        stagger: 0.1,
        ease: MOTION.easeIn,
        clearProps: 'transform,opacity',
        scrollTrigger: { trigger: '.gallery-hall', start: 'top 84%', once: true },
      });

      /* Career Roadmap Progressive Vertical Rail */
      if (timelineList) {
        gsap.to(timelineList, {
          '--timeline-progress': 1,
          ease: 'none',
          scrollTrigger: {
            trigger: timelineList,
            start: 'top 70%',
            end: 'bottom 78%',
            scrub: 0.35,
          },
        });
      }

      document.querySelectorAll('[data-reveal]').forEach((item) => {
        gsap.from(item, {
          y: 22,
          opacity: 0,
          duration: 0.68,
          ease: MOTION.easeIn,
          clearProps: 'transform,opacity',
          scrollTrigger: { trigger: item, start: 'top 86%', once: true },
        });
      });

      const envVisual = select('.contact-envelope-btn');
      if (envVisual) {
        if ('IntersectionObserver' in window) {
          new IntersectionObserver(([entry]) => {
            contact?.classList.toggle('is-in-view', Boolean(entry?.isIntersecting));
          }, { threshold: 0.08 }).observe(contact);
        } else {
          contact?.classList.add('is-in-view');
        }
        if (finePointer.matches && !isLowPower) {
          envVisual.addEventListener('pointermove', (event) => {
            const rect = envVisual.getBoundingClientRect();
            const px = (event.clientX - rect.left) / rect.width - 0.5;
            const py = (event.clientY - rect.top) / rect.height - 0.5;
            envVisual.style.setProperty('--env-ry', `${(px * 12).toFixed(2)}deg`);
            envVisual.style.setProperty('--env-rx', `${(-py * 10).toFixed(2)}deg`);
          });
          envVisual.addEventListener('pointerleave', () => {
            envVisual.style.removeProperty('--env-rx');
            envVisual.style.removeProperty('--env-ry');
          });
        }
        gsap.from(envVisual, {
          y: 26,
          scale: 0.9,
          opacity: 0,
          duration: 0.85,
          ease: MOTION.easeIn,
          clearProps: 'transform,opacity',
          scrollTrigger: { trigger: '.contact', start: 'top 84%', once: true },
        });
      }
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
