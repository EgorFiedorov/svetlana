/* ─────────────────────────────────────────────────────────────────────
   Светлана, с Новым годом! — логика приложения
   ───────────────────────────────────────────────────────────────────── */
(function () {
  'use strict';

  const GIFT = window.GIFT || {};
  const Music = window.GiftMusic || null;
  const reduceMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const $ = function (sel, root) { return (root || document).querySelector(sel); };
  const $$ = function (sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); };
  const TAU = Math.PI * 2;
  const pad2 = function (n) { return String(n).padStart(2, '0'); };
  const rand = function (a, b) { return a + Math.random() * (b - a); };
  const clamp = function (v, a, b) { return Math.min(b, Math.max(a, v)); };
  const escapeHtml = function (str) {
    return String(str).replace(/[&<>"']/g, function (ch) {
      return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[ch];
    });
  };

  const body = document.body;
  const cover = $('#cover');
  const app = $('#app');
  const toastEl = $('#toast');

  /* ── Тост ─────────────────────────────────────────────────────────── */
  let toastTimer = null;
  function showToast(message, duration) {
    if (!toastEl) return;
    toastEl.textContent = message;
    toastEl.classList.add('is-visible');
    window.clearTimeout(toastTimer);
    toastTimer = window.setTimeout(function () {
      toastEl.classList.remove('is-visible');
    }, duration || 3400);
  }

  /* ── Звёзды на фоне ───────────────────────────────────────────────── */
  (function buildStars() {
    const host = $('#stars');
    if (!host) return;
    const count = window.innerWidth < 640 ? 46 : 84;
    const frag = document.createDocumentFragment();
    for (let i = 0; i < count; i++) {
      const star = document.createElement('span');
      star.className = 'star';
      const size = rand(1.2, 2.8);
      star.style.left = rand(0, 100).toFixed(2) + '%';
      star.style.top = rand(0, 82).toFixed(2) + '%';
      star.style.setProperty('--s', size.toFixed(1) + 'px');
      star.style.setProperty('--dur', rand(2.8, 6.5).toFixed(2) + 's');
      star.style.setProperty('--delay', (-rand(0, 6)).toFixed(2) + 's');
      if (i % 5 === 0) star.style.background = '#ffe3a8';
      if (size < 1.5) star.style.boxShadow = 'none';
      frag.appendChild(star);
    }
    host.appendChild(frag);
  })();

  /* ── Снег на фоне (canvas) ────────────────────────────────────────── */
  (function snowScene() {
    const canvas = $('#snow');
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    let W = 0, H = 0, DPR = 1;
    let flakes = [];
    let last = 0;
    let raf = null;

    function makeFlake(randomY) {
      const depth = Math.random();
      const r = 0.7 + depth * 2.4;
      return {
        x: rand(-20, W + 20),
        y: randomY ? rand(-H, H) : rand(-30, -8),
        r: r,
        vy: 0.22 + depth * 0.55 + Math.random() * 0.2,
        vx: 0.05 + Math.random() * 0.16,
        drift: 0.25 + Math.random() * 0.7,
        phase: rand(0, TAU),
        phaseSpeed: rand(0.006, 0.02),
        alpha: 0.26 + depth * 0.52
      };
    }

    function resize() {
      DPR = Math.min(window.devicePixelRatio || 1, 2);
      W = window.innerWidth;
      H = window.innerHeight;
      canvas.width = Math.round(W * DPR);
      canvas.height = Math.round(H * DPR);
      ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
      const target = reduceMotion ? 26 : clamp(Math.round(W * 0.14), 40, 120);
      if (flakes.length > target) flakes.length = target;
      while (flakes.length < target) flakes.push(makeFlake(true));
    }

    function draw(dt) {
      ctx.clearRect(0, 0, W, H);
      for (let i = 0; i < flakes.length; i++) {
        const f = flakes[i];
        f.phase += f.phaseSpeed * dt;
        f.x += (f.vx + Math.sin(f.phase) * f.drift) * dt;
        f.y += f.vy * dt;
        if (f.y > H + 12) {
          f.y = rand(-30, -8);
          f.x = rand(-20, W + 20);
        }
        if (f.x > W + 24) f.x = -24;
        if (f.x < -24) f.x = W + 24;

        // мягкий ореол для крупных снежинок
        if (f.r > 2) {
          ctx.beginPath();
          ctx.arc(f.x, f.y, f.r * 2.3, 0, TAU);
          ctx.fillStyle = 'rgba(255, 246, 232, ' + (f.alpha * 0.16).toFixed(3) + ')';
          ctx.fill();
        }
        ctx.beginPath();
        ctx.arc(f.x, f.y, f.r, 0, TAU);
        ctx.fillStyle = 'rgba(255, 249, 238, ' + f.alpha.toFixed(3) + ')';
        ctx.fill();
      }
    }

    function tick(now) {
      if (!last) last = now;
      const dt = clamp((now - last) / 16.667, 0.3, 2.5);
      last = now;
      draw(dt);
      raf = window.requestAnimationFrame(tick);
    }

    function start() {
      resize();
      if (reduceMotion) {
        draw(1);
        return;
      }
      if (!raf) {
        last = 0;
        raf = window.requestAnimationFrame(tick);
      }
    }

    start();
    let resizeTimer = null;
    window.addEventListener('resize', function () {
      window.clearTimeout(resizeTimer);
      resizeTimer = window.setTimeout(start, 120);
    });
    document.addEventListener('visibilitychange', function () {
      if (document.hidden) {
        if (raf) { window.cancelAnimationFrame(raf); raf = null; }
      } else {
        start();
      }
    });
  })();

  /* ── Снег внутри шара ─────────────────────────────────────────────── */
  const globeSnow = (function () {
    const globe = $('#globe');
    const canvas = $('#globe-snow');
    if (!globe || !canvas) return { kick: function () {} };
    const ctx = canvas.getContext('2d');
    if (!ctx) return { kick: function () {} };

    let W = 0, H = 0, DPR = 1;
    let particles = [];
    let raf = null;
    let last = 0;
    let running = true;

    function spawn(anywhere) {
      const fall = 0.1 + Math.random() * 0.3;
      return {
        x: rand(W * 0.1, W * 0.9),
        y: anywhere ? rand(H * 0.06, H * 0.86) : rand(-20, -4),
        r: rand(0.65, 2.15),
        fall: fall,
        vy: fall,
        vx: 0,
        sway: rand(0.006, 0.024),
        phase: rand(0, TAU),
        alpha: rand(0.42, 0.95)
      };
    }

    function resize() {
      const rect = canvas.parentElement.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      DPR = Math.min(window.devicePixelRatio || 1, 2);
      W = rect.width;
      H = rect.height;
      canvas.width = Math.round(W * DPR);
      canvas.height = Math.round(H * DPR);
      ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
      const count = reduceMotion ? 16 : 32;
      if (particles.length !== count) {
        particles = [];
        for (let i = 0; i < count; i++) particles.push(spawn(true));
      }
      if (reduceMotion) drawStatic();
    }

    function drawStatic() {
      ctx.clearRect(0, 0, W, H);
      particles.forEach(function (p) {
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r, 0, TAU);
        ctx.fillStyle = 'rgba(255, 249, 238, ' + p.alpha.toFixed(3) + ')';
        ctx.fill();
      });
    }

    function step(dt) {
      ctx.clearRect(0, 0, W, H);
      for (let i = 0; i < particles.length; i++) {
        const p = particles[i];
        p.phase += p.sway * dt;
        // скорость плавно возвращается к обычному падению после встряски
        p.vy += (p.fall - p.vy) * Math.min(1, 0.028 * dt);
        p.vx *= Math.pow(0.965, dt);
        p.x += (Math.sin(p.phase) * 0.28 + p.vx) * dt;
        p.y += p.vy * dt;

        if (p.y > H + 7) {
          const fresh = spawn(false);
          p.y = fresh.y;
          p.x = fresh.x;
          p.vy = p.fall;
          p.vx = 0;
          p.alpha = fresh.alpha;
        }
        if (p.x < -7) p.x = W + 7;
        if (p.x > W + 7) p.x = -7;

        if (p.r > 1.55) {
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.r * 2.1, 0, TAU);
          ctx.fillStyle = 'rgba(255, 242, 214, ' + (p.alpha * 0.17).toFixed(3) + ')';
          ctx.fill();
        }
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r, 0, TAU);
        ctx.fillStyle = 'rgba(255, 250, 240, ' + p.alpha.toFixed(3) + ')';
        ctx.fill();
      }
    }

    function tick(now) {
      if (!running) { raf = null; return; }
      if (!last) last = now;
      const dt = clamp((now - last) / 16.667, 0.3, 2.4);
      last = now;
      step(dt);
      raf = window.requestAnimationFrame(tick);
    }

    function start() {
      if (reduceMotion) { drawStatic(); return; }
      if (!raf) { last = 0; raf = window.requestAnimationFrame(tick); }
    }

    function kick() {
      if (reduceMotion) return;
      particles.forEach(function (p) {
        p.vx = rand(-3.1, 3.1);
        p.vy = -rand(0.8, 3.2);
        p.phase += rand(0, TAU);
      });
      start();
    }

    resize();
    start();

    if ('ResizeObserver' in window) {
      const ro = new ResizeObserver(function () { resize(); if (running) start(); });
      ro.observe(canvas.parentElement);
    } else {
      window.addEventListener('resize', resize);
    }
    if ('IntersectionObserver' in window) {
      const io = new IntersectionObserver(function (entries) {
        running = entries[0].isIntersecting;
        if (running) {
          resize();
          start();
        } else if (raf) {
          window.cancelAnimationFrame(raf);
          raf = null;
        }
      }, { threshold: 0.02 });
      io.observe(globe);
    }

    return { kick: kick };
  })();

  /* ── Звук ─────────────────────────────────────────────────────────── */
  const soundButtons = [$('#sound-cover'), $('#sound-app')].filter(Boolean);

  function syncSoundUI(playing) {
    soundButtons.forEach(function (btn) {
      btn.classList.toggle('is-playing', !!playing);
      btn.setAttribute('aria-pressed', String(!!playing));
    });
    const coverLabel = $('#sound-cover .sound-btn__label');
    if (coverLabel) coverLabel.textContent = playing ? 'Выключить музыку' : 'Включить музыку';
    const appBtn = $('#sound-app');
    if (appBtn) appBtn.setAttribute('aria-label', playing ? 'Выключить музыку' : 'Включить музыку');
  }

  async function handleSoundClick() {
    if (!Music || !Music.isSupported()) {
      showToast('Похоже, браузер не умеет играть музыку. Но тексты и сюрпризы всё равно с тобой ♥');
      return;
    }
    try {
      await Music.toggle();
    } catch (err) {
      showToast('Не получилось включить музыку. Попробуй ещё раз — или читай без неё ♥');
    }
  }

  soundButtons.forEach(function (btn) {
    btn.addEventListener('click', handleSoundClick);
  });
  if (Music) {
    Music.onChange(syncSoundUI);
    syncSoundUI(false);
  }

  function safeChime(kind) {
    if (!Music) return;
    try {
      const res = Music.chime(kind);
      if (res && typeof res.catch === 'function') res.catch(function () {});
    } catch (err) { /* noop */ }
  }

  /* ── Контент: письмо ──────────────────────────────────────────────── */
  (function renderLetter() {
    const data = GIFT.letter || {};
    const greeting = $('#letter-greeting');
    const body = $('#letter-body');
    const closing = $('#letter-closing');
    const signature = $('#letter-signature');
    const ps = $('#letter-ps');
    if (greeting) greeting.textContent = data.greeting || '';
    if (body) {
      body.textContent = '';
      (data.paragraphs || []).forEach(function (text) {
        const p = document.createElement('p');
        p.textContent = text;
        body.appendChild(p);
      });
    }
    if (closing) closing.textContent = data.closing || '';
    if (signature) signature.textContent = data.signature || '';
    if (ps) ps.textContent = data.ps || '';
  })();

  /* ── Причины: шары и модальное окно ───────────────────────────────── */
  const reasons = Array.isArray(GIFT.reasons) ? GIFT.reasons : [];
  const STORAGE_KEY = 'svetlana-gift-reasons-v1';
  const viewed = new Set();

  (function loadViewed() {
    try {
      const saved = JSON.parse(window.localStorage.getItem(STORAGE_KEY) || '[]');
      if (Array.isArray(saved)) {
        saved.forEach(function (n) {
          if (Number.isInteger(n) && n >= 0 && n < reasons.length) viewed.add(n);
        });
      }
    } catch (err) { /* localStorage может быть недоступен */ }
  })();

  function saveViewed() {
    try { window.localStorage.setItem(STORAGE_KEY, JSON.stringify(Array.from(viewed))); } catch (err) { /* noop */ }
  }

  const garden = $('#ornament-garden');
  const completeCard = $('#reasons-complete');
  const completeText = completeCard ? completeCard.querySelector('p') : null;
  if (completeText && GIFT.reasonsComplete) completeText.textContent = GIFT.reasonsComplete;

  function reasonAria(i) {
    return 'Причина ' + (i + 1) + (viewed.has(i) ? ', уже открыта' : ', открыть');
  }

  function refreshReasonMarks() {
    if (garden) {
      $$('.ornament-open', garden).forEach(function (btn) {
        const i = Number(btn.dataset.index);
        btn.classList.toggle('is-opened', viewed.has(i));
        btn.setAttribute('aria-label', reasonAria(i));
      });
    }
    if (completeCard) {
      const all = reasons.length > 0 && viewed.size >= reasons.length;
      completeCard.hidden = !all;
    }
  }

  if (garden) {
    reasons.forEach(function (reason, i) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'ornament-open';
      btn.dataset.index = String(i);
      btn.style.setProperty('--float-delay', (-i * 0.72).toFixed(2) + 's');
      btn.style.setProperty('--float', (4.7 + (i % 3) * 0.65).toFixed(2) + 's');
      btn.setAttribute('aria-label', reasonAria(i));
      btn.innerHTML =
        '<span class="ornament" data-tone="' + escapeHtml(reason.tone) + '" aria-hidden="true">' +
          '<span class="ornament__cap"></span>' +
          '<span class="ornament__num">' + pad2(i + 1) + '</span>' +
        '</span>' +
        '<span class="ornament-open__badge" aria-hidden="true">✓</span>';
      if (viewed.has(i)) btn.classList.add('is-opened');
      btn.addEventListener('click', function () { openReason(i); });
      garden.appendChild(btn);
    });
    refreshReasonMarks();
  }

  const modal = $('#reason-modal');
  const modalSheet = modal ? $('.modal__sheet', modal) : null;
  const modalOrnament = $('#modal-ornament');
  const reasonCount = $('#reason-count');
  const reasonText = $('#reason-text');
  const reasonDots = $('#modal-dots');
  const reasonPrev = $('#reason-prev');
  const reasonNext = $('#reason-next');
  const reasonProgress = $('#reason-progress');

  const modalState = { open: false, index: 0, lastFocus: null, closeTimer: null };

  function buildDots() {
    if (!reasonDots) return;
    reasonDots.textContent = '';
    reasons.forEach(function (_, i) {
      const dot = document.createElement('span');
      dot.className = 'modal__dot';
      dot.dataset.dot = String(i);
      reasonDots.appendChild(dot);
    });
  }
  buildDots();

  function updateModalChrome() {
    const n = reasons.length;
    const i = modalState.index;
    if (reasonDots) {
      $$('.modal__dot', reasonDots).forEach(function (dot) {
        const di = Number(dot.dataset.dot);
        dot.classList.toggle('is-viewed', viewed.has(di));
        dot.classList.toggle('is-current', di === i);
      });
    }
    if (reasonProgress) reasonProgress.textContent = (i + 1) + ' / ' + n;
    if (reasonPrev) reasonPrev.disabled = i <= 0;
    if (reasonNext) reasonNext.disabled = i >= n - 1;
  }

  function renderReason(index) {
    const n = reasons.length;
    if (!n) return;
    modalState.index = clamp(index, 0, n - 1);
    const i = modalState.index;
    const reason = reasons[i];

    if (modalOrnament) {
      modalOrnament.dataset.tone = reason.tone;
      modalOrnament.firstElementChild.textContent = pad2(i + 1);
    }
    if (reasonCount) reasonCount.textContent = 'Причина ' + (i + 1) + ' из ' + n;
    if (reasonText) {
      reasonText.style.animation = 'none';
      // перезапускаем анимацию текста
      void reasonText.offsetWidth;
      reasonText.style.animation = '';
      reasonText.textContent = reason.text;
    }

    const wasViewed = viewed.has(i);
    if (!wasViewed) {
      viewed.add(i);
      saveViewed();
      refreshReasonMarks();
      if (viewed.size === n) window.setTimeout(function () { safeChime('open'); }, 260);
      else safeChime('reason');
    }
    updateModalChrome();
  }

  function openReason(index) {
    if (!modal || !reasons.length) return;
    window.clearTimeout(modalState.closeTimer);
    modal.classList.remove('is-closing');
    modalState.lastFocus = document.activeElement;
    modalState.open = true;
    modal.hidden = false;
    body.classList.add('modal-open');
    app.inert = true;
    renderReason(index);
    window.requestAnimationFrame(function () {
      if (modalSheet) modalSheet.focus({ preventScroll: true });
    });
  }

  function closeReason() {
    if (!modal || !modalState.open) return;
    modalState.open = false;
    modal.classList.add('is-closing');
    const finish = function () {
      modal.hidden = true;
      modal.classList.remove('is-closing');
      body.classList.remove('modal-open');
      app.inert = false;
      if (modalState.lastFocus && document.contains(modalState.lastFocus)) {
        modalState.lastFocus.focus({ preventScroll: true });
      }
    };
    if (reduceMotion) finish();
    else modalState.closeTimer = window.setTimeout(finish, 240);
  }

  if (modal) {
    modal.addEventListener('click', function (e) {
      if (e.target.closest('[data-close-modal]')) closeReason();
    });
    if (reasonPrev) {
      reasonPrev.addEventListener('click', function () {
        if (modalState.index > 0) renderReason(modalState.index - 1);
      });
    }
    if (reasonNext) {
      reasonNext.addEventListener('click', function () {
        if (modalState.index < reasons.length - 1) renderReason(modalState.index + 1);
      });
    }
    document.addEventListener('keydown', function (e) {
      if (!modalState.open) return;
      if (e.key === 'Escape') {
        e.preventDefault();
        closeReason();
      } else if (e.key === 'ArrowLeft' && modalState.index > 0) {
        renderReason(modalState.index - 1);
      } else if (e.key === 'ArrowRight' && modalState.index < reasons.length - 1) {
        renderReason(modalState.index + 1);
      } else if (e.key === 'Tab' && modalSheet) {
        const focusables = $$('button:not([disabled]), [href], [tabindex]:not([tabindex="-1"])', modalSheet);
        if (!focusables.length) return;
        const first = focusables[0];
        const last = focusables[focusables.length - 1];
        if (e.shiftKey && (document.activeElement === first || document.activeElement === modalSheet)) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    });
  }

  /* ── Контент: обещания ────────────────────────────────────────────── */
  (function renderPromises() {
    const grid = $('#promises-grid');
    if (!grid) return;
    const promises = Array.isArray(GIFT.promises) ? GIFT.promises : [];
    promises.forEach(function (promise, i) {
      const card = document.createElement('article');
      card.className = 'promise-card reveal';
      card.style.setProperty('--delay', (Math.min(i, 4) * 0.07).toFixed(2) + 's');
      card.innerHTML =
        '<div class="promise-card__num" aria-hidden="true">' + pad2(i + 1) + '</div>' +
        '<div class="promise-card__body">' +
          '<h3 class="promise-card__title">' + escapeHtml(promise.title) + '</h3>' +
          '<p class="promise-card__text">' + escapeHtml(promise.text) + '</p>' +
        '</div>';
      grid.appendChild(card);
    });
  })();

  /* ── Появление блоков при прокрутке ───────────────────────────────── */
  let revealObserver = null;
  if ('IntersectionObserver' in window && !reduceMotion) {
    revealObserver = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-visible');
          revealObserver.unobserve(entry.target);
        }
      });
    }, { rootMargin: '0px 0px -6% 0px', threshold: 0.06 });
  }

  function armReveals(panel) {
    if (!panel) return;
    const items = $$('.reveal', panel);
    if (!revealObserver) {
      items.forEach(function (el) { el.classList.add('is-visible'); });
      return;
    }
    const vh = window.innerHeight || document.documentElement.clientHeight;
    items.forEach(function (el) {
      if (el.classList.contains('is-visible')) return;
      const rect = el.getBoundingClientRect();
      if (rect.top < vh * 0.94 && rect.bottom > 0) {
        el.classList.add('is-visible');
      } else {
        revealObserver.observe(el);
      }
    });
  }

  /* ── Вкладки ──────────────────────────────────────────────────────── */
  const tabButtons = $$('.dock__btn');
  const panels = $$('.panel');
  const TAB_ORDER = tabButtons.map(function (b) { return b.dataset.tab; });
  let activeTab = null;

  function switchTab(name, options) {
    const opts = options || {};
    if (TAB_ORDER.indexOf(name) === -1) return;
    activeTab = name;

    tabButtons.forEach(function (btn) {
      const isActive = btn.dataset.tab === name;
      btn.classList.toggle('is-active', isActive);
      btn.setAttribute('aria-selected', String(isActive));
      btn.tabIndex = isActive ? 0 : -1;
    });

    panels.forEach(function (panel) {
      const isActive = panel.dataset.panel === name;
      panel.hidden = !isActive;
    });

    const target = panels.filter(function (p) { return p.dataset.panel === name; })[0];
    if (target) {
      // перезапуск анимации появления панели
      target.style.animation = 'none';
      void target.offsetWidth;
      target.style.animation = '';
      armReveals(target);
      window.scrollTo(0, 0);
      if (opts.focusPanel) {
        window.setTimeout(function () { target.focus({ preventScroll: true }); }, 30);
      }
    }
    if (window.history && window.history.replaceState) {
      try { window.history.replaceState(null, '', '#' + name); } catch (err) { /* noop */ }
    }
  }

  tabButtons.forEach(function (btn, idx) {
    btn.addEventListener('click', function () {
      switchTab(btn.dataset.tab, { focusPanel: true });
    });
    btn.addEventListener('keydown', function (e) {
      let next = null;
      if (e.key === 'ArrowRight' || e.key === 'ArrowDown') next = (idx + 1) % tabButtons.length;
      else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') next = (idx - 1 + tabButtons.length) % tabButtons.length;
      else if (e.key === 'Home') next = 0;
      else if (e.key === 'End') next = tabButtons.length - 1;
      if (next !== null) {
        e.preventDefault();
        const nextBtn = tabButtons[next];
        nextBtn.focus();
        switchTab(nextBtn.dataset.tab, { focusPanel: false });
      }
    });
  });

  $$('[data-goto]').forEach(function (btn) {
    btn.addEventListener('click', function () {
      switchTab(btn.dataset.goto, { focusPanel: true });
    });
  });

  /* ── Новогодний вопрос и ответы ───────────────────────────────────── */
  const wishIdle = $('#wish-idle');
  const wishYes = $('#wish-yes');
  const wishWait = $('#wish-wait');
  const wishCard = $('#wish-card');
  let currentAnswer = null;

  function setWishState(which) {
    if (!wishIdle || !wishYes || !wishWait) return;
    wishIdle.hidden = which !== 'idle';
    wishYes.hidden = which !== 'yes';
    wishWait.hidden = which !== 'wait';
    currentAnswer = which === 'idle' ? null : which;

    if (which !== 'idle' && wishCard) {
      window.setTimeout(function () {
        if (activeTab !== 'newyear') return;
        try {
          wishCard.scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth', block: 'start' });
        } catch (err) { wishCard.scrollIntoView(); }
      }, 60);
    }
  }

  const answerYes = $('#answer-yes');
  const answerWait = $('#answer-wait');
  if (answerYes) {
    answerYes.addEventListener('click', function () {
      setWishState('yes');
      safeChime('yes');
      fireworks.launch();
    });
  }
  if (answerWait) {
    answerWait.addEventListener('click', function () {
      setWishState('wait');
    });
  }
  $$('.js-back-to-wish').forEach(function (btn) {
    btn.addEventListener('click', function () {
      setWishState('idle');
      if (wishCard) {
        window.setTimeout(function () {
          try { wishCard.scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth', block: 'center' }); } catch (err) {}
        }, 50);
      }
    });
  });

  async function copyText(text) {
    try {
      if (navigator.clipboard && window.isSecureContext) {
        await navigator.clipboard.writeText(text);
        return true;
      }
    } catch (err) { /* пробуем запасной способ */ }
    try {
      const ta = document.createElement('textarea');
      ta.value = text;
      ta.setAttribute('readonly', '');
      ta.style.position = 'fixed';
      ta.style.top = '0';
      ta.style.left = '-9999px';
      ta.style.opacity = '0';
      body.appendChild(ta);
      ta.focus();
      ta.select();
      let ok = false;
      try { ok = document.execCommand('copy'); } catch (err) { ok = false; }
      ta.remove();
      return ok;
    } catch (err) {
      return false;
    }
  }

  async function shareAnswer(answer, mode) {
    const data = GIFT.answers && GIFT.answers[answer];
    if (!data) return;
    if (mode === 'share' && navigator.share) {
      try {
        await navigator.share({ title: 'Ответ Егору', text: data.shareText });
        return;
      } catch (err) {
        if (err && err.name === 'AbortError') return;
        // если «Поделиться» не сработало — просто копируем текст
      }
    }
    const ok = await copyText(data.shareText);
    if (ok) {
      showToast(data.copiedToast || 'Ответ скопирован — отправь его Егору ♥', 3800);
    } else {
      showToast(data.fallbackText || 'Не получилось скопировать. Просто напиши Егору пару тёплых слов ♥', 5200);
    }
  }

  $$('.js-share').forEach(function (btn) {
    btn.addEventListener('click', function () { shareAnswer(btn.dataset.answer, 'share'); });
  });
  $$('.js-copy').forEach(function (btn) {
    btn.addEventListener('click', function () { shareAnswer(btn.dataset.answer, 'copy'); });
  });

  /* ── Салют ────────────────────────────────────────────────────────── */
  const fireworks = (function () {
    const canvas = $('#fx');
    if (!canvas) return { launch: function () {}, stop: function () {} };
    const ctx = canvas.getContext('2d');
    if (!ctx) return { launch: function () {}, stop: function () {} };

    let W = 0, H = 0, DPR = 1;
    let particles = [];
    let timers = [];
    let pending = 0;
    let raf = null;
    let last = 0;
    const palette = ['#ffe7b0', '#ffd27a', '#f6b95e', '#fff6e0', '#ff9a8b', '#f26f7f', '#8fe7d6', '#9cc8ff', '#ffffff'];

    function resize() {
      DPR = Math.min(window.devicePixelRatio || 1, 2);
      W = window.innerWidth;
      H = window.innerHeight;
      canvas.width = Math.round(W * DPR);
      canvas.height = Math.round(H * DPR);
      ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
    }

    function burst(x, y, count, power, theme) {
      const colors = theme === 'gold'
        ? ['#ffe7b0', '#ffd27a', '#fff6e0', '#f6b95e', '#ffffff']
        : palette;
      for (let i = 0; i < count; i++) {
        const angle = rand(0, TAU);
        const speed = power * (0.2 + Math.pow(Math.random(), 0.6) * 0.8);
        particles.push({
          x: x,
          y: y,
          px: x,
          py: y,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed,
          gravity: rand(0.026, 0.054),
          drag: rand(0.972, 0.985),
          alpha: 1,
          decay: rand(0.009, 0.019),
          width: rand(1.1, 2.6),
          color: colors[Math.floor(Math.random() * colors.length)]
        });
      }
    }

    function frame(now) {
      if (!last) last = now;
      const dt = clamp((now - last) / 16.667, 0.25, 2.2);
      last = now;

      // растворяем прошлый кадр, оставляя светящиеся шлейфы
      ctx.globalCompositeOperation = 'destination-out';
      ctx.fillStyle = 'rgba(0, 0, 0, 0.22)';
      ctx.fillRect(0, 0, W, H);

      ctx.globalCompositeOperation = 'lighter';
      ctx.lineCap = 'round';
      for (let i = particles.length - 1; i >= 0; i--) {
        const p = particles[i];
        p.px = p.x;
        p.py = p.y;
        p.vx *= Math.pow(p.drag, dt);
        p.vy = p.vy * Math.pow(p.drag, dt) + p.gravity * dt;
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.alpha -= p.decay * dt;

        if (p.alpha <= 0 || p.y > H + 40) {
          particles.splice(i, 1);
          continue;
        }
        const a = clamp(p.alpha, 0, 1);
        // широкий мягкий след
        ctx.beginPath();
        ctx.moveTo(p.px, p.py);
        ctx.lineTo(p.x, p.y);
        ctx.strokeStyle = hexToRgba(p.color, a * 0.22);
        ctx.lineWidth = p.width * 3.2;
        ctx.stroke();
        // яркая сердцевина
        ctx.beginPath();
        ctx.moveTo(p.px, p.py);
        ctx.lineTo(p.x, p.y);
        ctx.strokeStyle = hexToRgba(p.color, a);
        ctx.lineWidth = p.width;
        ctx.stroke();
      }
      ctx.globalCompositeOperation = 'source-over';

      if (particles.length > 0 || pending > 0) {
        raf = window.requestAnimationFrame(frame);
      } else {
        raf = null;
        ctx.clearRect(0, 0, W, H);
      }
    }

    function hexToRgba(hex, alpha) {
      const h = hex.replace('#', '');
      const r = parseInt(h.substring(0, 2), 16);
      const g = parseInt(h.substring(2, 4), 16);
      const b = parseInt(h.substring(4, 6), 16);
      return 'rgba(' + r + ',' + g + ',' + b + ',' + alpha.toFixed(3) + ')';
    }

    function ensureLoop() {
      if (!raf) {
        last = 0;
        raf = window.requestAnimationFrame(frame);
      }
    }

    function stop() {
      timers.forEach(function (id) { window.clearTimeout(id); });
      timers = [];
      pending = 0;
      particles = [];
      if (raf) { window.cancelAnimationFrame(raf); raf = null; }
      ctx.clearRect(0, 0, W, H);
    }

    function launch() {
      if (reduceMotion) return;
      resize();
      stop();
      const w = W, h = H;
      const shots = [
        [0,    w * 0.50, h * 0.30, 86, 7.4, 'gold'],
        [300,  w * 0.24, h * 0.40, 56, 5.8, 'mix'],
        [620,  w * 0.76, h * 0.36, 62, 6.0, 'mix'],
        [980,  w * 0.38, h * 0.22, 48, 5.2, 'gold'],
        [1320, w * 0.64, h * 0.26, 58, 5.8, 'mix'],
        [1720, w * 0.50, h * 0.42, 66, 6.4, 'gold'],
        [2150, w * 0.18, h * 0.28, 42, 4.8, 'mix'],
        [2450, w * 0.82, h * 0.30, 46, 5.0, 'gold']
      ];
      pending = shots.length;
      shots.forEach(function (s) {
        const id = window.setTimeout(function () {
          pending = Math.max(0, pending - 1);
          burst(s[1], s[2], s[3], s[4], s[5]);
          ensureLoop();
        }, s[0]);
        timers.push(id);
      });
      ensureLoop();
    }

    resize();
    let resizeTimer = null;
    window.addEventListener('resize', function () {
      window.clearTimeout(resizeTimer);
      resizeTimer = window.setTimeout(resize, 150);
    });

    return { launch: launch, stop: stop };
  })();

  /* ── Открытие подарка и возврат к обложке ─────────────────────────── */
  const openBtn = $('#open-gift');
  const brandHome = $('#brand-home');
  const globeBtn = $('#globe');
  let hintShown = false;
  let transitioning = false;

  if (globeBtn) {
    let shakeTimer = null;
    globeBtn.addEventListener('click', function () {
      globeBtn.classList.remove('is-shaking');
      void globeBtn.offsetWidth;
      globeBtn.classList.add('is-shaking');
      window.clearTimeout(shakeTimer);
      shakeTimer = window.setTimeout(function () { globeBtn.classList.remove('is-shaking'); }, 860);
      globeSnow.kick();
      safeChime('shake');
    });
  }

  function openGift() {
    if (transitioning || !cover || !app || cover.hidden) return;
    if (cover.classList.contains('is-leaving')) return;
    transitioning = true;

    globeSnow.kick();
    safeChime('open');
    if (globeBtn) {
      globeBtn.classList.remove('is-shaking');
      void globeBtn.offsetWidth;
      globeBtn.classList.add('is-shaking');
    }
    cover.classList.add('is-leaving');

    const wait = reduceMotion ? 60 : 640;
    window.setTimeout(function () {
      cover.hidden = true;
      app.hidden = false;
      body.classList.remove('is-locked');
      switchTab('letter', { focusPanel: true });
      transitioning = false;

      if (!hintShown && Music && !Music.isPlaying()) {
        hintShown = true;
        window.setTimeout(function () {
          if (!Music.isPlaying()) {
            showToast('Совет: включи музыку в правом верхнем углу — станет волшебнее ♪', 4800);
          }
        }, 1100);
      }
    }, wait);
  }

  function reopenCover() {
    if (transitioning || !cover || !app) return;
    transitioning = true;
    closeReason();
    fireworks.stop();
    app.hidden = true;
    cover.hidden = false;
    cover.classList.remove('is-leaving');
    body.classList.add('is-locked');
    if (window.history && window.history.replaceState) {
      try { window.history.replaceState(null, '', window.location.pathname + window.location.search); } catch (err) { /* noop */ }
    }
    window.scrollTo(0, 0);
    // перезапускаем анимации обложки
    if (!reduceMotion) {
      $$('.cover__eyebrow, .cover__name, .cover__title em, .globe-stage, .cover__subtitle, .cover__actions, .cover__footer', cover).forEach(function (el) {
        el.style.animation = 'none';
        void el.offsetWidth;
        el.style.animation = '';
      });
    }
    transitioning = false;
    window.setTimeout(function () {
      if (cover.scrollTo) cover.scrollTo(0, 0);
    }, 10);
  }

  if (openBtn) openBtn.addEventListener('click', openGift);
  if (brandHome) brandHome.addEventListener('click', reopenCover);

  // Подготовим наблюдатели появления для всех панелей заранее
  panels.forEach(function (panel) { armReveals(panel); });

  // Прямые ссылки на разделы: index.html#reasons, #promises, #newyear
  const initialHash = decodeURIComponent((window.location.hash || '').replace(/^#/, ''));
  if (TAB_ORDER.indexOf(initialHash) !== -1) {
    cover.hidden = true;
    app.hidden = false;
    body.classList.remove('is-locked');
    switchTab(initialHash, { focusPanel: false });
  } else if (cover && cover.hidden) {
    // Если по какой-то причине обложка уже скрыта — не оставляем пустой экран
    cover.hidden = false;
    body.classList.add('is-locked');
  }

  /* ── PWA: офлайн-режим и установка на телефон ─────────────────────── */
  if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost' || location.hostname === '127.0.0.1')) {
    window.addEventListener('load', function () {
      navigator.serviceWorker.register('./sw.js').catch(function () { /* офлайн не критичен */ });
    });
  }
})();
