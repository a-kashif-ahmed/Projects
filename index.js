(() => {
  'use strict';

  const $ = (s, c = document) => c.querySelector(s);
  const $$ = (s, c = document) => [...c.querySelectorAll(s)];
  const root = document.documentElement;
  const header = $('#site-header');
  const menuToggle = $('.menu-toggle');
  const nav = $('#site-nav');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const finePointer = matchMedia('(hover: hover) and (pointer: fine)').matches;

  // Split the hero headline into words so it can rise in line by line.
  const h1 = $('.hero h1');
  if (h1 && !reduced) {
    let i = 0;
    const split = node => [...node.childNodes].forEach(child => {
      if (child.nodeType === 3) {
        const frag = document.createDocumentFragment();
        child.textContent.split(/(\s+)/).forEach(part => {
          if (!part.trim()) return frag.append(part);
          const w = document.createElement('span');
          const inner = document.createElement('span');
          w.className = 'w'; inner.className = 'wi';
          inner.style.setProperty('--i', i++);
          inner.textContent = part;
          w.append(inner); frag.append(w);
        });
        child.replaceWith(frag);
      } else split(child);
    });
    split(h1);
  }
  // Preloader: waits for load and fonts (min 0.9s, max 6s), then reveals the hero
const loader = $('#preloader');
const startPage = () => {
  root.classList.remove('is-loading');
  requestAnimationFrame(() => root.classList.add('is-ready'));
};
if (!loader) startPage();
else {
  const t0 = performance.now();
  let done = false;
  loader.style.setProperty('--p', .5);
  const finish = () => {
    if (done) return;
    done = true;
    loader.style.setProperty('--p', 1);
    setTimeout(() => {
      loader.classList.add('is-exiting');
      startPage();
      setTimeout(() => loader.remove(), 1000);
    }, reduced ? 0 : Math.max(0, 900 - (performance.now() - t0)));
  };
  const loaded = document.readyState === 'complete' ? Promise.resolve() : new Promise(r => addEventListener('load', r, { once: true }));
  Promise.all([loaded, document.fonts ? document.fonts.ready : 0]).then(finish);
  setTimeout(finish, 6000);
}

  // Header: solid after scrolling, hides on the way down, returns on the way up.
  let lastY = scrollY;
  const onScroll = () => {
    const y = scrollY;
    header.classList.toggle('scrolled', y > 12);
    const menuOpen = nav.classList.contains('is-open');
    header.classList.toggle('is-hidden', y > lastY + 4 && y > 240 && !menuOpen && !header.matches(':focus-within'));
    if (y < lastY - 4 || y < 240) header.classList.remove('is-hidden');
    lastY = y;
  };
  onScroll();
  addEventListener('scroll', onScroll, { passive: true });

  // Mobile navigation
  const closeMenu = () => {
    nav.classList.remove('is-open');
    menuToggle.setAttribute('aria-expanded', 'false');
    menuToggle.setAttribute('aria-label', 'Open navigation');
  };
  menuToggle.addEventListener('click', () => {
    const open = nav.classList.toggle('is-open');
    menuToggle.setAttribute('aria-expanded', String(open));
    menuToggle.setAttribute('aria-label', open ? 'Close navigation' : 'Open navigation');
  });
  $$('.site-nav a[href^="#"]').forEach(a => a.addEventListener('click', closeMenu));
  addEventListener('keydown', e => { if (e.key === 'Escape') closeMenu(); });

  // Sliding indicator under the active link
  const indicator = document.createElement('span');
  indicator.className = 'nav-indicator';
  indicator.setAttribute('aria-hidden', 'true');
  nav.append(indicator);
  const moveIndicator = () => {
    const a = $('.site-nav a.active');
    if (!a) { indicator.style.width = '0'; return; }
    indicator.style.width = a.offsetWidth + 'px';
    indicator.style.transform = `translateX(${a.offsetLeft}px)`;
  };
  addEventListener('resize', moveIndicator);

  // Active section tracking
  const links = $$('.site-nav a[href^="#"]');
  if ('IntersectionObserver' in window) {
    const spy = new IntersectionObserver(entries => entries.forEach(en => {
      if (!en.isIntersecting) return;
      links.forEach(l => l.classList.toggle('active', l.getAttribute('href') === `#${en.target.id}`));
      moveIndicator();
    }), { rootMargin: '-35% 0px -55% 0px' });
    $$('main section[id]').forEach(s => spy.observe(s));
  }

  // Scroll reveal with per-grid stagger
  $$('.projects-grid .project-card, .skills-grid .skill-group, .cert-grid .certificate-card').forEach((el, i) => {
    el.style.setProperty('--i', i % 3);
  });
  const items = $$('.reveal');
  const show = el => {
    el.classList.add('visible');
    setTimeout(() => el.classList.remove('reveal'), 1500); // restore normal hover timing
  };
  if (reduced || !('IntersectionObserver' in window)) items.forEach(show);
  else {
    const io = new IntersectionObserver(entries => entries.forEach(en => {
      if (en.isIntersecting) { show(en.target); io.unobserve(en.target); }
    }), { threshold: .12, rootMargin: '0px 0px -40px 0px' });
    items.forEach(el => io.observe(el));
  }

  // Project filter
  const grid = $('.projects-grid');
  const cards = $$('.project-card');
  const count = $('.filter-count');
  const buttons = $$('.filter-button');
  buttons.forEach(btn => btn.addEventListener('click', () => {
    const f = btn.dataset.filter;
    buttons.forEach(b => {
      b.classList.toggle('is-active', b === btn);
      b.setAttribute('aria-pressed', String(b === btn));
    });
    grid.classList.toggle('is-filtered', f !== 'all');
    let n = 0;
    cards.forEach(card => {
      const match = f === 'all' || card.dataset.category === f;
      card.classList.remove('filter-enter');
      card.classList.toggle('filter-hidden', !match);
      card.setAttribute('aria-hidden', String(!match));
      if (match) {
        n++;
        if (!reduced) { void card.offsetWidth; card.classList.add('filter-enter'); }
      }
    });
    if (count) count.textContent = `Showing ${n} of ${cards.length}`;
  }));

  // Cursor-aware spotlight on project cards
  cards.forEach(card => card.addEventListener('pointermove', e => {
    const r = card.getBoundingClientRect();
    card.style.setProperty('--mx', `${e.clientX - r.left}px`);
    card.style.setProperty('--my', `${e.clientY - r.top}px`);
    card.style.setProperty('--px', ((e.clientX - r.left) / r.width - .5).toFixed(3));
    card.style.setProperty('--py', ((e.clientY - r.top) / r.height - .5).toFixed(3));
  }));

  if (finePointer && !reduced) {
    // 3D tilt on selected cards only (featured project and the ML project)
    $$('.project-card').forEach(card => {
      card.addEventListener('pointermove', e => {
        const r = card.getBoundingClientRect();
        const x = (e.clientX - r.left) / r.width - .5;
        const y = (e.clientY - r.top) / r.height - .5;
        card.style.transform = `perspective(1100px) rotateX(${(-y * 7).toFixed(2)}deg) rotateY(${(x * 8).toFixed(2)}deg) translateY(-6px)`;
      });
      card.addEventListener('pointerleave', () => { card.style.transform = ''; card.style.setProperty('--px', 0); card.style.setProperty('--py', 0); });
    });

    // Magnetic primary buttons
    $$('.button-primary:not(.nav-resume), .hero-actions .button-secondary').forEach(btn => {
      btn.addEventListener('pointermove', e => {
        const r = btn.getBoundingClientRect();
        btn.style.transform = `translate(${((e.clientX - r.left) / r.width - .5) * 10}px, ${((e.clientY - r.top) / r.height - .5) * 8}px)`;
      });
      btn.addEventListener('pointerleave', () => { btn.style.transform = ''; });
    });
  }

  // Parallax on the hero portrait and ring
  const para = $$('[data-parallax]');
  if (!reduced && para.length) {
    let tick = false;
    addEventListener('scroll', () => {
      if (tick) return;
      tick = true;
      requestAnimationFrame(() => {
        if (scrollY < innerHeight * 1.2) {
          para.forEach(el => { el.style.transform = `translateY(${scrollY * parseFloat(el.dataset.parallax)}px)`; });
        }
        tick = false;
      });
    }, { passive: true });
  }

  // Count-up for the numbers in the about section
  $$('[data-count]').forEach(el => {
    const end = +el.dataset.count;
    if (reduced || !('IntersectionObserver' in window)) return;
    el.textContent = '0';
    const io = new IntersectionObserver(([en]) => {
      if (!en.isIntersecting) return;
      io.disconnect();
      const t0 = performance.now();
      const step = t => {
        const p = Math.min((t - t0) / 1100, 1);
        el.textContent = Math.round(end * (1 - Math.pow(1 - p, 3)));
        if (p < 1) requestAnimationFrame(step);
      };
      requestAnimationFrame(step);
    });
    io.observe(el);
  });

  // Scroll progress bar in the header
  if (!reduced) {
    const bar = document.createElement('div');
    bar.className = 'scroll-progress';
    bar.setAttribute('aria-hidden', 'true');
    header.append(bar);
    const update = () => {
      const max = root.scrollHeight - innerHeight;
      bar.style.width = (max > 0 ? scrollY / max * 100 : 0) + '%';
    };
    update();
    addEventListener('scroll', update, { passive: true });
    addEventListener('resize', update);
  }

  // Hero gyroscope follows the pointer
  const scene = $('.hero-visual');
  if (scene && finePointer && !reduced) {
    addEventListener('pointermove', e => {
      if (scrollY > innerHeight) return;
      scene.style.setProperty('--ry', ((e.clientX / innerWidth - .5) * 18).toFixed(2) + 'deg');
      scene.style.setProperty('--rx', ((.5 - e.clientY / innerHeight) * 12).toFixed(2) + 'deg');
    }, { passive: true });
  }

  // Starfield: three sparse layers that drift at different speeds
  if (!reduced) {
    const sky = document.createElement('div');
    sky.className = 'stars';
    sky.setAttribute('aria-hidden', 'true');
    const span = innerHeight + 1000;
    const layers = [[44, 1, .02], [26, 1.5, .05], [12, 2, .09]].map(([n, size, rate]) => {
      const el = document.createElement('i');
      el.style.width = el.style.height = size + 'px';
      el.style.boxShadow = Array.from({ length: n }, () =>
        `${(Math.random() * 100).toFixed(1)}vw ${Math.floor(Math.random() * span)}px 0 0 rgba(201,205,211,${(.25 + Math.random() * .5).toFixed(2)})`).join(',');
      sky.append(el);
      return [el, rate];
    });
    document.body.prepend(sky);
    let busy = false;
    addEventListener('scroll', () => {
      if (busy) return;
      busy = true;
      requestAnimationFrame(() => {
        layers.forEach(([el, rate]) => { el.style.transform = `translate3d(0,${-scrollY * rate}px,0)`; });
        busy = false;
      });
    }, { passive: true });
  }

  // Skills sphere: built from the skill cards, so the content lives in one place.
  const sphere = $('.skill-sphere');
  if (sphere) {
    // Logos live in Resources/. Skills without a logo file stay on the cards below
    // and are left off the sphere (set SHOW_TEXT_TILES to true to show them as text).
    const LOGO_FILES = {
      'C': 'Resources/c.svg', 'Python': 'Resources/python.svg', 'Java': 'Resources/java2.png',
      'HTML': 'Resources/html5.svg', 'CSS': 'Resources/css.svg', 'JavaScript': 'Resources/javascript.svg',
      'Node.js': 'Resources/nodedotjs.svg', 'Express': 'Resources/express.svg', 'NGINX': 'Resources/nginx.svg',
      'React': 'Resources/react.svg', 'Next.js': 'Resources/nextdotjs.svg', 'MySQL': 'Resources/mysql.svg',
      'MongoDB': 'Resources/mongodb.svg', 'Flutter': 'Resources/flutter.svg', 'Android': 'Resources/android.svg'
    };
    const SHOW_TEXT_TILES = false;
    const BASES = ['Resources/'];
    const EXTS = ['svg', 'png', 'webp'];
    const SHORT = { JavaScript: 'JS', MongoDB: 'Mongo', 'REST APIs': 'API', 'Node.js': 'Node', 'Next.js': 'Next', Android: 'Droid' };
    const slug = s => s.toLowerCase().replace(/[^a-z0-9]/g, '');
    const label = $('.sphere-label');
    const hint = label.textContent;
    const groups = $$('.skill-group');
    const centers = [[0, 0, 1], [1, 0, 0], [0, 0, -1], [-1, 0, 0], [0, -1, 0], [0, 1, 0]];
    const nodes = [];

    groups.forEach((group, gi) => {
      const names = $$('.tag-list span', group).map(s => s.textContent.trim()).filter(n => SHOW_TEXT_TILES || LOGO_FILES[n]);
      const c = centers[gi % centers.length];
      const ref = Math.abs(c[1]) > .9 ? [1, 0, 0] : [0, 1, 0];
      const u = norm(cross(c, ref)), w = cross(c, u), a = names.length > 1 ? .5 : 0;
      names.forEach((name, j) => {
        const phi = (j / names.length) * Math.PI * 2 + .6;
        const v = norm(c.map((cv, k) => cv * Math.cos(a) + (u[k] * Math.cos(phi) + w[k] * Math.sin(phi)) * Math.sin(a)));
        nodes.push({ name, g: gi, v, group: $('h3', group).textContent });
      });
    });
    function cross(p, q) { return [p[1] * q[2] - p[2] * q[1], p[2] * q[0] - p[0] * q[2], p[0] * q[1] - p[1] * q[0]]; }
    function norm(p) { const l = Math.hypot(...p) || 1; return p.map(x => x / l); }

    nodes.forEach(o => {
      const el = document.createElement('button');
      el.type = 'button';
      el.className = 'orb';
      el.setAttribute('aria-label', `${o.name}, ${o.group}`);
      el.title = o.name;
      const candidates = LOGO_FILES[o.name] ? [LOGO_FILES[o.name]] : BASES.flatMap(b => EXTS.map(e => `${b}${slug(o.name)}.${e}`));
      const img = new Image();
      img.alt = ''; img.decoding = 'async';
      let k = 0;
      img.onerror = () => {
        if (++k < candidates.length) img.src = candidates[k];
        else { img.remove(); const t = document.createElement('b'); t.textContent = SHORT[o.name] || (o.name.length <= 5 ? o.name : o.name.slice(0, 3)); el.append(t); }
      };
      img.src = candidates[0];
      el.append(img);
      sphere.append(el);
      o.el = el;
    });

    // Rotation that brings a group's centre to the front
    const targets = groups.map((_, gi) => {
      const c = centers[gi % centers.length], h = Math.hypot(c[0], c[2]);
      return { ry: Math.atan2(-c[0], c[2]), rx: Math.atan2(c[1], h) };
    });
    const wrap = a => ((a + Math.PI) % (Math.PI * 2) + Math.PI * 2) % (Math.PI * 2) - Math.PI;

    let rx = -.25, ry = 0, vx = 0, vy = 0;
    let dragging = false, paused = false, target = null, hovered = null, running = false, lx = 0, ly = 0, frontNode = null;

    const frame = () => {
      if (!running) return;
      const ease = reduced ? 1 : .08;
      if (target !== null) {
        const t = targets[target];
        ry += wrap(t.ry - ry) * ease;
        rx += (t.rx - rx) * ease;
        vx = vy = 0;
      } else if (!dragging) {
        ry += vy + (paused || reduced ? 0 : .0035);
        rx += vx + (-.25 - rx) * .02;
        vx *= .94; vy *= .94;
      }

      const size = sphere.offsetWidth, R = size * .38, P = 900;
      const [sy, cy, sx, cx] = [Math.sin(ry), Math.cos(ry), Math.sin(rx), Math.cos(rx)];
      let best = -2, bestNode = null;
      nodes.forEach(o => {
        const [x, y, z] = o.v;
        const x1 = x * cy + z * sy, z1 = -x * sy + z * cy;
        const y2 = y * cx - z1 * sx, z2 = y * sx + z1 * cx;
        const s = P / (P - z2 * R);
        const member = target === null || o.g === target;
        const depth = (z2 + 1) / 2;
        const op = (.2 + .8 * Math.pow(depth, 1.2)) * (member ? 1 : .14);
        o.el.style.transform = `translate(-50%,-50%) translate(${(x1 * R * s).toFixed(1)}px,${(y2 * R * s).toFixed(1)}px) scale(${(s * (target !== null && member ? 1.12 : 1)).toFixed(3)})`;
        o.el.style.opacity = op.toFixed(2);
        o.el.style.zIndex = Math.round(depth * 100);
        o.el.style.pointerEvents = member && z2 > -.2 ? 'auto' : 'none';
        if (z2 > best && member) { best = z2; bestNode = o; }
      });
      if (bestNode !== frontNode) {
        frontNode && frontNode.el.classList.remove('is-front');
        frontNode = bestNode;
        frontNode && frontNode.el.classList.add('is-front');
        if (!hovered) setLabel(frontNode && best > .8 ? frontNode.name : null);
      }
      requestAnimationFrame(frame);
    };
    function setLabel(text) {
      label.textContent = text || hint;
      label.classList.toggle('is-name', !!text);
    }

    // Start and stop with visibility
    if ('IntersectionObserver' in window) {
      new IntersectionObserver(([en]) => {
        const on = en.isIntersecting;
        if (on && !running) { running = true; requestAnimationFrame(frame); }
        if (!on) running = false;
      }).observe(sphere);
    } else { running = true; requestAnimationFrame(frame); }

    // Drag with inertia
    sphere.addEventListener('pointerdown', e => {
      dragging = true; lx = e.clientX; ly = e.clientY;
      sphere.setPointerCapture(e.pointerId);
    });
    sphere.addEventListener('pointermove', e => {
      if (!dragging) return;
      vy = (e.clientX - lx) * .007; vx = -(e.clientY - ly) * .007;
      ry += vy; rx = Math.max(-1.2, Math.min(1.2, rx + vx));
      lx = e.clientX; ly = e.clientY; target = null;
    });
    const release = () => { dragging = false; };
    sphere.addEventListener('pointerup', release);
    sphere.addEventListener('pointercancel', release);

    // Pause on hover, name the hovered or focused node
    sphere.addEventListener('pointerenter', () => { paused = true; });
    sphere.addEventListener('pointerleave', () => { paused = false; });
    nodes.forEach(o => {
      const on = () => { hovered = o; setLabel(o.name); };
      const off = () => { hovered = null; setLabel(frontNode && frontNode.name); };
      o.el.addEventListener('pointerenter', on);
      o.el.addEventListener('pointerleave', off);
      o.el.addEventListener('focus', () => { on(); target = o.g; });
      o.el.addEventListener('blur', () => { off(); target = null; });
    });

    // Hovering a skill card turns the sphere to that group
    groups.forEach((card, gi) => {
      card.addEventListener('pointerenter', () => { if (!dragging) target = gi; });
      card.addEventListener('pointerleave', () => { target = null; });
      card.addEventListener('focusin', () => { target = gi; });
      card.addEventListener('focusout', () => { target = null; });
    });
  }
})();
