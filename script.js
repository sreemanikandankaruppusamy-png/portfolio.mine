// ===== Year =====
document.getElementById('year').textContent = new Date().getFullYear();

// ===== Scroll progress bar =====
const progressBar = document.getElementById('progressBar');
function updateProgress() {
  const scrollTop = window.scrollY;
  const docHeight = document.documentElement.scrollHeight - window.innerHeight;
  const pct = docHeight > 0 ? (scrollTop / docHeight) * 100 : 0;
  progressBar.style.width = pct + '%';
}

// ===== Nav scrolled state =====
const nav = document.getElementById('nav');
function updateNav() {
  nav.classList.toggle('scrolled', window.scrollY > 40);
}

// ===== Hero portrait scroll glide (middle -> right) =====
const heroSection = document.getElementById('top');
const heroReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
function updateHeroGlide() {
  if (!heroSection) return;
  if (heroReducedMotion.matches || (window.innerWidth || 0) <= 960) {
    heroSection.style.setProperty('--hero-p', '0');
    return;
  }
  const travel = Math.max(240, (heroSection.offsetHeight || window.innerHeight || 720) * 0.45);
  const raw = Math.min(1, Math.max(0, (window.scrollY || 0) / travel));
  const eased = 1 - (1 - raw) * (1 - raw);
  heroSection.style.setProperty('--hero-p', eased.toFixed(3));
}

window.addEventListener('scroll', () => {
  updateProgress();
  updateNav();
  updateHeroGlide();
}, { passive: true });
window.addEventListener('resize', updateHeroGlide, { passive: true });
updateProgress();
updateNav();
updateHeroGlide();

// ===== Mobile menu =====
const menuToggle = document.getElementById('menuToggle');
function setMenuOpen(open) {
  if (!nav || !menuToggle) return;
  nav.classList.toggle('menu-open', open);
  menuToggle.setAttribute('aria-expanded', String(open));
}

if (menuToggle && nav) {
  menuToggle.addEventListener('click', (e) => {
    e.stopPropagation();
    setMenuOpen(!nav.classList.contains('menu-open'));
  });
  document.querySelectorAll('.nav-links a').forEach(link => {
    link.addEventListener('click', () => setMenuOpen(false));
  });
  document.addEventListener('click', (e) => {
    if (nav.classList.contains('menu-open') && typeof nav.contains === 'function' && !nav.contains(e.target)) {
      setMenuOpen(false);
    }
  });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && nav.classList.contains('menu-open')) {
      setMenuOpen(false);
    }
  });
}

// ===== Theme toggle (Dark mode default; toggle switches to Light theme) =====
const themeToggle = document.getElementById('themeToggle');
const root = document.documentElement;
const THEME_STORAGE_KEY = 'portfolio-theme-v2';

function applyTheme(theme) {
  const next = theme === 'light' ? 'light' : 'dark';
  root.setAttribute('data-theme', next);
  localStorage.setItem(THEME_STORAGE_KEY, next);
  if (themeToggle) {
    const label = next === 'dark' ? 'Switch to light theme' : 'Switch to dark theme';
    themeToggle.setAttribute('aria-label', label);
    themeToggle.setAttribute('title', label);
  }
}

const savedTheme = localStorage.getItem(THEME_STORAGE_KEY);
applyTheme(savedTheme === 'light' || savedTheme === 'dark' ? savedTheme : 'dark');

themeToggle.addEventListener('click', () => {
  const current = root.getAttribute('data-theme');
  applyTheme(current === 'dark' ? 'light' : 'dark');
});

// ===== Reveal on scroll =====
const revealEls = document.querySelectorAll('.reveal');
function revealVisible() {
  const vh = window.innerHeight || document.documentElement.clientHeight;
  revealEls.forEach(el => {
    if (el.classList.contains('in-view')) return;
    const rect = el.getBoundingClientRect();
    if (rect.top < vh * 0.98 && rect.bottom > 0) {
      el.classList.add('in-view');
    }
  });
}

if ('IntersectionObserver' in window) {
  const observer = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        entry.target.classList.add('in-view');
        observer.unobserve(entry.target);
      }
    });
  }, { threshold: 0.05 });

  revealEls.forEach(el => observer.observe(el));
} else {
  revealEls.forEach(el => el.classList.add('in-view'));
}

window.addEventListener('scroll', revealVisible, { passive: true });
revealVisible();

// ===== Contact form =====
const form = document.getElementById('contactForm');
const formNote = document.getElementById('formNote');

if (form && formNote) {
  form.addEventListener('submit', async (e) => {
    e.preventDefault();

    const submitBtn = typeof form.querySelector === 'function'
      ? form.querySelector('button[type="submit"]')
      : null;
    const origText = submitBtn ? submitBtn.textContent : '';
    if (submitBtn) {
      submitBtn.disabled = true;
      submitBtn.textContent = 'Sending...';
    }
    formNote.textContent = 'Sending your message...';

    try {
      const response = await fetch(form.action, {
        method: 'POST',
        body: new FormData(form),
        headers: {
          Accept: 'application/json'
        }
      });

      if (!response.ok) {
        throw new Error('Message failed');
      }

      form.reset();
      formNote.textContent = 'Thanks! Your message has been sent.';
    } catch (error) {
      formNote.textContent = 'Message not sent. Please try again.';
    } finally {
      if (submitBtn) {
        submitBtn.disabled = false;
        submitBtn.textContent = origText;
      }
    }
  });
}

// ===== Skills section flying birds =====
(function initSkillsBirds() {
  const skillsSection = document.getElementById('skills');
  const decoLayer = document.getElementById('skillsSkyDeco');
  const interactiveLayer = document.getElementById('skillsSkyInteractive');
  const corridorEl = document.getElementById('skillsSkyCorridor');

  if (!skillsSection || !decoLayer || !interactiveLayer || !corridorEl) {
    return;
  }

  // Easy-to-adjust configuration for bird count, speed, and opacity
  const BIRD_CONFIG = {
    desktopDecorativeCount: 8, // 6-10 smaller decorative birds on desktop
    mobileDecorativeCount: 4,  // fewer decorative birds on mobile
    mobileBreakpoint: 720,
    minVisibleSkillBirds: 5,
    wrapMargin: 56,
    hoverEaseSeconds: 0.3,
    layers: {
      far:    { size: [14, 20], opacity: [0.08, 0.12], speed: [14, 22] },
      middle: { size: [22, 28], opacity: [0.12, 0.17], speed: [22, 32] },
      near:   { size: [32, 40], opacity: [0.20, 0.28], speed: [28, 42] }
    }
  };

  const SKILL_BIRDS = [
    {
      name: 'HTML',
      icon: '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="#E44D26" d="M3 2l1.6 18L12 22l7.4-2L21 2H3z"/><path fill="#F16529" d="M12 3.6v16.7l5.9-1.6L19.2 3.6H12z"/><path fill="#FFF" d="M12 10.2H8.4l-.2-2.4H12V5.5H5.8l.6 7H12v-2.3zm0 5.9l-2.6-.7-.2-1.9H6.9l.3 3.7 4.8 1.3v-2.4zm3.5-5.9H12v2.3h2.1l-.2 2.9-1.9.5v2.4l4.2-1.2.5-6.9h-1.2zm.4-4.7H12v2.3h3.7l.2-2.3z"/></svg>'
    },
    {
      name: 'CSS',
      icon: '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="#1572B6" d="M3 2l1.6 18L12 22l7.4-2L21 2H3z"/><path fill="#33A9DC" d="M12 3.6v16.7l5.9-1.6L19.2 3.6H12z"/><path fill="#FFF" d="M12 10.2H8.3l-.2-2.4H12V5.5H5.8l.6 7H12v-2.3zm0 5.9l-2.6-.7-.2-1.9H6.9l.3 3.7 4.8 1.3v-2.4zm3.5-5.9H12v2.3h2.1l-.2 2.9-1.9.5v2.4l4.2-1.2.5-6.9h-1.2zm.4-4.7H12v2.3h3.7l.2-2.3z"/></svg>'
    },
    {
      name: 'JavaScript',
      icon: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect width="20" height="20" x="2" y="2" rx="3" fill="#F7DF1E"/><path fill="#111" d="M12.6 16.9c0 1.4-.8 2.1-2.1 2.1-.9 0-1.6-.4-2-1.1l1.2-.8c.2.4.4.6.8.6.4 0 .6-.2.6-.8v-4.7h1.5v4.7zm1.8.8c.5.7 1.1 1.2 2.1 1.2 1 0 1.7-.5 1.7-1.3 0-.8-.5-1.1-1.6-1.6l-.5-.2c-1.3-.5-2.1-1.2-2.1-2.5 0-1.3 1-2.2 2.6-2.2 1.1 0 1.9.4 2.5 1.3l-1.2.8c-.3-.5-.7-.7-1.2-.7-.6 0-.9.3-.9.7 0 .5.3.8 1.3 1.2l.5.2c1.5.6 2.4 1.2 2.4 2.7 0 1.6-1.2 2.5-2.9 2.5-1.6 0-2.6-.7-3.1-1.7l1.2-.7z"/></svg>'
    },
    {
      name: 'C',
      icon: '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="#283593" d="M12 2L3.5 6.9v10.2L12 22l8.5-4.9V6.9L12 2z"/><path fill="#FFF" d="M12 7a5 5 0 1 0 4.3 7.5l-1.8-1a2.9 2.9 0 1 1 0-3l1.8-1A5 5 0 0 0 12 7z"/></svg>'
    },
    {
      name: 'Python',
      icon: '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="#3776AB" d="M11.9 2.5c-4.7 0-4.4 2-4.4 2v2.1h4.5v.7H5.7S2.5 7 2.5 11.7s2.8 4.5 2.8 4.5h1.7v-2.2s-.1-2.8 2.8-2.8h4.4s2.7 0 2.7-2.6V4.9s.4-2.4-5-2.4zM9.4 4.3a.8.8 0 1 1 0 1.6.8.8 0 0 1 0-1.6z"/><path fill="#FFD43B" d="M12.1 21.5c4.7 0 4.4-2 4.4-2v-2.1H12v-.7h6.3s3.2.3 3.2-4.4-2.8-4.5-2.8-4.5H17v2.2s.1 2.8-2.8 2.8H9.8s-2.7 0-2.7 2.6v3.7s-.4 2.4 5 2.4zm2.5-1.8a.8.8 0 1 1 0-1.6.8.8 0 0 1 0 1.6z"/></svg>'
    },
    {
      name: 'GitHub',
      icon: '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M12 .5A12 12 0 0 0 8.2 23.9c.6.1.8-.3.8-.6v-2.1c-3.3.7-4-1.4-4-1.4-.6-1.4-1.4-1.8-1.4-1.8-1.1-.8.1-.8.1-.8 1.2.1 1.9 1.3 1.9 1.3 1.1 1.9 2.9 1.3 3.5 1 .1-.8.4-1.3.8-1.6-2.6-.3-5.4-1.3-5.4-5.9 0-1.3.5-2.4 1.2-3.2-.1-.3-.5-1.6.1-3.2 0 0 1-.3 3.3 1.2a11.5 11.5 0 0 1 6 0C17.9 4.3 18.9 4.6 18.9 4.6c.6 1.6.2 2.9.1 3.2.8.8 1.2 1.9 1.2 3.2 0 4.6-2.8 5.6-5.4 5.9.4.4.8 1.1.8 2.2v3.2c0 .3.2.7.8.6A12 12 0 0 0 12 .5Z"/></svg>'
    },
    {
      name: 'React',
      icon: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="2.1" fill="#61DAFB"/><g fill="none" stroke="#61DAFB" stroke-width="1.3"><ellipse cx="12" cy="12" rx="9.5" ry="3.8"/><ellipse cx="12" cy="12" rx="9.5" ry="3.8" transform="rotate(60 12 12)"/><ellipse cx="12" cy="12" rx="9.5" ry="3.8" transform="rotate(120 12 12)"/></g></svg>'
    },
    {
      name: 'Linux',
      icon: '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="#222" d="M12 2.5c-2.3 0-3.8 1.8-3.8 4.4 0 1.4.4 2.7.2 3.7-.3 1.4-1.7 3.1-2 5.3-.2 1.6.6 2.9 1.6 3.5h8c1-.6 1.8-1.9 1.6-3.5-.3-2.2-1.7-3.9-2-5.3-.2-1 .2-2.3.2-3.7 0-2.6-1.5-4.4-3.8-4.4z"/><ellipse cx="12" cy="15.2" rx="3.4" ry="4.1" fill="#FFF"/><circle cx="10.7" cy="6.6" r=".8" fill="#FFF"/><circle cx="13.3" cy="6.6" r=".8" fill="#FFF"/><path fill="#F4A300" d="M10.4 8.2c.9.9 2.3.9 3.2 0-.9-.5-2.3-.5-3.2 0zM7 19.6c-.7.4-1.2 1.1-.8 1.6.5.5 2.4.4 3.5 0 .4-.2.4-.9-.2-1.3-.7-.4-1.8-.6-2.5-.3zm10 0c.7.4 1.2 1.1.8 1.6-.5.5-2.4.4-3.5 0-.4-.2-.4-.9.2-1.3.7-.4 1.8-.6 2.5-.3z"/></svg>'
    }
  ];

  const SVG_NS = 'http://www.w3.org/2000/svg';
  const rand = (min, max) => min + Math.random() * (max - min);
  const clamp = (v, min, max) => Math.max(min, Math.min(max, v));
  const easeOutCubic = (t) => 1 - Math.pow(1 - t, 3);

  function createBirdSVG(sizePx) {
    const svg = document.createElementNS(SVG_NS, 'svg');
    svg.setAttribute('viewBox', '0 0 48 32');
    svg.setAttribute('width', String(sizePx));
    svg.setAttribute('height', String(Math.round((sizePx * 32) / 48)));
    svg.setAttribute('aria-hidden', 'true');
    svg.classList.add('sky-bird-svg');

    // Whole bird silhouette root (used for horizontal direction flip & bank tilt)
    const pose = document.createElementNS(SVG_NS, 'g');
    pose.setAttribute('transform', 'translate(24,18)');

    // Far wing (two-part: inner + outer wingtip)
    const farInner = document.createElementNS(SVG_NS, 'g');
    farInner.setAttribute('transform', 'translate(2,-1)');
    const farInnerPath = document.createElementNS(SVG_NS, 'path');
    farInnerPath.setAttribute('fill', 'currentColor');
    farInnerPath.setAttribute('opacity', '0.78');
    farInnerPath.setAttribute('d', 'M1.5 0 Q-1 -4.6 -5 -6.6 L-7 -5.3 Q-3 -1.5 -0.5 0.5 Z');
    const farOuter = document.createElementNS(SVG_NS, 'g');
    farOuter.setAttribute('transform', 'translate(-5.5,-6)');
    const farOuterPath = document.createElementNS(SVG_NS, 'path');
    farOuterPath.setAttribute('fill', 'currentColor');
    farOuterPath.setAttribute('opacity', '0.78');
    farOuterPath.setAttribute('d', 'M0 0 Q-5 -3.6 -10.5 -2.6 Q-6.5 0.5 -0.8 1.2 Z');
    farOuter.appendChild(farOuterPath);
    farInner.appendChild(farInnerPath);
    farInner.appendChild(farOuter);

    // Streamlined bird body facing +x
    const body = document.createElementNS(SVG_NS, 'path');
    body.setAttribute('fill', 'currentColor');
    body.setAttribute('d', 'M-16 1.5 Q-8 -0.5 0 -0.8 Q6 -1 10 -2.2 Q13 -2.7 15.2 -1.2 Q13 -0.3 10.4 -0.1 Q5.5 2 -2 2 Q-9 2 -16 1.5 Z');

    // Near wing (two-part: inner forearm + outer primary tip)
    const nearInner = document.createElementNS(SVG_NS, 'g');
    nearInner.setAttribute('transform', 'translate(0,-0.4)');
    const nearInnerPath = document.createElementNS(SVG_NS, 'path');
    nearInnerPath.setAttribute('fill', 'currentColor');
    nearInnerPath.setAttribute('d', 'M2 0.5 Q-1 -6 -6 -8.5 L-8.5 -7 Q-4 -2 -1 1 Z');
    const nearOuter = document.createElementNS(SVG_NS, 'g');
    nearOuter.setAttribute('transform', 'translate(-6.5,-7.8)');
    const nearOuterPath = document.createElementNS(SVG_NS, 'path');
    nearOuterPath.setAttribute('fill', 'currentColor');
    nearOuterPath.setAttribute('d', 'M0 0 Q-6 -4.5 -13 -3.5 Q-8 0.6 -1 1.5 Z');
    nearOuter.appendChild(nearOuterPath);
    nearInner.appendChild(nearInnerPath);
    nearInner.appendChild(nearOuter);

    pose.appendChild(farInner);
    pose.appendChild(body);
    pose.appendChild(nearInner);
    svg.appendChild(pose);

    return { svg, pose, nearInner, nearOuter, farInner, farOuter };
  }

  let skyWidth = 0;
  let skyHeight = 0;
  let corridorTop = 80;
  let corridorBottom = 260;

  function measureSky() {
    const skyRect = skillsSection.getBoundingClientRect();
    const corridorRect = corridorEl.getBoundingClientRect();
    skyWidth = Math.max(320, skyRect.width);
    skyHeight = Math.max(360, skyRect.height);
    corridorTop = Math.max(52, corridorRect.top - skyRect.top + 38);
    corridorBottom = Math.max(corridorTop + 120, skyHeight - 40);
  }

  measureSky();

  const reducedMotionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
  let prefersReducedMotion = reducedMotionQuery.matches;
  let isMobile = window.innerWidth <= BIRD_CONFIG.mobileBreakpoint;

  let activeBird = null;
  let pinnedBird = null;
  let rafId = null;
  let lastTime = 0;
  let sectionInView = false;
  let tabVisible = !document.hidden;

  function activateBird(bird, pin) {
    if (activeBird && activeBird !== bird) {
      activeBird.el.classList.remove('is-active');
      activeBird.isActive = false;
    }
    activeBird = bird;
    if (pin) {
      pinnedBird = bird;
    }
    bird.isActive = true;
    bird.el.classList.add('is-active');
  }

  function deactivateBird(bird) {
    if (!bird) return;
    if (pinnedBird === bird) {
      pinnedBird = null;
    }
    bird.isActive = false;
    bird.el.classList.remove('is-active');
    if (activeBird === bird) {
      activeBird = null;
    }
  }

  function createWingState() {
    const startFlap = Math.random() < 0.55;
    return {
      isFlapping: startFlap,
      phaseTimer: rand(0.2, 2.2),
      flapDuration: rand(1.6, 2.8),
      glideDuration: rand(1.4, 2.6),
      wingPhase: rand(0, Math.PI * 2),
      wingFreq: rand(7.2, 9.6),
      innerAngle: startFlap ? 0 : -6,
      outerAngle: startFlap ? 0 : 5
    };
  }

  function updateWings(bird, dt, speedFactor) {
    const w = bird.wing;
    if (prefersReducedMotion || speedFactor < 0.08) {
      const glideInner = -6;
      const glideOuter = 5;
      const settle = Math.min(1, dt * 8);
      w.innerAngle += (glideInner - w.innerAngle) * settle;
      w.outerAngle += (glideOuter - w.outerAngle) * settle;
    } else {
      w.phaseTimer -= dt;
      if (w.phaseTimer <= 0) {
        w.isFlapping = !w.isFlapping;
        w.phaseTimer = w.isFlapping ? w.flapDuration : w.glideDuration;
      }

      if (w.isFlapping) {
        w.wingPhase += dt * w.wingFreq * (0.55 + 0.45 * speedFactor);
        const targetInner = Math.sin(w.wingPhase) * 26 + 4;
        const targetOuter = Math.sin(w.wingPhase - 0.85) * 24 + 4;
        const blend = Math.min(1, dt * 12);
        w.innerAngle += (targetInner - w.innerAngle) * blend;
        w.outerAngle += (targetOuter - w.outerAngle) * blend;
      } else {
        const glideInner = -6 + Math.sin(w.wingPhase * 0.25) * 1.5;
        const glideOuter = 5;
        const blend = Math.min(1, dt * 6);
        w.innerAngle += (glideInner - w.innerAngle) * blend;
        w.outerAngle += (glideOuter - w.outerAngle) * blend;
      }
    }

    const innerDeg = w.innerAngle.toFixed(1);
    const outerDeg = w.outerAngle.toFixed(1);
    const farInnerDeg = (w.innerAngle * 0.82 - 3).toFixed(1);
    const farOuterDeg = (w.outerAngle * 0.82 + 2).toFixed(1);

    bird.parts.nearInner.setAttribute('transform', `translate(0,-0.4) rotate(${innerDeg})`);
    bird.parts.nearOuter.setAttribute('transform', `translate(-6.5,-7.8) rotate(${outerDeg})`);
    bird.parts.farInner.setAttribute('transform', `translate(2,-1) rotate(${farInnerDeg})`);
    bird.parts.farOuter.setAttribute('transform', `translate(-5.5,-6) rotate(${farOuterDeg})`);
  }

  // Create the 8 near-layer skill birds (4 per direction, evenly spaced per stream)
  const nearCfg = BIRD_CONFIG.layers.near;
  const streamSpeedRight = rand(nearCfg.speed[0], nearCfg.speed[1]);
  const streamSpeedLeft = rand(nearCfg.speed[0], nearCfg.speed[1]);

  const skillBirds = SKILL_BIRDS.map((skill, idx) => {
    const size = Math.round(rand(nearCfg.size[0], nearCfg.size[1]));
    const opacity = Number(rand(nearCfg.opacity[0], nearCfg.opacity[1]).toFixed(2));
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'sky-bird';
    btn.setAttribute('aria-label', `${skill.name} skill`);
    btn.style.setProperty('--bird-opacity', String(opacity));

    const parts = createBirdSVG(size);
    const labelEl = document.createElement('span');
    labelEl.className = 'sky-bird-label';
    labelEl.setAttribute('aria-hidden', 'true');
    const labelIcon = document.createElement('span');
    labelIcon.className = 'sky-bird-label-icon';
    labelIcon.innerHTML = skill.icon;
    const labelText = document.createElement('span');
    labelText.textContent = skill.name;
    labelEl.appendChild(labelIcon);
    labelEl.appendChild(labelText);

    btn.appendChild(labelEl);
    btn.appendChild(parts.svg);
    interactiveLayer.appendChild(btn);

    const margin = BIRD_CONFIG.wrapMargin;
    const totalSpan = skyWidth + margin * 2;
    const dir = idx % 2 === 0 ? 1 : -1;
    const streamSlot = Math.floor(idx / 2);
    const streamOffset = dir > 0 ? 0.12 : 0.62;
    const slotX = -margin + (((streamSlot + streamOffset) % 4) / 4) * totalSpan + rand(-6, 6);
    const bandFrac = ((idx % 4) + 0.5) / 4;
    const baseY = corridorTop + bandFrac * (corridorBottom - corridorTop);

    const bird = {
      isSkill: true,
      skill,
      el: btn,
      parts,
      size,
      baseOpacity: opacity,
      x: slotX,
      y: baseY,
      baseY,
      bandFrac,
      dir,
      speed: dir > 0 ? streamSpeedRight : streamSpeedLeft,
      delay: rand(0, 0.25),
      amp1: rand(8, 16),
      freq1: rand(0.0055, 0.009),
      phase1: rand(0, Math.PI * 2),
      amp2: rand(3, 7),
      freq2: rand(0.011, 0.016),
      phase2: rand(0, Math.PI * 2),
      stopProgress: 0,
      speedFactor: 1,
      isActive: false,
      tilt: 0,
      wing: createWingState()
    };

    btn.addEventListener('pointerenter', (e) => {
      if (e.pointerType === 'touch') return;
      activateBird(bird, false);
    });

    btn.addEventListener('pointerleave', (e) => {
      if (e.pointerType === 'touch') return;
      if (document.activeElement !== btn && pinnedBird !== bird) {
        deactivateBird(bird);
      }
    });

    btn.addEventListener('focus', () => {
      activateBird(bird, false);
    });

    btn.addEventListener('blur', () => {
      if (pinnedBird !== bird) {
        deactivateBird(bird);
      }
    });

    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      if (pinnedBird === bird) {
        deactivateBird(bird);
      } else {
        activateBird(bird, true);
      }
    });

    return bird;
  });

  // Create smaller decorative birds (far & middle layers, grouped in loose flocks of 3-5)
  let decoBirds = [];

  function buildDecorativeBirds() {
    decoLayer.innerHTML = '';
    decoBirds = [];

    const count = isMobile ? BIRD_CONFIG.mobileDecorativeCount : BIRD_CONFIG.desktopDecorativeCount;
    const flockSizes = isMobile ? [2, 2] : [4, 4];
    const margin = BIRD_CONFIG.wrapMargin;
    const totalSpan = skyWidth + margin * 2;

    let created = 0;
    flockSizes.forEach((flockSize, flockIdx) => {
      const layerName = flockIdx % 2 === 0 ? 'far' : 'middle';
      const cfg = BIRD_CONFIG.layers[layerName];
      const flockDir = flockIdx % 2 === 0 ? 1 : -1;
      const flockSpeed = rand(cfg.speed[0], cfg.speed[1]);
      const flockAnchorX = rand(0, skyWidth);
      const flockAnchorY = flockIdx % 2 === 0
        ? rand(45, Math.max(90, skyHeight * 0.42))
        : rand(Math.max(120, skyHeight * 0.35), Math.max(180, skyHeight - 60));

      for (let i = 0; i < flockSize && created < count; i++) {
        created++;
        const size = Math.round(rand(cfg.size[0], cfg.size[1]));
        const opacity = Number(rand(cfg.opacity[0], cfg.opacity[1]).toFixed(2));
        const wrapEl = document.createElement('div');
        wrapEl.className = 'sky-bird-deco';
        wrapEl.style.opacity = String(opacity);

        const parts = createBirdSVG(size);
        wrapEl.appendChild(parts.svg);
        decoLayer.appendChild(wrapEl);

        const rawX = flockAnchorX + (i - flockSize / 2) * rand(38, 68);
        const wrappedX = ((rawX + margin) % totalSpan + totalSpan) % totalSpan - margin;
        const baseY = clamp(flockAnchorY + rand(-28, 28), 32, Math.max(60, skyHeight - 40));

        decoBirds.push({
          isSkill: false,
          el: wrapEl,
          parts,
          size,
          baseOpacity: opacity,
          x: wrappedX,
          y: baseY,
          baseY,
          yRatio: baseY / skyHeight,
          dir: flockDir,
          speed: flockSpeed * rand(0.92, 1.08),
          delay: rand(0, 0.5),
          amp1: rand(6, 15),
          freq1: rand(0.005, 0.009),
          phase1: rand(0, Math.PI * 2),
          amp2: rand(2, 6),
          freq2: rand(0.01, 0.016),
          phase2: rand(0, Math.PI * 2),
          speedFactor: 1,
          tilt: 0,
          wing: createWingState()
        });
      }
    });
  }

  buildDecorativeBirds();

  function computeCurveY(bird) {
    const wave =
      Math.sin(bird.x * bird.freq1 + bird.phase1) * bird.amp1 +
      Math.cos(bird.x * bird.freq2 + bird.phase2) * bird.amp2;
    const slope =
      Math.cos(bird.x * bird.freq1 + bird.phase1) * bird.amp1 * bird.freq1 -
      Math.sin(bird.x * bird.freq2 + bird.phase2) * bird.amp2 * bird.freq2;
    return {
      y: bird.baseY + wave,
      tiltDeg: clamp((Math.atan(slope * bird.dir) * 180) / Math.PI, -12, 12)
    };
  }

  function renderBirdTransform(bird, x, y, tiltDeg) {
    if (bird.isSkill) {
      bird.el.style.transform = `translate3d(${(x - 24).toFixed(1)}px, ${(y - 24).toFixed(1)}px, 0)`;
    } else {
      const halfW = bird.size / 2;
      const halfH = (bird.size * 32) / 96;
      bird.el.style.transform = `translate3d(${(x - halfW).toFixed(1)}px, ${(y - halfH).toFixed(1)}px, 0)`;
    }
    bird.parts.pose.setAttribute(
      'transform',
      `translate(24,18) scale(${bird.dir},1) rotate(${tiltDeg.toFixed(1)})`
    );
  }

  function layoutStillBirds() {
    measureSky();
    const padX = Math.max(44, skyWidth * 0.08);
    const usableW = Math.max(160, skyWidth - padX * 2);

    skillBirds.forEach((bird, idx) => {
      const t = SKILL_BIRDS.length > 1 ? idx / (SKILL_BIRDS.length - 1) : 0.5;
      bird.x = padX + t * usableW;
      bird.baseY = corridorTop + (0.2 + 0.6 * ((idx % 3) / 2)) * (corridorBottom - corridorTop);
      const { y } = computeCurveY(bird);
      bird.y = clamp(y, corridorTop, corridorBottom);
      updateWings(bird, 0.016, 0);
      renderBirdTransform(bird, bird.x, bird.y, 0);
    });

    decoBirds.forEach((bird, idx) => {
      const t = decoBirds.length > 1 ? (idx + 0.5) / decoBirds.length : 0.5;
      bird.x = padX * 0.5 + t * (skyWidth - padX);
      bird.baseY = clamp(bird.yRatio * skyHeight, 36, Math.max(70, skyHeight - 40));
      const { y } = computeCurveY(bird);
      bird.y = y;
      updateWings(bird, 0.016, 0);
      renderBirdTransform(bird, bird.x, bird.y, 0);
    });
  }

  function countVisibleSkillBirds() {
    let visible = 0;
    for (let i = 0; i < skillBirds.length; i++) {
      if (skillBirds[i].x >= 0 && skillBirds[i].x <= skyWidth) {
        visible++;
      }
    }
    return visible;
  }

  function step(now) {
    if (!sectionInView || !tabVisible || prefersReducedMotion) {
      rafId = null;
      return;
    }

    if (!lastTime) lastTime = now;
    const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
    lastTime = now;

    const margin = BIRD_CONFIG.wrapMargin;
    const easeStep = dt / BIRD_CONFIG.hoverEaseSeconds;

    for (let i = 0; i < skillBirds.length; i++) {
      const bird = skillBirds[i];
      if (bird.delay > 0) {
        bird.delay = Math.max(0, bird.delay - dt);
      }

      if (bird.isActive) {
        bird.stopProgress = Math.min(1, bird.stopProgress + easeStep);
      } else {
        bird.stopProgress = Math.max(0, bird.stopProgress - easeStep);
      }
      bird.speedFactor = 1 - easeOutCubic(bird.stopProgress);

      if (bird.delay <= 0) {
        bird.x += bird.dir * bird.speed * bird.speedFactor * dt;
      }

      // Wrap off-screen with zero visible jump; keep >= 5 skill birds on screen
      if (bird.dir > 0 && bird.x > skyWidth + margin) {
        bird.x = countVisibleSkillBirds() < BIRD_CONFIG.minVisibleSkillBirds
          ? -(bird.size / 2 + 2)
          : -margin;
        bird.baseY = corridorTop + bird.bandFrac * (corridorBottom - corridorTop);
      } else if (bird.dir < 0 && bird.x < -margin) {
        bird.x = countVisibleSkillBirds() < BIRD_CONFIG.minVisibleSkillBirds
          ? skyWidth + bird.size / 2 + 2
          : skyWidth + margin;
        bird.baseY = corridorTop + bird.bandFrac * (corridorBottom - corridorTop);
      }

      const curve = computeCurveY(bird);
      bird.y = clamp(curve.y, corridorTop, corridorBottom);
      const tilt = curve.tiltDeg * bird.speedFactor;

      updateWings(bird, dt, bird.speedFactor);
      renderBirdTransform(bird, bird.x, bird.y, tilt);
    }

    for (let i = 0; i < decoBirds.length; i++) {
      const bird = decoBirds[i];
      if (bird.delay > 0) {
        bird.delay = Math.max(0, bird.delay - dt);
      } else {
        bird.x += bird.dir * bird.speed * dt;
      }

      if (bird.dir > 0 && bird.x > skyWidth + margin) {
        bird.x = -margin;
      } else if (bird.dir < 0 && bird.x < -margin) {
        bird.x = skyWidth + margin;
      }

      const curve = computeCurveY(bird);
      bird.y = curve.y;
      updateWings(bird, dt, 1);
      renderBirdTransform(bird, bird.x, bird.y, curve.tiltDeg);
    }

    rafId = requestAnimationFrame(step);
  }

  function syncLoopState() {
    if (prefersReducedMotion) {
      if (rafId !== null) {
        cancelAnimationFrame(rafId);
        rafId = null;
      }
      layoutStillBirds();
      return;
    }

    if (sectionInView && tabVisible) {
      if (rafId === null) {
        lastTime = 0;
        rafId = requestAnimationFrame(step);
      }
    } else if (rafId !== null) {
      cancelAnimationFrame(rafId);
      rafId = null;
    }
  }

  // Initial render before loop starts
  if (prefersReducedMotion) {
    layoutStillBirds();
  } else {
    skillBirds.forEach((bird) => {
      const curve = computeCurveY(bird);
      bird.y = clamp(curve.y, corridorTop, corridorBottom);
      renderBirdTransform(bird, bird.x, bird.y, curve.tiltDeg);
    });
    decoBirds.forEach((bird) => {
      const curve = computeCurveY(bird);
      bird.y = curve.y;
      renderBirdTransform(bird, bird.x, bird.y, curve.tiltDeg);
    });
  }

  // Pause when #skills is off-screen
  if ('IntersectionObserver' in window) {
    const skyObserver = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        sectionInView = entry.isIntersecting;
        syncLoopState();
      });
    }, { threshold: 0.01 });
    skyObserver.observe(skillsSection);
  } else {
    sectionInView = true;
    syncLoopState();
  }

  // Pause when browser tab is hidden
  document.addEventListener('visibilitychange', () => {
    tabVisible = !document.hidden;
    syncLoopState();
  });

  // React to prefers-reduced-motion changes
  const onMotionChange = (e) => {
    prefersReducedMotion = e.matches;
    syncLoopState();
  };
  if (typeof reducedMotionQuery.addEventListener === 'function') {
    reducedMotionQuery.addEventListener('change', onMotionChange);
  } else if (typeof reducedMotionQuery.addListener === 'function') {
    reducedMotionQuery.addListener(onMotionChange);
  }

  // Dismiss touch/pinned tooltip on tap elsewhere or Escape key
  document.addEventListener('pointerdown', (e) => {
    if (pinnedBird && !e.target.closest('.sky-bird')) {
      const target = pinnedBird;
      deactivateBird(target);
      if (document.activeElement === target.el) {
        target.el.blur();
      }
    }
  });

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && activeBird) {
      const target = activeBird;
      deactivateBird(target);
      if (document.activeElement === target.el) {
        target.el.blur();
      }
    }
  });

  // Re-measure sky bounds and adapt decorative bird count on resize
  let resizeTimer = null;
  window.addEventListener('resize', () => {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(() => {
      const prevWidth = skyWidth;
      const nextMobile = window.innerWidth <= BIRD_CONFIG.mobileBreakpoint;
      measureSky();
      const margin = BIRD_CONFIG.wrapMargin;
      const oldSpan = prevWidth + margin * 2;
      const newSpan = skyWidth + margin * 2;

      if (nextMobile !== isMobile) {
        isMobile = nextMobile;
        buildDecorativeBirds();
      } else {
        decoBirds.forEach((bird) => {
          bird.x = ((bird.x + margin) / oldSpan) * newSpan - margin;
          bird.baseY = clamp(bird.yRatio * skyHeight, 32, Math.max(60, skyHeight - 40));
        });
      }
      skillBirds.forEach((bird) => {
        bird.x = ((bird.x + margin) / oldSpan) * newSpan - margin;
        bird.baseY = corridorTop + bird.bandFrac * (corridorBottom - corridorTop);
      });
      if (prefersReducedMotion) {
        layoutStillBirds();
      }
    }, 150);
  }, { passive: true });
})();

// ===== Projects showcase: filters, 3D tilt & details modal =====
(function initProjectsShowcase() {
  const workSection = document.getElementById('work');
  if (!workSection) return;

  const filterBtns = Array.from(workSection.querySelectorAll('.filter-btn'));
  const cards = Array.from(workSection.querySelectorAll('.project-card'));
  const spiderwebEl = document.getElementById('workSpiderweb');
  const modalEl = document.getElementById('projectModal');

  // Render light-opacity SVG spider webs behind the Projects section
  if (spiderwebEl) {
    const SVG_NS = 'http://www.w3.org/2000/svg';
    const buildWebSVG = (variantClass) => {
      const svg = document.createElementNS(SVG_NS, 'svg');
      svg.setAttribute('viewBox', '0 0 400 400');
      svg.setAttribute('aria-hidden', 'true');
      svg.classList.add('spiderweb-svg', variantClass);

      const cx = 200;
      const cy = 200;
      const spokes = 12;
      const rings = [32, 62, 96, 132, 166, 196];
      const dParts = [];

      // Radial anchor spokes
      for (let i = 0; i < spokes; i++) {
        const a = (i * Math.PI * 2) / spokes;
        const x2 = (cx + 198 * Math.cos(a)).toFixed(1);
        const y2 = (cy + 198 * Math.sin(a)).toFixed(1);
        dParts.push(`M${cx} ${cy}L${x2} ${y2}`);
      }

      // Concentric scalloped silk arcs between spokes
      rings.forEach((r) => {
        for (let i = 0; i < spokes; i++) {
          const a1 = (i * Math.PI * 2) / spokes;
          const a2 = ((i + 1) * Math.PI * 2) / spokes;
          const mid = (a1 + a2) / 2;
          const x1 = (cx + r * Math.cos(a1)).toFixed(1);
          const y1 = (cy + r * Math.sin(a1)).toFixed(1);
          const x2 = (cx + r * Math.cos(a2)).toFixed(1);
          const y2 = (cy + r * Math.sin(a2)).toFixed(1);
          const qx = (cx + r * 0.84 * Math.cos(mid)).toFixed(1);
          const qy = (cy + r * 0.84 * Math.sin(mid)).toFixed(1);
          dParts.push(`M${x1} ${y1}Q${qx} ${qy} ${x2} ${y2}`);
        }
      });

      const path = document.createElementNS(SVG_NS, 'path');
      path.setAttribute('d', dParts.join(''));
      path.setAttribute('fill', 'none');
      path.setAttribute('stroke', 'currentColor');
      path.setAttribute('stroke-width', '1.25');
      path.setAttribute('stroke-linecap', 'round');
      svg.appendChild(path);

      // Subtle center hub + outer dew nodes
      const hub = document.createElementNS(SVG_NS, 'circle');
      hub.setAttribute('cx', String(cx));
      hub.setAttribute('cy', String(cy));
      hub.setAttribute('r', '3.5');
      hub.setAttribute('fill', 'currentColor');
      svg.appendChild(hub);

      for (let i = 0; i < spokes; i += 2) {
        const a = (i * Math.PI * 2) / spokes;
        const dot = document.createElementNS(SVG_NS, 'circle');
        dot.setAttribute('cx', (cx + 132 * Math.cos(a)).toFixed(1));
        dot.setAttribute('cy', (cy + 132 * Math.sin(a)).toFixed(1));
        dot.setAttribute('r', '2');
        dot.setAttribute('fill', 'currentColor');
        svg.appendChild(dot);
      }

      return svg;
    };

    const buildSpider = (x, y, angleDeg, scale, hanging) => {
      const g = document.createElementNS(SVG_NS, 'g');
      g.setAttribute('transform', `translate(${x},${y}) rotate(${angleDeg}) scale(${scale})`);

      const inner = document.createElementNS(SVG_NS, 'g');
      if (hanging) {
        inner.classList.add('spiderweb-spider--hang');
        const thread = document.createElementNS(SVG_NS, 'line');
        thread.setAttribute('x1', '0');
        thread.setAttribute('y1', '-36');
        thread.setAttribute('x2', '0');
        thread.setAttribute('y2', '-4');
        thread.setAttribute('stroke', 'currentColor');
        thread.setAttribute('stroke-width', '1.1');
        inner.appendChild(thread);
      }

      const body = document.createElementNS(SVG_NS, 'g');
      const abdomen = document.createElementNS(SVG_NS, 'ellipse');
      abdomen.setAttribute('cx', '0');
      abdomen.setAttribute('cy', '5.5');
      abdomen.setAttribute('rx', '5.6');
      abdomen.setAttribute('ry', '7.4');
      abdomen.setAttribute('fill', 'currentColor');

      const head = document.createElementNS(SVG_NS, 'circle');
      head.setAttribute('cx', '0');
      head.setAttribute('cy', '-4.2');
      head.setAttribute('r', '3.9');
      head.setAttribute('fill', 'currentColor');

      const legs = document.createElementNS(SVG_NS, 'path');
      legs.setAttribute(
        'd',
        'M-3 -5 L-11 -11 L-15 -6 M3 -5 L11 -11 L15 -6 ' +
        'M-3.5 -2.5 L-13 -4 L-16 2 M3.5 -2.5 L13 -4 L16 2 ' +
        'M-3.5 0.5 L-13 3 L-15 10 M3.5 0.5 L13 3 L15 10 ' +
        'M-3 3.5 L-10 10 L-12 17 M3 3.5 L10 10 L12 17'
      );
      legs.setAttribute('fill', 'none');
      legs.setAttribute('stroke', 'currentColor');
      legs.setAttribute('stroke-width', '1.5');
      legs.setAttribute('stroke-linecap', 'round');
      legs.setAttribute('stroke-linejoin', 'round');

      body.appendChild(legs);
      body.appendChild(abdomen);
      body.appendChild(head);
      inner.appendChild(body);
      g.appendChild(inner);
      return g;
    };

    const webConfigs = [
      { cls: 'spiderweb-svg--1', spider: { x: 200, y: 342, angle: 0, scale: 1.0, hang: true } },
      { cls: 'spiderweb-svg--2', spider: { x: 248, y: 158, angle: 28, scale: 1.05, hang: false } },
      { cls: 'spiderweb-svg--3', spider: null },
      { cls: 'spiderweb-svg--4', spider: { x: 200, y: 200, angle: -22, scale: 1.05, hang: false } },
      { cls: 'spiderweb-svg--5', spider: { x: 150, y: 246, angle: 16, scale: 0.95, hang: true } },
      { cls: 'spiderweb-svg--6', spider: { x: 240, y: 225, angle: -15, scale: 1.0, hang: false } },
      { cls: 'spiderweb-svg--7', spider: null }
    ];

    webConfigs.forEach((cfg) => {
      const svg = buildWebSVG(cfg.cls);
      if (cfg.spider) {
        svg.appendChild(
          buildSpider(cfg.spider.x, cfg.spider.y, cfg.spider.angle, cfg.spider.scale, cfg.spider.hang)
        );
      }
      spiderwebEl.appendChild(svg);
    });
  }
  const modalContent = document.getElementById('projectModalContent');
  const modalCloseBtn = document.getElementById('projectModalClose');
  const reducedMotionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
  const finePointerQuery = window.matchMedia('(hover: hover) and (pointer: fine)');

  const PROJECT_DETAILS = {
    'smart-transport': {
      title: 'Smart Public Transport Platform',
      featured: true,
      category: 'Full stack',
      status: 'Live',
      statusType: 'live',
      image: 'smart-transport.png',
      imageAlt: 'Smart Public Transport Platform preview',
      thumbClass: 'thumb-2',
      overview:
        'A unified digital system for managing bus and railway operations, including live tracking, staff duties, passenger services, AI-based ETA, PNR services, SOS alerts, and role-based dashboards.',
      features: [
        'Unified Bus System and Railway System operations portal',
        'Live vehicle tracking, arrival updates, and AI-based ETA decision support',
        'Staff duty schedules, passenger services, and PNR status lookup',
        'SOS alerts and safety monitoring through role-based dashboards'
      ],
      codeUrl: 'https://github.com/sreemanikandankaruppusamy-png/startup-project',
      demoUrl: 'https://smartpublictransport.netlify.app/proj1.html'
    },
    sreegeotag: {
      title: 'SreeGeoTag',
      featured: false,
      category: 'Web App',
      status: 'In Progress',
      statusType: 'progress',
      image: 'sreegeotag.jpg',
      imageAlt: 'SreeGeoTag mobile app preview',
      thumbClass: 'thumb-1',
      overview:
        'A client-side geolocation photo-tagging web app — capture a photo and stamp it with your live location right in the browser. Built to be ad-free, zero cost, and user friendly.',
      features: [
        'In-browser Camera and Gallery capture with live GPS status indicator',
        'Real-time Latitude, Longitude, Altitude, and address geo-tag stamp',
        'Ad-free, zero-cost, privacy-friendly client-side experience',
        'Structured MySQL backend support for tagged records'
      ],
      codeUrl: 'https://github.com/sreemanikandankaruppusamy-png/SreeGeoTag',
      demoUrl: null
    },
    algoarena: {
      title: 'AlgoArena',
      featured: false,
      category: 'Game / Web App',
      status: '2nd Prize · HackXPO',
      statusType: 'live',
      image: 'algoarena.jpg',
      imageAlt: 'AlgoArena Gamified Data Structures and Algorithms Learning Platform preview',
      thumbClass: 'thumb-3',
      overview:
        'Gamified Data Structures & Algorithms Learning Platform — master data structures, defeat challenges, and learn algorithms through a 15-world, 75-level RPG adventure built for HackXPO 2026-27 (2nd Prize).',
      features: [
        '15 worlds and 75 interactive DSA challenge levels',
        'RPG adventure gameplay powered by Phaser 3, JavaScript, HTML, and CSS',
        'Hands-on learning focused on Data Structures and Algorithms',
        'Secured Second Prize at GCE Erode IT Dept HackXPO 2026-27'
      ],
      codeUrl: 'https://github.com/sreemanikandankaruppusamy-png/AlgoArenaHackExpo',
      demoUrl: 'https://algo-arenacom.vercel.app/'
    }
  };

  // ----- Project category filtering with animated transitions -----
  let filterTimer = null;

  function applyFilter(filter) {
    clearTimeout(filterTimer);
    const instant = reducedMotionQuery.matches;

    filterBtns.forEach((btn) => {
      const active = btn.dataset.filter === filter;
      btn.classList.toggle('is-active', active);
      btn.setAttribute('aria-selected', String(active));
    });

    const matchesFilter = (card) => {
      if (filter === 'all') return true;
      const cats = (card.dataset.category || '').split(/\s+/).filter(Boolean);
      return cats.includes(filter);
    };

    if (instant) {
      cards.forEach((card) => {
        const show = matchesFilter(card);
        card.classList.remove('is-filtering-out');
        card.classList.toggle('is-hidden-card', !show);
        if (show) card.classList.add('in-view');
      });
      return;
    }

    cards.forEach((card) => {
      card.classList.add('is-filtering-out');
    });

    filterTimer = setTimeout(() => {
      cards.forEach((card) => {
        const show = matchesFilter(card);
        card.classList.toggle('is-hidden-card', !show);
        if (show) {
          card.classList.add('in-view');
        }
      });

      requestAnimationFrame(() => {
        cards.forEach((card) => {
          if (!card.classList.contains('is-hidden-card')) {
            card.classList.remove('is-filtering-out');
          }
        });
      });
    }, 180);
  }

  filterBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      applyFilter(btn.dataset.filter || 'all');
    });
  });

  // ----- Subtle 3D tilt on desktop hover -----
  cards.forEach((card) => {
    card.addEventListener('pointermove', (e) => {
      if (reducedMotionQuery.matches || !finePointerQuery.matches || e.pointerType !== 'mouse') {
        return;
      }
      const rect = card.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      const nx = (e.clientX - rect.left) / rect.width - 0.5;
      const ny = (e.clientY - rect.top) / rect.height - 0.5;
      card.classList.add('is-tilting');
      card.style.setProperty('--tilt-x', `${(-ny * 5.5).toFixed(2)}deg`);
      card.style.setProperty('--tilt-y', `${(nx * 5.5).toFixed(2)}deg`);
    });

    card.addEventListener('pointerleave', () => {
      card.classList.remove('is-tilting');
      card.style.setProperty('--tilt-x', '0deg');
      card.style.setProperty('--tilt-y', '0deg');
    });
  });

  // ----- Project Details Modal -----
  let lastTriggerBtn = null;

  function openProjectModal(projectId, triggerBtn) {
    const data = PROJECT_DETAILS[projectId];
    if (!data || !modalEl || !modalContent) return;

    lastTriggerBtn = triggerBtn || null;
    modalContent.innerHTML = '';

    // Hero / preview header
    const hero = document.createElement('div');
    hero.className = `modal-hero ${data.thumbClass}`;
    if (data.image) {
      const img = document.createElement('img');
      img.src = data.image;
      img.alt = data.imageAlt;
      hero.appendChild(img);
    } else {
      const placeholder = document.createElement('div');
      placeholder.className = 'thumb-placeholder';
      placeholder.innerHTML =
        '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true"><polyline points="4 17 10 11 4 5"/><line x1="12" y1="19" x2="20" y2="19"/></svg><span>C Utility · In Planning</span>';
      hero.appendChild(placeholder);
    }

    const body = document.createElement('div');
    body.className = 'modal-body';

    // Badges
    const badges = document.createElement('div');
    badges.className = 'modal-badges';
    if (data.featured) {
      const feat = document.createElement('span');
      feat.className = 'project-badge project-badge--category';
      feat.textContent = '★ Featured Project';
      badges.appendChild(feat);
    }
    const catBadge = document.createElement('span');
    catBadge.className = 'project-badge project-badge--category';
    catBadge.textContent = data.category;
    const statusBadge = document.createElement('span');
    statusBadge.className = `project-badge ${data.statusType === 'live' ? 'project-badge--live' : 'project-badge--progress'}`;
    statusBadge.innerHTML = `<span class="status-dot" aria-hidden="true"></span>${data.status}`;
    badges.appendChild(catBadge);
    badges.appendChild(statusBadge);

    const title = document.createElement('h3');
    title.id = 'projectModalTitle';
    title.textContent = data.title;

    const overviewTitle = document.createElement('p');
    overviewTitle.className = 'modal-section-title';
    overviewTitle.textContent = 'Overview';

    const overview = document.createElement('p');
    overview.className = 'modal-overview';
    overview.textContent = data.overview;

    const featTitle = document.createElement('p');
    featTitle.className = 'modal-section-title';
    featTitle.textContent = 'Key Highlights';

    const featList = document.createElement('ul');
    featList.className = 'modal-features';
    data.features.forEach((item) => {
      const li = document.createElement('li');
      li.textContent = item;
      featList.appendChild(li);
    });

    const techTitle = document.createElement('p');
    techTitle.className = 'modal-section-title';
    techTitle.textContent = 'Technologies';

    const sourceCard = workSection.querySelector(`.project-card[data-project-id="${projectId}"]`);
    const sourceTags = sourceCard ? sourceCard.querySelector('.tag-row') : null;
    const techRow = sourceTags ? sourceTags.cloneNode(true) : document.createElement('div');

    const actions = document.createElement('div');
    actions.className = 'modal-actions';

    if (data.codeUrl) {
      const codeLink = document.createElement('a');
      codeLink.href = data.codeUrl;
      codeLink.target = '_blank';
      codeLink.rel = 'noopener noreferrer';
      codeLink.className = 'project-btn project-btn-code';
      codeLink.innerHTML =
        '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M12 .5A12 12 0 0 0 8.2 23.9c.6.1.8-.3.8-.6v-2.1c-3.3.7-4-1.4-4-1.4-.6-1.4-1.4-1.8-1.4-1.8-1.1-.8.1-.8.1-.8 1.2.1 1.9 1.3 1.9 1.3 1.1 1.9 2.9 1.3 3.5 1 .1-.8.4-1.3.8-1.6-2.6-.3-5.4-1.3-5.4-5.9 0-1.3.5-2.4 1.2-3.2-.1-.3-.5-1.6.1-3.2 0 0 1-.3 3.3 1.2a11.5 11.5 0 0 1 6 0C17.9 4.3 18.9 4.6 18.9 4.6c.6 1.6.2 2.9.1 3.2.8.8 1.2 1.9 1.2 3.2 0 4.6-2.8 5.6-5.4 5.9.4.4.8 1.1.8 2.2v3.2c0 .3.2.7.8.6A12 12 0 0 0 12 .5Z"/></svg>GitHub Code';
      actions.appendChild(codeLink);
    }

    if (data.demoUrl) {
      const demoLink = document.createElement('a');
      demoLink.href = data.demoUrl;
      demoLink.target = '_blank';
      demoLink.rel = 'noopener noreferrer';
      demoLink.className = 'project-btn project-btn-demo';
      demoLink.innerHTML =
        '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/><polyline points="15 3 21 3 21 9"/><line x1="10" y1="14" x2="21" y2="3"/></svg>Live Demo';
      actions.appendChild(demoLink);
    } else {
      const soonBadge = document.createElement('span');
      soonBadge.className = 'project-btn project-btn-demo is-disabled';
      soonBadge.setAttribute('aria-disabled', 'true');
      soonBadge.textContent = 'Live Demo Coming Soon';
      actions.appendChild(soonBadge);
    }

    body.appendChild(badges);
    body.appendChild(title);
    body.appendChild(overviewTitle);
    body.appendChild(overview);
    body.appendChild(featTitle);
    body.appendChild(featList);
    body.appendChild(techTitle);
    body.appendChild(techRow);
    body.appendChild(actions);

    modalContent.appendChild(hero);
    modalContent.appendChild(body);

    modalEl.hidden = false;
    document.body.style.overflow = 'hidden';
    if (modalCloseBtn) {
      modalCloseBtn.focus();
    }
  }

  function closeProjectModal() {
    if (!modalEl || modalEl.hidden) return;
    modalEl.hidden = true;
    document.body.style.overflow = '';
    if (lastTriggerBtn && typeof lastTriggerBtn.focus === 'function') {
      lastTriggerBtn.focus();
    }
    lastTriggerBtn = null;
  }

  workSection.querySelectorAll('[data-project-open]').forEach((btn) => {
    btn.addEventListener('click', () => {
      openProjectModal(btn.dataset.projectOpen, btn);
    });
  });

  if (modalEl) {
    modalEl.querySelectorAll('[data-modal-close]').forEach((el) => {
      el.addEventListener('click', closeProjectModal);
    });
  }

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && modalEl && !modalEl.hidden) {
      closeProjectModal();
    }
  });
})();

// ===== Events section subtle winning-theme background motifs =====
(function initEventsAwards() {
  const container = document.getElementById('eventsBgAwards');
  if (!container) return;

  const AWARD_ICONS = {
    trophy:
      '<svg viewBox="0 0 64 64" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
      '<path d="M18 12h28v14c0 8.5-6.3 15-14 15s-14-6.5-14-15V12z"/>' +
      '<path d="M18 16h-7c0 8 3 13 7 14"/><path d="M46 16h7c0 8-3 13-7 14"/>' +
      '<path d="M32 41v10"/><path d="M22 54h20"/><path d="M24 51h16"/>' +
      '<path d="M32 19l2 4.2 4.6.6-3.3 3.2.8 4.6-4.1-2.2-4.1 2.2.8-4.6-3.3-3.2 4.6-.6z"/>' +
      '</svg>',
    medal:
      '<svg viewBox="0 0 64 64" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
      '<path d="M20 8l8 16h8L44 8"/><path d="M28 8l4 10 4-10"/>' +
      '<circle cx="32" cy="39" r="15"/><circle cx="32" cy="39" r="11"/>' +
      '<path d="M32 31l2.2 4.5 5 .7-3.6 3.5.9 5-4.5-2.4-4.5 2.4.9-5-3.6-3.5 5-.7z"/>' +
      '</svg>',
    popper:
      '<svg viewBox="0 0 64 64" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
      '<path d="M12 52L24 24l16 16-28 12z"/><path d="M20 34l10 10"/><path d="M16 43l6 6"/>' +
      '<path d="M36 18l3-6"/><path d="M44 24l7-3"/><path d="M46 34l6 2"/>' +
      '<circle cx="46" cy="14" r="2"/><circle cx="53" cy="26" r="1.8"/><path d="M32 12l2 4 4 .5-3 2.8.7 4-3.7-2-3.7 2 .7-4-3-2.8 4-.5z"/>' +
      '</svg>',
    crown:
      '<svg viewBox="0 0 64 64" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
      '<path d="M10 46L14 20l11 11 7-15 7 15 11-11 4 26H10z"/><path d="M12 52h40"/>' +
      '<circle cx="14" cy="17" r="2.2"/><circle cx="32" cy="13" r="2.4"/><circle cx="50" cy="17" r="2.2"/>' +
      '</svg>',
    rosette:
      '<svg viewBox="0 0 64 64" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
      '<circle cx="32" cy="26" r="14"/><circle cx="32" cy="26" r="9"/>' +
      '<path d="M24 38l-4 18 12-6 12 6-4-18"/>' +
      '<path d="M32 20l1.6 3.4 3.7.5-2.7 2.6.6 3.7-3.2-1.7-3.2 1.7.6-3.7-2.7-2.6 3.7-.5z"/>' +
      '</svg>'
  };

  const slots = [
    { type: 'trophy', cls: 'award-motif--1' },
    { type: 'popper', cls: 'award-motif--2' },
    { type: 'medal', cls: 'award-motif--3' },
    { type: 'crown', cls: 'award-motif--4' },
    { type: 'popper', cls: 'award-motif--5' },
    { type: 'rosette', cls: 'award-motif--6' },
    { type: 'medal', cls: 'award-motif--7' },
    { type: 'trophy', cls: 'award-motif--8' }
  ];

  slots.forEach((slot) => {
    const wrap = document.createElement('div');
    wrap.className = `award-motif ${slot.cls}`;
    wrap.innerHTML = AWARD_ICONS[slot.type] || '';
    container.appendChild(wrap);
  });
})();

// ===== Timeline / Journey background patterns =====
(function initTimelinePatterns() {
  const container = document.getElementById('timelineBgPatterns');
  if (!container) return;

  const MOTIFS = {
    college:
      '<svg viewBox="0 0 160 140" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
      '<path d="M80 10v20"/><path d="M80 10l18 5-18 6z" fill="var(--motif-fill)"/>' +
      '<path d="M40 52L80 30l40 22" fill="var(--motif-fill)"/><path d="M46 52v58h68V52"/>' +
      '<rect x="114" y="64" width="32" height="46" fill="var(--motif-fill)" fill-opacity="0.35"/>' +
      '<circle cx="80" cy="48" r="6" fill="var(--surface)"/><path d="M80 45v3l2 1"/>' +
      '<rect x="54" y="60" width="9" height="10"/><rect x="69" y="60" width="9" height="10"/><rect x="84" y="60" width="9" height="10"/><rect x="99" y="60" width="9" height="10"/>' +
      '<rect x="54" y="76" width="9" height="10"/><rect x="69" y="76" width="9" height="10"/><rect x="84" y="76" width="9" height="10"/><rect x="99" y="76" width="9" height="10"/>' +
      '<path d="M68 110V92h24v18"/><path d="M32 110h120"/><path d="M58 116h44"/>' +
      '</svg>',
    cap:
      '<svg viewBox="0 0 120 100" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
      '<path d="M12 42L60 22l48 20-48 20-48-20z" fill="var(--motif-fill)"/>' +
      '<path d="M30 50v22c14 10 46 10 60 0V50" fill="var(--motif-fill)" fill-opacity="0.7"/>' +
      '<path d="M60 42l32 10v18"/><path d="M88 70h8l-2 14h-4z" fill="var(--motif-fill)"/>' +
      '<path d="M98 18l2.5 5 5.5.8-4 3.8 1 5.4-5-2.6-5 2.6 1-5.4-4-3.8 5.5-.8z" fill="var(--motif-fill)"/>' +
      '</svg>',
    notes:
      '<svg viewBox="0 0 110 110" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
      '<path d="M22 34c18-8 38-8 56 0l12 46c-18-8-38-8-56 0z" fill="var(--motif-fill)"/>' +
      '<path d="M40 50h22M43 60h22M46 70h18"/>' +
      '<path d="M50 14c-7 0-12 5-12 12 0 9 12 20 12 20s12-11 12-20c0-7-5-12-12-12z" fill="var(--surface)"/>' +
      '<circle cx="50" cy="26" r="4"/>' +
      '</svg>',
    trophy:
      '<svg viewBox="0 0 96 96" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
      '<path d="M28 20h40v20c0 12-9 21-20 21s-20-9-20-21V20z" fill="var(--motif-fill)" fill-opacity="0.6"/>' +
      '<path d="M28 26h-10c0 11 4 17 10 19"/><path d="M68 26h10c0 11-4 17-10 19"/>' +
      '<path d="M48 61v14"/><path d="M34 80h28"/><rect x="38" y="74" width="20" height="6" fill="var(--motif-fill)"/>' +
      '</svg>',
    tree:
      '<svg viewBox="0 0 70 90" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
      '<path d="M35 12c14 14 20 28 16 40-3 9-10 12-16 12s-13-3-16-12c-4-12 2-26 16-40z" fill="var(--motif-fill)"/>' +
      '<path d="M35 34v46"/><path d="M35 50l-8-8M35 44l8-7"/>' +
      '</svg>',
    cloud:
      '<svg viewBox="0 0 96 52" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
      '<path d="M16 40h62a11 11 0 0 0 2-21.8A16 16 0 0 0 49 14a14 14 0 0 0-23 8A10 10 0 0 0 16 40z"/>' +
      '</svg>',
    pin:
      '<svg viewBox="0 0 48 58" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
      '<path d="M24 6C14 6 6 14 6 24c0 13 18 28 18 28s18-15 18-28c0-10-8-18-18-18z" fill="var(--motif-fill)"/>' +
      '<circle cx="24" cy="24" r="6" fill="var(--surface)"/>' +
      '</svg>'
  };

  const placements = [
    { type: 'college', cls: 'timeline-motif--college' },
    { type: 'cap', cls: 'timeline-motif--cap' },
    { type: 'cloud', cls: 'timeline-motif--cloud-l' },
    { type: 'cloud', cls: 'timeline-motif--cloud-r' },
    { type: 'notes', cls: 'timeline-motif--notes' },
    { type: 'trophy', cls: 'timeline-motif--trophy' },
    { type: 'tree', cls: 'timeline-motif--tree-1' },
    { type: 'tree', cls: 'timeline-motif--tree-2' },
    { type: 'pin', cls: 'timeline-motif--pin' }
  ];

  placements.forEach((p) => {
    const el = document.createElement('div');
    el.className = `timeline-motif ${p.cls}`;
    el.innerHTML = MOTIFS[p.type] || '';
    container.appendChild(el);
  });
})();

/* ============ Contact Section Background Motifs ============ */
(function initContactPatterns() {
  const container = document.getElementById('contactBgIcons');
  if (!container) return;

  const MOTIFS = {
    envelope: `<svg viewBox="0 0 64 64" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
      <path d="M10 26L32 10L54 26V50C54 52 52 54 50 54H14C12 54 10 52 10 50V26Z" fill="var(--motif-fill)"/>
      <rect x="18" y="14" width="28" height="24" rx="2" fill="var(--surface)" opacity="0.65"/>
      <path d="M10 26L32 41L54 26"/>
      <path d="M11 53L25 37M53 53L39 37"/>
    </svg>`,
    faq: `<svg viewBox="0 0 64 64" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
      <path d="M12 14H52C55 14 57 16 57 19V40C57 43 55 45 52 45H31L21 54V45H12C9 45 7 43 7 40V19C7 16 9 14 12 14Z" fill="var(--motif-fill)"/>
      <text x="32" y="34" text-anchor="middle" fill="currentColor" stroke="none" font-family="sans-serif" font-size="14" font-weight="800" letter-spacing="0.06em">FAQ</text>
    </svg>`,
    chatLines: `<svg viewBox="0 0 64 64" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
      <path d="M12 14H52C55 14 57 16 57 19V40C57 43 55 45 52 45H29L19 54V45H12C9 45 7 43 7 40V19C7 16 9 14 12 14Z" fill="var(--motif-fill)"/>
      <path d="M18 25H46M18 32H46M18 39H34"/>
    </svg>`,
    smartphone: `<svg viewBox="0 0 64 64" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
      <rect x="18" y="8" width="28" height="48" rx="5" fill="var(--motif-fill)"/>
      <rect x="22" y="14" width="20" height="36" rx="2" fill="var(--surface)" opacity="0.55"/>
      <circle cx="32" cy="32" r="8" fill="var(--motif-fill)"/>
      <path d="M29 28.5C29 33 31 35 35.5 35" stroke-width="2.2"/>
    </svg>`,
    headset: `<svg viewBox="0 0 64 64" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
      <path d="M14 34V30C14 20 22 12 32 12C42 12 50 20 50 30V34"/>
      <rect x="10" y="30" width="8" height="15" rx="4" fill="var(--motif-fill)"/>
      <rect x="46" y="30" width="8" height="15" rx="4" fill="var(--motif-fill)"/>
      <path d="M50 45C50 51 45 54 36 54H32"/>
      <rect x="28" y="51.5" width="7" height="4.5" rx="2" fill="var(--motif-fill)"/>
    </svg>`,
    phoneCircle: `<svg viewBox="0 0 64 64" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
      <circle cx="32" cy="32" r="24" fill="var(--motif-fill)"/>
      <path d="M23 22C23 35 29 41 42 41L45 36L39 33L36.5 35.5C32.5 33.5 30.5 31.5 28.5 27.5L31 25L28 19L23 22Z" fill="var(--surface)" opacity="0.8"/>
    </svg>`,
    globe: `<svg viewBox="0 0 64 64" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
      <circle cx="32" cy="32" r="23" fill="var(--motif-fill)"/>
      <ellipse cx="32" cy="32" rx="11" ry="23"/>
      <path d="M9 32H55M13 21H51M13 43H51M32 9V55"/>
    </svg>`,
    mapPin: `<svg viewBox="0 0 64 64" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
      <path d="M8 26L22 21L42 27L56 22V50L42 55L22 49L8 54V26Z" fill="var(--motif-fill)"/>
      <path d="M22 21V49M42 27V55"/>
      <path d="M32 10C26.5 10 22 14.4 22 19.8C22 27.5 32 37 32 37C32 37 42 27.5 42 19.8C42 14.4 37.5 10 32 10Z" fill="var(--surface)" opacity="0.85"/>
      <circle cx="32" cy="19.5" r="3.5" fill="currentColor"/>
    </svg>`,
    clipboard: `<svg viewBox="0 0 64 64" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
      <rect x="14" y="13" width="30" height="42" rx="4" fill="var(--motif-fill)"/>
      <rect x="23" y="9" width="12" height="7" rx="2" fill="var(--surface)"/>
      <rect x="19" y="19" width="20" height="30" rx="1.5" fill="var(--surface)" opacity="0.7"/>
      <path d="M40 48L53 33L57 37L44 52L38 54L40 48Z" fill="var(--motif-fill)"/>
    </svg>`,
    info: `<svg viewBox="0 0 64 64" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
      <circle cx="32" cy="32" r="23" fill="var(--motif-fill)"/>
      <circle cx="32" cy="21" r="3" fill="currentColor" stroke="none"/>
      <path d="M32 29V45" stroke-width="4.2"/>
    </svg>`,
    building: `<svg viewBox="0 0 64 64" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
      <rect x="22" y="14" width="24" height="40" rx="2" fill="var(--motif-fill)"/>
      <rect x="11" y="26" width="11" height="28" rx="1.5" fill="var(--motif-fill)"/>
      <path d="M27 21H31M37 21H41M27 29H31M37 29H41M27 37H31M37 37H41M15 33H18M15 41H18"/>
      <rect x="30" y="44" width="8" height="10" fill="var(--surface)" opacity="0.75"/>
      <circle cx="51" cy="46" r="5" fill="var(--motif-fill)"/>
      <path d="M51 51V54M8 54H56"/>
    </svg>`,
    sync: `<svg viewBox="0 0 64 64" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
      <path d="M14 27A19 19 0 0 1 48 21"/>
      <path d="M43 22H50V15"/>
      <path d="M50 37A19 19 0 0 1 16 43"/>
      <path d="M21 42H14V49"/>
    </svg>`
  };

  const placements = [
    { type: 'envelope', cls: 'contact-motif--1' },
    { type: 'faq', cls: 'contact-motif--2' },
    { type: 'smartphone', cls: 'contact-motif--3' },
    { type: 'info', cls: 'contact-motif--4' },
    { type: 'headset', cls: 'contact-motif--5' },
    { type: 'mapPin', cls: 'contact-motif--6' },
    { type: 'phoneCircle', cls: 'contact-motif--7' },
    { type: 'clipboard', cls: 'contact-motif--8' },
    { type: 'chatLines', cls: 'contact-motif--9' },
    { type: 'sync', cls: 'contact-motif--10' },
    { type: 'globe', cls: 'contact-motif--11' },
    { type: 'building', cls: 'contact-motif--12' }
  ];

  placements.forEach((p) => {
    const el = document.createElement('div');
    el.className = `contact-motif ${p.cls}`;
    el.innerHTML = MOTIFS[p.type] || '';
    container.appendChild(el);
  });
})();

/* ============ Hero Background Tech Stacks (AI, Domains, Basics) ============ */
(function initHeroTechStacks() {
  const container = document.getElementById('heroBgStacks');
  if (!container) return;

  const ICONS = {
    ai: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 2a4 4 0 0 1 4 4v2a4 4 0 0 1-8 0V6a4 4 0 0 1 4-4Z"/><path d="M5 10a7 7 0 0 0 14 0"/><path d="M12 17v5M8 22h8"/></svg>',
    spark: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m12 3 2.4 5.6L20 11l-5.6 2.4L12 19l-2.4-5.6L4 11l5.6-2.4Z"/></svg>',
    code: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="16 18 22 12 16 6"/><polyline points="8 6 2 12 8 18"/></svg>',
    layers: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polygon points="12 2 2 7 12 12 22 7 12 2"/><polyline points="2 17 12 22 22 17"/><polyline points="2 12 12 17 22 12"/></svg>',
    terminal: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="4 17 10 11 4 5"/><line x1="12" y1="19" x2="20" y2="19"/></svg>',
    db: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><ellipse cx="12" cy="5" rx="9" ry="3"/><path d="M3 5v14c0 1.66 4 3 9 3s9-1.34 9-3V5"/><path d="M3 12c0 1.66 4 3 9 3s9-1.34 9-3"/></svg>'
  };

  const stacks = [
    { name: 'Python', tag: 'AI', group: 'ai', icon: ICONS.ai, cls: 'hero-stack--1' },
    { name: 'LLMs & GenAI', tag: 'AI', group: 'ai', icon: ICONS.spark, cls: 'hero-stack--2' },
    { name: 'PyTorch', tag: 'ML', group: 'ai', icon: ICONS.ai, cls: 'hero-stack--3' },
    { name: 'Prompt Eng.', tag: 'AI', group: 'ai', icon: ICONS.spark, cls: 'hero-stack--4' },
    { name: 'React & TS', tag: 'Web', group: 'domain', icon: ICONS.code, cls: 'hero-stack--5' },
    { name: 'Node & Express', tag: 'API', group: 'domain', icon: ICONS.layers, cls: 'hero-stack--6' },
    { name: 'Scikit-Learn', tag: 'ML', group: 'ai', icon: ICONS.spark, cls: 'hero-stack--7' },
    { name: 'OpenCV', tag: 'Vision', group: 'ai', icon: ICONS.ai, cls: 'hero-stack--8' },
    { name: 'HTML & CSS', tag: 'Core', group: 'core', icon: ICONS.code, cls: 'hero-stack--9' },
    { name: 'C / DSA', tag: 'Base', group: 'core', icon: ICONS.terminal, cls: 'hero-stack--10' },
    { name: 'React Native', tag: 'App', group: 'domain', icon: ICONS.layers, cls: 'hero-stack--11' },
    { name: 'MongoDB & SQL', tag: 'Data', group: 'domain', icon: ICONS.db, cls: 'hero-stack--12' },
    { name: 'Git & GitHub', tag: 'Core', group: 'core', icon: ICONS.terminal, cls: 'hero-stack--13' },
    { name: 'JavaScript', tag: 'Base', group: 'core', icon: ICONS.code, cls: 'hero-stack--14' }
  ];

  stacks.forEach((s) => {
    const chip = document.createElement('div');
    chip.className = `hero-stack-chip hero-stack-chip--${s.group} ${s.cls}`;
    chip.innerHTML = `${s.icon}<span>${s.name}</span><span class="hero-stack-tag">${s.tag}</span>`;
    container.appendChild(chip);
  });
})();
