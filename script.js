// MEDEVIS Annual Report 2026 — Standalone Interactive Controls
(function () {
  'use strict';

  // 0. Smart scroll restoration (Option A):
  //    - On reload (F5 / Ctrl+R) or fresh visit without #hash: always start cleanly at top (Beranda) + play intro curtain
  //    - When arriving from a detail page via #hash (e.g. index.html#management-analytics): jump straight there & skip curtain
  const navEntry = window.performance && performance.getEntriesByType && performance.getEntriesByType('navigation')[0];
  const isReload = navEntry
    ? navEntry.type === 'reload'
    : Boolean(window.performance && performance.navigation && performance.navigation.type === 1);
  const initialHash = window.location.hash || '';
  const hasArrivalHash = !isReload && Boolean(initialHash && initialHash !== '#beranda');

  if (!hasArrivalHash) {
    window.scrollTo({ top: 0, behavior: 'instant' });
    window.addEventListener('load', () => {
      if (window.scrollY > 0) window.scrollTo({ top: 0, behavior: 'instant' });
    }, { once: true });
  } else if (initialHash === '#proyek') {
    window.addEventListener('load', () => {
      const op = document.querySelector('#beranda.opening');
      if (op) window.scrollTo({ top: op.offsetTop + op.offsetHeight, behavior: 'instant' });
    }, { once: true });
  } else if (initialHash.startsWith('#mgmt-')) {
    window.addEventListener('load', () => {
      const step = document.getElementById(initialHash.slice(1));
      if (!step) return;
      const card = step.querySelector('.mgmt-card');
      const vh = window.innerHeight;
      const isMobile = window.innerWidth <= 720;
      const stepDocTop = step.getBoundingClientRect().top + window.scrollY;
      let destY;
      if (isMobile || !card) {
        destY = stepDocTop - 88;
      } else {
        const stickyTop = Math.min(Math.max(vh * 0.13, 92), 132);
        const maxStickTravel = Math.max(step.offsetHeight - card.offsetHeight - stickyTop, 0);
        // Stop cleanly inside the sticky zone with the chart animation at 100%
        destY = stepDocTop + Math.max(maxStickTravel - 60, 0);
      }
      window.scrollTo({ top: Math.max(0, destY), behavior: 'instant' });
      window.dispatchEvent(new Event('scroll'));
    }, { once: true });
  }

  // Opening splash curtain: centered MEDEVIS badge then top/bottom curtain reveal
  const introCurtain = document.getElementById('intro-curtain');
  if (introCurtain) {
    const reduceMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduceMotion || hasArrivalHash) {
      introCurtain.classList.add('done');
    } else {
      let opened = false;
      let tHide, tOpen, tDone, tHeroStart, tHeroClean;
      document.body.classList.add('intro-lock');
      document.body.classList.add('hero-wait');

      function startHeroSequence() {
        if (!document.body.classList.contains('hero-wait')) return;
        document.body.classList.remove('hero-wait');
        document.body.classList.add('hero-enter');
        tHeroClean = setTimeout(() => {
          document.body.classList.remove('hero-enter');
        }, 1900);
      }

      function clearHeroSequence() {
        clearTimeout(tHeroStart);
        clearTimeout(tHeroClean);
        document.body.classList.remove('hero-wait', 'hero-enter');
      }

      function openIntroCurtain(immediate) {
        if (opened) return;
        opened = true;
        clearTimeout(tHide);
        clearTimeout(tOpen);
        clearTimeout(tDone);
        introCurtain.classList.add('hide-badge');
        const delay = immediate ? 80 : 180;
        tOpen = setTimeout(() => {
          introCurtain.classList.add('open-curtain');
          document.body.classList.remove('intro-lock');
          // Wait until curtains finish parting so clean white cover appears first
          tHeroStart = setTimeout(startHeroSequence, immediate ? 520 : 860);
        }, delay);
        tDone = setTimeout(() => {
          introCurtain.classList.add('done');
        }, delay + 1000);
      }

      window.addEventListener(
        'scroll',
        () => {
          if (window.scrollY > 40) clearHeroSequence();
        },
        { passive: true }
      );

      requestAnimationFrame(() => {
        requestAnimationFrame(() => {
          introCurtain.classList.add('show-badge');
        });
      });

      tHide = setTimeout(() => openIntroCurtain(false), 1850);
      introCurtain.addEventListener('click', () => openIntroCurtain(true));
    }
  }

  // Helper: smooth scroll to element id
  function scrollToId(id) {
    const target = document.getElementById(id);
    if (target) {
      target.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }

  // 1. Header pinned state & mobile menu toggle
  const header = document.querySelector('.header');
  const mobileToggle = document.querySelector('.mobile-toggle');
  const mainNav = header ? header.querySelector('nav') : null;

  function updateHeader() {
    if (!header) return;
    header.classList.toggle('pinned', window.scrollY > 40);
  }
  window.addEventListener('scroll', updateHeader, { passive: true });
  updateHeader();

  if (mobileToggle && mainNav) {
    mobileToggle.addEventListener('click', () => {
      const expanded = mobileToggle.getAttribute('aria-expanded') === 'true';
      mobileToggle.setAttribute('aria-expanded', String(!expanded));
      mainNav.classList.toggle('open', !expanded);
    });

    mainNav.querySelectorAll('a').forEach((link) => {
      link.addEventListener('click', () => {
        mobileToggle.setAttribute('aria-expanded', 'false');
        mainNav.classList.remove('open');
      });
    });
  }

  // 2. Fullscreen button ("Layar Penuh")
  const fullBtn = document.querySelector('.full-button[aria-label="Layar penuh"]');
  if (fullBtn) {
    fullBtn.addEventListener('click', () => {
      if (!document.fullscreenElement) {
        document.documentElement.requestFullscreen?.().catch(() => { });
        fullBtn.setAttribute('aria-pressed', 'true');
      } else {
        document.exitFullscreen?.().catch(() => { });
        fullBtn.setAttribute('aria-pressed', 'false');
      }
    });
    document.addEventListener('fullscreenchange', () => {
      fullBtn.setAttribute('aria-pressed', String(Boolean(document.fullscreenElement)));
    });
  }

  // 3. Cover controls: Mulai Presentasi, division quick-jump, pause animations, emblem tilt
  const startBtn = document.querySelector('.cover-start');

  const divJumpMap = {
    'Sorotan HR': 'proyek-hr',
    'Sorotan GA': 'proyek-ga',
    'Sorotan Legal': 'proyek-legal',
    'Sorotan IT': 'proyek-it',
  };
  document.querySelectorAll('.cover-divisions button').forEach((btn) => {
    btn.addEventListener('click', () => {
      const targetId = divJumpMap[btn.getAttribute('aria-label')];
      if (targetId) scrollToId(targetId);
    });
  });

  const pauseBtn = document.querySelector('.cover-actions button[aria-label="Jeda animasi"]');
  const orbitVideo = document.querySelector('.emblem .orbit-video');
  if (pauseBtn) {
    pauseBtn.addEventListener('click', () => {
      const paused = document.body.classList.toggle('animations-paused');
      pauseBtn.setAttribute('aria-pressed', String(paused));
      pauseBtn.setAttribute('title', paused ? 'Lanjutkan animasi' : 'Jeda animasi');
      if (orbitVideo) {
        if (paused) orbitVideo.pause();
        else orbitVideo.play().catch(() => { });
      }
    });
  }

  // Interactive drag/hover tilt on the emblem logo (works on both video and fallback)
  const emblem = document.querySelector('.emblem');
  const modelFallback = document.querySelector('.model-fallback');
  if (emblem) {
    let dragging = false;
    let startX = 0;
    let baseTilt = 0;
    let currentTilt = 0;

    emblem.addEventListener('pointerdown', (e) => {
      dragging = true;
      startX = e.clientX;
      emblem.setPointerCapture?.(e.pointerId);
    });
    emblem.addEventListener('pointermove', (e) => {
      if (!dragging) return;
      currentTilt = baseTilt + (e.clientX - startX) * 0.45;
      if (orbitVideo) orbitVideo.style.setProperty('--tilt', `${currentTilt}deg`);
      if (modelFallback) modelFallback.style.setProperty('--tilt', `${currentTilt}deg`);
    });
    emblem.addEventListener('pointerup', () => {
      dragging = false;
      baseTilt = currentTilt;
    });
  }

  // 4. Executive Summary 2026 playing cards highlight
  const summaryDetail = document.querySelector('.summary-detail');
  const summaryCards = document.querySelectorAll('.playing-card');
  summaryCards.forEach((card) => {
    card.addEventListener('click', () => {
      const isOpen = card.getAttribute('aria-expanded') === 'true';
      summaryCards.forEach((c) => c.setAttribute('aria-expanded', 'false'));
      if (!isOpen) {
        card.setAttribute('aria-expanded', 'true');
        if (summaryDetail) {
          const label = card.querySelector('.card-label')?.textContent?.trim() || '';
          const value = card.querySelector('strong')?.textContent?.trim() || '';
          const unit = card.querySelector('.card-unit')?.textContent?.trim() || '';
          const note = card.querySelector('.card-note')?.textContent?.trim() || '';
          summaryDetail.textContent = `${label}: ${value}${unit ? ' ' + unit : ''}${note ? ' — ' + note : ''}`;
        }
      } else if (summaryDetail) {
        summaryDetail.textContent = '';
      }
    });
  });

  // 5. Sorotan divisi "Lihat detail" accordions
  document.querySelectorAll('button.project-toggle[aria-controls]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const panelId = btn.getAttribute('aria-controls');
      const panel = panelId ? document.getElementById(panelId) : null;
      if (!panel) return;
      const expanded = btn.getAttribute('aria-expanded') === 'true';
      btn.setAttribute('aria-expanded', String(!expanded));
      panel.setAttribute('aria-hidden', String(expanded));
      if (!expanded) {
        panel.style.height = 'auto';
        panel.style.opacity = '1';
      } else {
        panel.style.height = '0px';
        panel.style.opacity = '0';
      }
    });
  });

  // 6. Analitik roster grids (Karyawan per fungsi & Posisi MagangHub)
  document.querySelectorAll('.paper.roster').forEach((roster) => {
    const buttons = roster.querySelectorAll('.roster-grid button');
    const selection = roster.querySelector('.selection');
    const total = Array.from(buttons).reduce((sum, b) => {
      const n = parseInt(b.querySelector('b')?.textContent || '0', 10);
      return sum + (Number.isNaN(n) ? 0 : n);
    }, 0);

    buttons.forEach((btn) => {
      btn.addEventListener('click', () => {
        buttons.forEach((b) => b.setAttribute('aria-pressed', 'false'));
        btn.setAttribute('aria-pressed', 'true');
        if (selection) {
          const name = btn.querySelector('span')?.textContent?.trim() || '';
          const count = parseInt(btn.querySelector('b')?.textContent || '0', 10);
          const pct = total > 0 ? ((count / total) * 100).toFixed(2).replace('.', ',') : '0';
          selection.innerHTML = `<b>${name}</b> · ${count} dari ${total} orang (${pct}%)`;
        }
      });
    });
  });

  // 7. Analitik month-grid charts (Masuk & keluar, Pelatihan)
  document.querySelectorAll('.paper.plot').forEach((plot) => {
    const buttons = plot.querySelectorAll('.month-grid button');
    const headerText = plot.querySelector('.plot-header p');
    buttons.forEach((btn) => {
      btn.addEventListener('click', () => {
        buttons.forEach((b) => b.setAttribute('aria-pressed', 'false'));
        btn.setAttribute('aria-pressed', 'true');
        if (headerText) {
          const label = btn.getAttribute('aria-label') || '';
          const commaIdx = label.indexOf(',');
          if (commaIdx > -1) {
            const month = label.slice(0, commaIdx);
            const detail = label.slice(commaIdx + 1).trim();
            headerText.innerHTML = `<b>${month}</b> · ${detail}`;
          }
        }
      });
    });
  });

  // 8. Strategic Priorities 2027 accordion cards
  const strategyCards = document.querySelectorAll('.strategy-card');
  strategyCards.forEach((card) => {
    const btn = card.querySelector('h3 button[aria-controls]');
    const panelId = btn?.getAttribute('aria-controls');
    const panel = panelId ? document.getElementById(panelId) : null;
    if (!btn || !panel) return;

    btn.addEventListener('click', () => {
      const isOpen = btn.getAttribute('aria-expanded') === 'true';
      btn.setAttribute('aria-expanded', String(!isOpen));
      panel.setAttribute('aria-hidden', String(isOpen));
      card.classList.toggle('opened', !isOpen);
      panel.style.height = !isOpen ? 'auto' : '0px';
      panel.style.opacity = !isOpen ? '1' : '0';
    });
  });

  // "Lihat Rencana Kerja 2027" toggles all strategy cards open/closed
  const planBtn = document.querySelector('.roadmap .detail-link');
  if (planBtn) {
    planBtn.addEventListener('click', () => {
      const expanded = planBtn.getAttribute('aria-expanded') === 'true';
      const next = !expanded;
      planBtn.setAttribute('aria-expanded', String(next));
      planBtn.textContent = next ? 'Tutup Rencana Kerja 2027' : 'Lihat Rencana Kerja 2027';
      strategyCards.forEach((card) => {
        const btn = card.querySelector('h3 button[aria-controls]');
        const panelId = btn?.getAttribute('aria-controls');
        const panel = panelId ? document.getElementById(panelId) : null;
        if (!btn || !panel) return;
        btn.setAttribute('aria-expanded', String(next));
        panel.setAttribute('aria-hidden', String(!next));
        card.classList.toggle('opened', next);
        panel.style.height = next ? 'auto' : '0px';
        panel.style.opacity = next ? '1' : '0';
      });
    });
  }

  // 9. Accurate nav link click targets (accounting for curtain-reveal overlap) & single active indicator
  const navLinks = Array.from(document.querySelectorAll('header nav a[href^="#"]'));
  const openingEl = document.querySelector('#beranda.opening');
  const orgNavEl = document.getElementById('organisasi');
  const proyekEl = document.getElementById('proyek');
  const mgmtNavEl = document.getElementById('management-analytics');
  const rencanaNavEl = document.getElementById('rencana');

  function setActiveNav(id) {
    navLinks.forEach((link) => {
      if (link.getAttribute('href') === `#${id}`) {
        link.setAttribute('aria-current', 'location');
      } else {
        link.removeAttribute('aria-current');
      }
    });
  }

  function updateActiveNavOnScroll() {
    const y = window.scrollY;
    const vh = window.innerHeight;
    const openingTop = openingEl ? openingEl.offsetTop : 0;
    const openingBottom = openingEl ? openingTop + openingEl.offsetHeight : vh;
    const orgBottom = orgNavEl ? orgNavEl.offsetTop + orgNavEl.offsetHeight : openingBottom;
    const mgmtTop = mgmtNavEl ? mgmtNavEl.offsetTop : Infinity;
    const rencanaTop = rencanaNavEl ? rencanaNavEl.offsetTop : Infinity;

    if (y < openingTop + vh * 0.45) {
      setActiveNav('beranda');
    } else if (y < openingBottom - vh * 0.25) {
      setActiveNav('ikhtisar');
    } else if (orgNavEl && y < orgBottom - vh * 0.25) {
      setActiveNav('organisasi');
    } else if (y < mgmtTop - vh * 0.35) {
      setActiveNav('proyek');
    } else if (y < rencanaTop - vh * 0.35) {
      setActiveNav('management-analytics');
    } else {
      setActiveNav('rencana');
    }
  }

  let navRaf = false;
  function requestNavUpdate() {
    if (navRaf) return;
    navRaf = true;
    requestAnimationFrame(() => {
      navRaf = false;
      updateActiveNavOnScroll();
    });
  }
  updateActiveNavOnScroll();
  window.addEventListener('scroll', requestNavUpdate, { passive: true });
  window.addEventListener('resize', requestNavUpdate);

  // Intercept #proyek ("Sorotan") & #organisasi clicks so they land cleanly on the uncovered curtain
  navLinks.forEach((link) => {
    const href = link.getAttribute('href');
    if (href === '#organisasi') {
      link.addEventListener('click', (e) => {
        e.preventDefault();
        const targetY = openingEl
          ? openingEl.offsetTop + openingEl.offsetHeight + 12
          : (orgNavEl ? orgNavEl.offsetTop : 0);
        window.scrollTo({ top: targetY, behavior: 'smooth' });
        history.replaceState(null, '', '#organisasi');
      });
    } else if (href === '#proyek') {
      link.addEventListener('click', (e) => {
        e.preventDefault();
        const targetY = orgNavEl
          ? orgNavEl.offsetTop + orgNavEl.offsetHeight
          : (openingEl
            ? openingEl.offsetTop + openingEl.offsetHeight
            : (proyekEl ? proyekEl.offsetTop : 0));
        window.scrollTo({ top: targetY, behavior: 'smooth' });
        history.replaceState(null, '', '#proyek');
      });
    } else if (href === '#ikhtisar') {
      link.addEventListener('click', (e) => {
        if (!openingEl) return;
        e.preventDefault();
        const dist = Math.max(window.innerHeight * 1.55, 760);
        window.scrollTo({ top: openingEl.offsetTop + dist, behavior: 'smooth' });
        history.replaceState(null, '', '#ikhtisar');
      });
    }
  });
  // 10. Cinematic scroll-driven transition: bottom-right preview photo expands to fill viewport
  const opening = document.querySelector('#beranda.opening');
  const nextScene = opening?.querySelector('.next-scene');
  const sceneLink = nextScene?.querySelector('.scene-link');
  const coverFront = opening?.querySelector('.cover-front');
  const coverTitle = opening?.querySelector('#report-title');
  const heroArt = opening?.querySelector('.hero-art');
  const coverCaption = opening?.querySelector('.cover-caption');
  const overviewWrap = opening?.querySelector('#ikhtisar .wrap');
  const overviewHead = opening?.querySelector('#ikhtisar .section-head');
  const overviewCards = opening ? Array.from(opening.querySelectorAll('#ikhtisar .playing-card')) : [];

  if (opening && nextScene) {
    opening.classList.add('animated');

    // Capture natural starting dimensions of the bottom-right thumbnail
    let startRect = { w: 320, h: 180, right: 48, bottom: 48 };
    function measureStart() {
      const prev = nextScene.getAttribute('style') || '';
      nextScene.style.width = '';
      nextScene.style.height = '';
      nextScene.style.right = '';
      nextScene.style.bottom = '';
      nextScene.style.borderRadius = '';
      const r = nextScene.getBoundingClientRect();
      const cs = getComputedStyle(nextScene);
      startRect = {
        w: r.width || 320,
        h: r.height || 180,
        right: parseFloat(cs.right) || 0,
        bottom: parseFloat(cs.bottom) || 0,
      };
      nextScene.setAttribute('style', prev);
    }

    function clamp01(v) {
      return v < 0 ? 0 : v > 1 ? 1 : v;
    }

    function easeInOut(t) {
      return t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
    }

    function easeOutCubic(t) {
      return 1 - Math.pow(1 - t, 3);
    }

    function getScrollDist() {
      return Math.max(window.innerHeight * 1.55, 760);
    }

    let rafPending = false;
    function updateOpeningScroll() {
      rafPending = false;
      const vw = window.innerWidth;
      const vh = window.innerHeight;
      const scrollDist = getScrollDist();
      const raw = clamp01((window.scrollY - opening.offsetTop) / scrollDist);

      // Phase 1 (0.00 -> 0.46): Preview photo expands to full viewport
      const zoomRaw = clamp01(raw / 0.46);
      const e = easeInOut(zoomRaw);

      const w = startRect.w + (vw - startRect.w) * e;
      const h = startRect.h + (vh - startRect.h) * e;
      const right = startRect.right * (1 - e);
      const bottom = startRect.bottom * (1 - e);
      const radius = 5 * (1 - e);

      nextScene.style.width = zoomRaw >= 0.999 ? '100%' : `${w}px`;
      nextScene.style.height = zoomRaw >= 0.999 ? '100%' : `${h}px`;
      nextScene.style.right = zoomRaw >= 0.999 ? '0%' : `${right}px`;
      nextScene.style.bottom = zoomRaw >= 0.999 ? '0%' : `${bottom}px`;
      nextScene.style.borderRadius = `${radius}px`;
      nextScene.style.setProperty('--shade', String(clamp01((zoomRaw - 0.15) / 0.7)));

      // Fade out thumbnail play button & label quickly
      if (sceneLink) {
        const linkOpacity = clamp01(1 - zoomRaw / 0.35);
        sceneLink.style.opacity = String(linkOpacity);
        sceneLink.style.visibility = linkOpacity <= 0.01 ? 'hidden' : 'visible';
        sceneLink.style.pointerEvents = linkOpacity <= 0.05 ? 'none' : 'auto';
      }

      // Fade out cover title, 3D logo, and caption smoothly
      if (coverFront) {
        const frontOpacity = clamp01(1 - zoomRaw / 0.65);
        coverFront.style.opacity = String(frontOpacity);
        coverFront.style.visibility = frontOpacity <= 0.01 ? 'hidden' : 'visible';
        coverFront.style.pointerEvents = frontOpacity <= 0.05 ? 'none' : 'auto';
      }
      if (coverTitle) {
        coverTitle.style.transform = `translateY(${(-43 * e).toFixed(2)}%)`;
      }
      if (heroArt) {
        const s = 1 - 0.08 * e;
        heroArt.style.transform = `translate(0%, ${(-14 * e).toFixed(2)}%) scale(${s.toFixed(3)})`;
      }
      if (coverCaption) {
        coverCaption.style.transform = `translateY(${(36 * e).toFixed(2)}%)`;
      }

      // Phase 2 (0.38 -> 0.56): "Executive Summary 2026" heading appears FIRST
      if (overviewWrap) {
        const wrapVisible = raw >= 0.34;
        overviewWrap.style.opacity = wrapVisible ? '1' : '0';
        overviewWrap.style.visibility = wrapVisible ? 'visible' : 'hidden';
      }

      if (overviewHead) {
        const headRaw = clamp01((raw - 0.36) / 0.18);
        const he = easeOutCubic(headRaw);
        overviewHead.style.opacity = String(he);
        overviewHead.style.transform = `translateY(${((1 - he) * 32).toFixed(1)}px)`;
      }

      // Phase 3 (0.52 -> 0.98): Deal the 7 playing cards one by one like cards from a deck
      const cardCount = overviewCards.length;
      const dealStart = 0.52;
      const dealSpan = 0.36; // start offset window across cards
      const cardDur = 0.14;  // duration per card inside [0..1]

      overviewCards.forEach((card, i) => {
        const step = cardCount > 1 ? dealSpan / (cardCount - 1) : 0;
        const start = dealStart + i * step;
        const cRaw = clamp01((raw - start) / cardDur);
        const ce = easeOutCubic(cRaw);

        const tx = (1 - ce) * -56;            // dealt from the left
        const ty = (1 - ce) * 74;             // rising up onto the table
        const rot = (1 - ce) * (-13 + i * 1.1); // fan tilt settling straight
        const sc = 0.86 + 0.14 * ce;          // subtle pop to full size
        const op = clamp01(cRaw / 0.45);

        card.style.opacity = String(op);
        card.style.visibility = op <= 0.01 ? 'hidden' : 'visible';
        card.style.pointerEvents = ce >= 0.85 ? 'auto' : 'none';
        card.style.transform =
          cRaw >= 0.999
            ? 'translate3d(0px, 0px, 0px) rotate(0deg) scale(1)'
            : `translate3d(${tx.toFixed(1)}px, ${ty.toFixed(1)}px, 0px) rotate(${rot.toFixed(2)}deg) scale(${sc.toFixed(3)})`;
      });
    }

    function requestUpdate() {
      if (rafPending) return;
      rafPending = true;
      requestAnimationFrame(updateOpeningScroll);
    }

    measureStart();
    updateOpeningScroll();
    window.addEventListener('scroll', requestUpdate, { passive: true });
    window.addEventListener('resize', () => {
      measureStart();
      requestUpdate();
    });

    // Make "Mulai Presentasi" and "02 / Ikhtisar" jump smoothly until all cards are dealt
    function scrollToSummary(e) {
      e.preventDefault();
      const targetY = opening.offsetTop + getScrollDist();
      window.scrollTo({ top: targetY, behavior: 'smooth' });
    }
    if (startBtn) startBtn.addEventListener('click', scrollToSummary);
    if (sceneLink) sceneLink.addEventListener('click', scrollToSummary);
  }

  // 10b. Org Chart scroll-driven moving connector lines & staff expand/collapse
  const orgSection = document.getElementById('organisasi');
  const orgCanvas = document.getElementById('org-canvas');
  const orgWires = document.getElementById('org-wires');
  if (orgSection && orgCanvas && orgWires) {
    const orgTiers = Array.from(orgCanvas.querySelectorAll('[data-tier]'));
    const toggleAllBtn = document.getElementById('org-toggle-all');
    const orgCols = Array.from(orgCanvas.querySelectorAll('.org-col'));
    let wireSpecs = [];

    function centerOf(el, rootRect) {
      const r = el.getBoundingClientRect();
      return {
        cx: r.left - rootRect.left + r.width / 2,
        cy: r.top - rootRect.top + r.height / 2,
        top: r.top - rootRect.top,
        bottom: r.bottom - rootRect.top,
        left: r.left - rootRect.left,
        right: r.right - rootRect.left,
      };
    }

    function addWire(d, startPct, endPct, dashed) {
      const ns = 'http://www.w3.org/2000/svg';
      const bg = document.createElementNS(ns, 'path');
      bg.setAttribute('d', d);
      bg.setAttribute('class', dashed ? 'org-wire-bg is-dashed' : 'org-wire-bg');

      const draw = document.createElementNS(ns, 'path');
      draw.setAttribute('d', d);
      if (dashed) {
        draw.setAttribute('stroke-dasharray', '7 5');
        draw.style.opacity = '0';
      } else {
        draw.setAttribute('pathLength', '100');
        draw.setAttribute('stroke-dasharray', '100');
        draw.setAttribute('stroke-dashoffset', '100');
      }
      draw.setAttribute('class', dashed ? 'org-wire-draw is-dashed' : 'org-wire-draw');

      const flow = document.createElementNS(ns, 'path');
      flow.setAttribute('d', d);
      flow.setAttribute('class', 'org-wire-flow');

      orgWires.appendChild(bg);
      orgWires.appendChild(draw);
      orgWires.appendChild(flow);
      wireSpecs.push({ draw, flow, startPct, endPct, dashed: !!dashed });
    }

    function buildOrgWires() {
      orgWires.innerHTML = '';
      wireSpecs = [];
      if (window.innerWidth <= 1160) return;

      const root = orgCanvas.getBoundingClientRect();
      orgWires.setAttribute('viewBox', `0 0 ${root.width} ${root.height}`);

      const kom = centerOf(document.getElementById('org-komisaris'), root);
      const dir = centerOf(document.getElementById('org-dirut'), root);
      const pjt = centerOf(document.getElementById('org-pjt'), root);
      const man = centerOf(document.getElementById('org-manajer'), root);

      // 1. Dewan Komisaris -> Direktur Utama
      addWire(`M ${kom.cx} ${kom.bottom} L ${dir.cx} ${dir.top}`, 0.04, 0.28, false);
      // 2. Direktur Utama -> PJT (dashed branch)
      addWire(`M ${dir.right} ${dir.cy} L ${pjt.left} ${pjt.cy}`, 0.16, 0.36, true);
      // 3. Direktur Utama -> Manajer Operasional
      addWire(`M ${dir.cx} ${dir.bottom} L ${man.cx} ${man.top}`, 0.24, 0.48, false);

      // 4a. SPV Marketing branches from the stem BETWEEN Direktur Utama & Manajer Operasional
      const spvs = [0, 1, 2, 3, 4, 5].map((i) => centerOf(document.getElementById(`org-spv-${i}`), root));
      const dirManMidY = dir.bottom + (man.top - dir.bottom) * 0.5;
      addWire(`M ${dir.cx} ${dirManMidY} L ${spvs[0].cx} ${dirManMidY} L ${spvs[0].cx} ${spvs[0].top}`, 0.36, 0.68, false);

      // 4b. Manajer Operasional -> remaining 5 SPV cards (Finance..Manufaktur) via horizontal bus
      const busY = man.bottom + (spvs[1].top - man.bottom) * 0.5;
      addWire(`M ${man.cx} ${man.bottom} L ${man.cx} ${busY}`, 0.42, 0.56, false);

      spvs.slice(1).forEach((spv) => {
        const dist = Math.abs(spv.cx - man.cx);
        const start = 0.48 + (dist / root.width) * 0.14;
        const end = Math.min(0.84, start + 0.24);
        addWire(`M ${man.cx} ${busY} L ${spv.cx} ${busY} L ${spv.cx} ${spv.top}`, start, end, false);
      });

      // 5. SPV -> Coordinator -> Staff links
      orgCols.forEach((col) => {
        if (col.classList.contains('is-collapsed')) return;
        const spvEl = col.querySelector('.org-spv');
        const coordEl = col.querySelector('.org-coord');
        const staffEl = col.querySelector('.org-staff-card');
        if (!spvEl) return;
        const spvBox = centerOf(spvEl, root);
        if (coordEl && staffEl) {
          const coordBox = centerOf(coordEl, root);
          const staffBox = centerOf(staffEl, root);
          addWire(`M ${spvBox.cx} ${spvBox.bottom} L ${coordBox.cx} ${coordBox.top}`, 0.68, 0.88, false);
          addWire(`M ${coordBox.cx} ${coordBox.bottom} L ${staffBox.cx} ${staffBox.top}`, 0.78, 0.96, false);
        } else if (staffEl) {
          const staffBox = centerOf(staffEl, root);
          addWire(`M ${spvBox.cx} ${spvBox.bottom} L ${staffBox.cx} ${staffBox.top}`, 0.70, 0.92, false);
        }
      });
    }

    function updateOrgScroll() {
      const rect = orgSection.getBoundingClientRect();
      const vh = window.innerHeight;
      const total = Math.max(1, vh * 1.15);
      const raw = (vh * 0.88 - rect.top) / total;
      const p = Math.max(0, Math.min(1, raw));

      orgTiers.forEach((tierEl, idx) => {
        const threshold = idx * 0.14;
        tierEl.classList.toggle('is-lit', p >= threshold);
      });

      const flowShift = -(window.scrollY * 0.18);
      wireSpecs.forEach(({ draw, flow, startPct, endPct, dashed }) => {
        const local = Math.max(0, Math.min(1, (p - startPct) / Math.max(0.01, endPct - startPct)));
        if (dashed) {
          draw.style.opacity = local.toFixed(2);
          draw.style.strokeDashoffset = (flowShift * 0.4).toFixed(1);
        } else {
          draw.style.strokeDashoffset = (100 * (1 - local)).toFixed(2);
        }
        flow.style.opacity = !dashed && local > 0.1 ? (0.85 * local).toFixed(2) : '0';
        flow.style.strokeDashoffset = flowShift.toFixed(1);
      });
    }

    orgCols.forEach((col) => {
      const btn = col.querySelector('.org-staff-btn');
      if (!btn) return;
      btn.addEventListener('click', () => {
        const collapsed = col.classList.toggle('is-collapsed');
        btn.setAttribute('aria-expanded', collapsed ? 'false' : 'true');
        buildOrgWires();
        updateOrgScroll();
      });
    });

    if (toggleAllBtn) {
      toggleAllBtn.addEventListener('click', () => {
        const collapseAll = toggleAllBtn.getAttribute('aria-pressed') !== 'true';
        toggleAllBtn.setAttribute('aria-pressed', collapseAll ? 'true' : 'false');
        toggleAllBtn.textContent = collapseAll ? 'Tampilkan Semua Staff' : 'Ringkas Staff';
        orgCols.forEach((col) => {
          col.classList.toggle('is-collapsed', collapseAll);
          const btn = col.querySelector('.org-staff-btn');
          if (btn) btn.setAttribute('aria-expanded', collapseAll ? 'false' : 'true');
        });
        buildOrgWires();
        updateOrgScroll();
      });
    }

    let orgRaf = false;
    function reqOrg() {
      if (orgRaf) return;
      orgRaf = true;
      requestAnimationFrame(() => {
        orgRaf = false;
        updateOrgScroll();
      });
    }

    buildOrgWires();
    updateOrgScroll();
    if (document.fonts && document.fonts.ready) {
      document.fonts.ready.then(() => {
        buildOrgWires();
        updateOrgScroll();
      });
    }
    if (typeof ResizeObserver !== 'undefined') {
      new ResizeObserver(() => {
        buildOrgWires();
        updateOrgScroll();
      }).observe(orgCanvas);
    }
    window.addEventListener('scroll', reqOrg, { passive: true });
    window.addEventListener('resize', () => {
      buildOrgWires();
      updateOrgScroll();
    });
  }

  // 11. Scroll-driven progress lines (--line & --fill) for HR, GA, Legal, and IT chapters
  const projectChapters = Array.from(document.querySelectorAll('#proyek .project-chapter'));
  if (projectChapters.length > 0) {
    let chapterRaf = false;

    function clamp01Chapter(v) {
      return v < 0 ? 0 : v > 1 ? 1 : v;
    }

    function updateChapterProgress() {
      chapterRaf = false;
      const focusY = window.innerHeight * 0.45;

      projectChapters.forEach((chapter) => {
        const steps = Array.from(chapter.querySelectorAll('.project-step'));
        const links = Array.from(chapter.querySelectorAll('.quarter-list a'));
        const photo = chapter.querySelector('.story-crop img');
        let activeIdx = 0;
        let totalProgress = 0;

        steps.forEach((step, idx) => {
          const rect = step.getBoundingClientRect();
          const progress = clamp01Chapter((focusY - rect.top) / Math.max(rect.height, 1));
          step.style.setProperty('--line', progress.toFixed(4));
          totalProgress += progress;

          const bar = links[idx]?.querySelector('i');
          if (bar) {
            bar.style.setProperty('--fill', progress.toFixed(4));
          }

          if (progress > 0) {
            activeIdx = idx;
          }
        });

        // Smooth zoom-out effect on the division photo synced with the progress lines
        if (photo && steps.length > 0) {
          const cp = clamp01Chapter(totalProgress / steps.length);
          const scale = 1.2 - 0.2 * cp;           // 1.20 -> 1.00
          const tx = -2.5 * (1 - cp);             // subtle horizontal drift -> 0%
          const ty = 2.5 * (1 - cp);              // subtle vertical drift -> 0%
          photo.style.transform = `translate3d(${tx.toFixed(2)}%, ${ty.toFixed(2)}%, 0) scale(${scale.toFixed(4)})`;
        }

        links.forEach((link, idx) => {
          if (idx === activeIdx) {
            link.setAttribute('aria-current', 'step');
          } else {
            link.removeAttribute('aria-current');
          }
        });
      });
    }

    function requestChapterUpdate() {
      if (chapterRaf) return;
      chapterRaf = true;
      requestAnimationFrame(updateChapterProgress);
    }

    updateChapterProgress();
    window.addEventListener('scroll', requestChapterUpdate, { passive: true });
    window.addEventListener('resize', requestChapterUpdate);
  }

  // 11b. Our Team 3D curved cylindrical rotating carousel
  const teamStage = document.getElementById('team-stage');
  if (teamStage) {
    const teamCards = Array.from(teamStage.querySelectorAll('.team-card'));
    const teamDots = Array.from(document.querySelectorAll('#our-team .team-dot'));
    const teamPrev = document.getElementById('team-prev');
    const teamNext = document.getElementById('team-next');
    const teamArc = document.getElementById('team-arc-active');

    const TN = teamCards.length;
    const tArcLen = teamArc ? teamArc.getTotalLength() : 0;
    if (teamArc) {
      teamArc.style.strokeDasharray = `${tArcLen * 0.22} ${tArcLen}`;
    }

    let tCurrent = 0;
    let tTarget = 0;
    let tDrag = false;
    let tStartX = 0;
    let tStartTarget = 0;
    let tDist = 0;
    let tLastX = 0;
    let tLastT = 0;
    let tVel = 0;
    let tRaf = null;
    let tWheelLock = null;

    const tMod = (n, m) => ((n % m) + m) % m;
    function tShortest(idx, pos) {
      let d = tMod(idx - pos, TN);
      if (d > TN / 2) d -= TN;
      return d;
    }

    function tRender() {
      const w = teamStage.clientWidth || window.innerWidth;
      const xStep = w < 640 ? w * 0.48 : w < 1040 ? w * 0.27 : Math.min(275, w * 0.21);
      const rotDeg = 22;
      const activeIdx = tMod(Math.round(tCurrent), TN);

      teamCards.forEach((card, i) => {
        const off = tShortest(i, tCurrent);
        const absOff = Math.abs(off);
        const rad = off * (rotDeg * Math.PI / 180);

        const x = Math.sin(rad) * (xStep * 2.15);
        const z = (1 - Math.cos(rad)) * 90 - absOff * 105;
        const y = (1 - Math.cos(rad)) * 14;
        const rotY = -off * rotDeg;
        const scale = Math.max(0.68, 1 - absOff * 0.12);
        const opacity = absOff > 2.65 ? 0 : Math.max(0, 1 - absOff * 0.26);

        card.style.transform =
          `translate(-50%, -50%) translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, ${z.toFixed(1)}px) rotateY(${rotY.toFixed(1)}deg) scale(${scale.toFixed(3)})`;
        card.style.opacity = opacity.toFixed(3);
        card.style.zIndex = String(Math.round(100 - absOff * 20));
        card.style.pointerEvents = absOff > 2.5 ? 'none' : 'auto';
        card.classList.toggle('is-center', absOff < 0.28);
      });

      if (teamArc) {
        const norm = tMod(tCurrent, TN) / TN;
        teamArc.style.strokeDashoffset = `${-(norm * tArcLen * 0.78)}`;
      }
      teamDots.forEach((d, i) => d.classList.toggle('is-active', i === activeIdx));
    }

    function tTick() {
      const diff = tTarget - tCurrent;
      tCurrent += diff * (tDrag ? 0.28 : 0.12);
      tRender();
      if (!tDrag && Math.abs(diff) < 0.001) {
        tCurrent = tTarget;
        tRender();
        tRaf = null;
        return;
      }
      tRaf = requestAnimationFrame(tTick);
    }
    const tKick = () => { if (tRaf === null) tRaf = requestAnimationFrame(tTick); };
    const tGoTo = (i) => { tTarget += tShortest(i, tTarget); tKick(); };

    teamStage.addEventListener('pointerdown', (e) => {
      if (e.button !== 0 && e.pointerType === 'mouse') return;
      tDrag = true;
      tStartX = e.clientX;
      tStartTarget = tTarget;
      tDist = 0;
      tLastX = e.clientX;
      tLastT = performance.now();
      tVel = 0;
      teamStage.classList.add('is-dragging');
      tKick();
    });

    window.addEventListener('pointermove', (e) => {
      if (!tDrag) return;
      const dx = e.clientX - tStartX;
      tDist = Math.max(tDist, Math.abs(dx));
      const now = performance.now();
      const dt = Math.max(8, now - tLastT);
      tVel = (e.clientX - tLastX) / dt;
      tLastX = e.clientX;
      tLastT = now;
      tTarget = tStartTarget - dx / Math.max(170, teamStage.clientWidth * 0.22);
      tKick();
    });

    function tEnd() {
      if (!tDrag) return;
      tDrag = false;
      teamStage.classList.remove('is-dragging');
      tTarget = Math.round(tTarget - tVel * 0.35);
      tKick();
    }
    window.addEventListener('pointerup', tEnd);
    window.addEventListener('pointercancel', tEnd);

    teamCards.forEach((card, i) => {
      card.addEventListener('click', () => {
        if (tDist > 8) return;
        if (Math.abs(tShortest(i, tCurrent)) >= 0.25) tGoTo(i);
      });
    });

    teamPrev?.addEventListener('click', () => { tTarget = Math.round(tTarget) - 1; tKick(); });
    teamNext?.addEventListener('click', () => { tTarget = Math.round(tTarget) + 1; tKick(); });
    teamDots.forEach((dot) => dot.addEventListener('click', () => tGoTo(Number(dot.getAttribute('data-go')))));

    teamStage.addEventListener('wheel', (e) => {
      const d = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : (e.shiftKey ? e.deltaY : 0);
      if (!d) return;
      e.preventDefault();
      tTarget += d / 360;
      tKick();
      clearTimeout(tWheelLock);
      tWheelLock = setTimeout(() => { tTarget = Math.round(tTarget); tKick(); }, 160);
    }, { passive: false });

    teamStage.addEventListener('keydown', (e) => {
      if (e.key === 'ArrowLeft') { e.preventDefault(); tTarget = Math.round(tTarget) - 1; tKick(); }
      else if (e.key === 'ArrowRight') { e.preventDefault(); tTarget = Math.round(tTarget) + 1; tKick(); }
    });

    window.addEventListener('resize', tRender);
    tRender();
  }

  // 12. Management Analytics 2026: centered letter reveal + 1-card-per-row sticky chart stages
  const mgmtSection = document.getElementById('management-analytics');
  if (mgmtSection) {
    const mgmtHead = mgmtSection.querySelector('.section-head');
    const mgmtHeading = mgmtSection.querySelector('#mgmt-heading');
    const mgmtMoreLink = mgmtSection.querySelector('.mgmt-more-link');
    const mgmtNavBtns = Array.from(mgmtSection.querySelectorAll('.mgmt-nav-btn'));
    const mgmtSteps = Array.from(mgmtSection.querySelectorAll('.mgmt-step'));

    // Split heading text into individual character spans for scroll letter-by-letter reveal
    const charSpans = [];
    if (mgmtHeading) {
      const rawText = mgmtHeading.textContent || '';
      mgmtHeading.setAttribute('aria-label', rawText);
      mgmtHeading.textContent = '';
      for (const ch of rawText) {
        const sp = document.createElement('span');
        sp.setAttribute('aria-hidden', 'true');
        if (ch === ' ') {
          sp.className = 'ma-space';
          sp.innerHTML = '&nbsp;';
        } else {
          sp.className = 'ma-char';
          sp.textContent = ch;
          charSpans.push(sp);
        }
        mgmtHeading.appendChild(sp);
      }
    }

    // Cache per-card animated elements
    const stepData = mgmtSteps.map((step) => {
      const card = step.querySelector('.mgmt-card');
      return {
        step,
        card,
        progressBar: card?.querySelector('.mgmt-progress > i') || null,
        drawLines: card ? Array.from(card.querySelectorAll('.mgmt-draw-line')) : [],
        drawAreas: card ? Array.from(card.querySelectorAll('.mgmt-draw-area')) : [],
        dotGroups: card ? Array.from(card.querySelectorAll('.mgmt-dots, .mgmt-badge, .mgmt-peak-dot')) : [],
        kpiBars: card ? Array.from(card.querySelectorAll('.mgmt-bar-row > i > i')) : [],
        donutSlices: card ? Array.from(card.querySelectorAll('.mgmt-slice')) : [],
        countEls: card
          ? Array.from(card.querySelectorAll('[data-count]')).map((el) => ({
              el,
              target: parseFloat(el.getAttribute('data-count')) || 0,
              dec: parseInt(el.getAttribute('data-dec') || '0', 10),
              suffix: el.getAttribute('data-suffix') || '',
            }))
          : [],
      };
    });

    function clamp01M(v) {
      return v < 0 ? 0 : v > 1 ? 1 : v;
    }

    function easeOutCubicM(t) {
      return 1 - Math.pow(1 - t, 3);
    }

    let mgmtRaf = false;
    function getDeckRunway() {
      const wrapEl = mgmtSection.querySelector('.wrap');
      const wrapH = wrapEl ? wrapEl.offsetHeight : window.innerHeight * 0.8;
      return Math.max(mgmtSection.offsetHeight - wrapH - 90, window.innerHeight * 2.5);
    }

    function updateMgmtScroll() {
      mgmtRaf = false;
      const vh = window.innerHeight;
      const isMobile = window.innerWidth <= 720;

      // Heading letter-by-letter reveal tied to scroll (stays pinned once revealed)
      if (mgmtHead) {
        const sr = mgmtSection.getBoundingClientRect();
        const headRaw = clamp01M((vh * 0.9 - sr.top) / Math.max(vh * 0.45, 220));
        const totalChars = charSpans.length || 1;
        charSpans.forEach((sp, i) => {
          const start = (i / totalChars) * 0.62;
          const p = easeOutCubicM(clamp01M((headRaw - start) / 0.28));
          sp.style.opacity = p.toFixed(3);
          sp.style.transform = `translate3d(0, ${((1 - p) * 26).toFixed(1)}px, 0) scale(${(0.92 + 0.08 * p).toFixed(3)})`;
        });
        if (mgmtMoreLink) {
          const lp = easeOutCubicM(clamp01M((headRaw - 0.55) / 0.4));
          mgmtMoreLink.style.opacity = lp.toFixed(3);
          mgmtMoreLink.style.transform = `translate3d(0, ${((1 - lp) * 18).toFixed(1)}px, 0)`;
        }
      }

      const n = stepData.length || 1;
      const secRect = mgmtSection.getBoundingClientRect();
      const runway = getDeckRunway();
      const globalP = clamp01M(-secRect.top / runway);
      const slot = 1 / n;

      // Paper-stacking deck: each card draws its chart to 100%, then next card rises on top
      stepData.forEach((item, idx) => {
        if (!item.card) return;

        let chartRaw = 0;
        let enterP = 1;
        let yOffset = 0;
        let scale = 1;
        let opacity = 1;

        if (isMobile) {
          const rect = item.step.getBoundingClientRect();
          const p = clamp01M((vh * 0.9 - rect.top) / Math.max(vh * 0.65, 320));
          enterP = easeOutCubicM(clamp01M(p / 0.24));
          opacity = enterP;
          yOffset = (1 - enterP) * 36;
          scale = 0.96 + 0.04 * enterP;
          chartRaw = clamp01M((p - 0.14) / 0.78);
        } else {
          const segStart = idx * slot;
          const localP = clamp01M((globalP - segStart) / slot);

          if (idx === 0) {
            // Card 1 enters cleanly as section arrives, chart fills 0..100% across slot 0
            const arriveP = easeOutCubicM(clamp01M((vh * 0.85 - secRect.top) / Math.max(vh * 0.55, 260)));
            opacity = arriveP;
            yOffset = (1 - arriveP) * 32;
            scale = 0.97 + 0.03 * arriveP;
            chartRaw = clamp01M(localP / 0.78);
          } else {
            // Cards 2..5 slide up from below AFTER previous card's chart finishes!
            enterP = easeOutCubicM(clamp01M(localP / 0.26));
            opacity = enterP > 0.02 ? 1 : 0;
            yOffset = (1 - enterP) * (vh * 0.68);
            scale = 0.98 + 0.02 * enterP;
            chartRaw = clamp01M((localP - 0.22) / 0.64);
          }

          // Paper-stack depth: cards beneath subtly tuck up (-10px per layer) and scale down
          let buried = 0;
          for (let j = idx + 1; j < n; j++) {
            const nextLocal = clamp01M((globalP - j * slot) / slot);
            buried += easeOutCubicM(clamp01M(nextLocal / 0.26));
          }
          if (buried > 0) {
            const clampedBuried = Math.min(buried, 2.5);
            scale -= clampedBuried * 0.028;
            yOffset -= clampedBuried * 5.5;
            opacity = buried >= 2.8 ? 0 : Math.max(0.25, 1 - Math.max(0, buried - 1.5) * 0.55);
          }
        }

        item.card.style.opacity = opacity.toFixed(3);
        item.card.style.transform = `translate3d(0, ${yOffset.toFixed(1)}px, 0) scale(${scale.toFixed(3)})`;
        item.step.style.pointerEvents = opacity > 0.6 ? 'auto' : 'none';

        const chartP = easeOutCubicM(chartRaw);
        if (item.progressBar) {
          item.progressBar.style.width = `${(chartP * 100).toFixed(1)}%`;
        }

        item.drawLines.forEach((line) => {
          line.style.strokeDashoffset = (100 * (1 - chartP)).toFixed(2);
        });

        item.drawAreas.forEach((area) => {
          area.style.opacity = clamp01M((chartP - 0.12) / 0.88).toFixed(3);
        });

        item.dotGroups.forEach((g) => {
          g.style.opacity = clamp01M((chartP - 0.32) / 0.58).toFixed(3);
        });

        item.kpiBars.forEach((bar, i) => {
          const target = parseFloat(bar.style.getPropertyValue('--target')) || 0;
          const bp = easeOutCubicM(clamp01M((chartRaw - i * 0.1) / 0.7));
          bar.style.width = `${(target * bp).toFixed(2)}%`;
        });

        item.donutSlices.forEach((slice, i) => {
          const seg = parseFloat(slice.style.getPropertyValue('--seg')) || 0;
          const total = Math.max(item.donutSlices.length, 1);
          const stagger = ((i % 14) / Math.min(total, 14)) * 0.28;
          const sp = easeOutCubicM(clamp01M((chartRaw - stagger) / 0.7));
          slice.style.strokeDasharray = `${(seg * sp).toFixed(2)} 100`;
        });

        item.countEls.forEach((ce) => {
          const val = ce.target * chartP;
          const formatted = ce.dec > 0
            ? val.toFixed(ce.dec).replace('.', ',')
            : Math.round(val).toString();
          ce.el.textContent = formatted + ce.suffix;
        });

        item.card.classList.toggle('chart-done', chartRaw >= 0.96);
      });

      // Highlight active card pill in .mgmt-nav
      if (mgmtNavBtns.length) {
        let activeIdx = 0;
        if (isMobile) {
          let bestDist = Infinity;
          stepData.forEach((item, idx) => {
            const d = Math.abs(item.step.getBoundingClientRect().top - vh * 0.28);
            if (d < bestDist) { bestDist = d; activeIdx = idx; }
          });
        } else {
          activeIdx = Math.min(n - 1, Math.max(0, Math.floor(globalP * n)));
        }
        mgmtNavBtns.forEach((btn, idx) => {
          btn.classList.toggle('is-active', idx === activeIdx);
          btn.setAttribute('aria-current', idx === activeIdx ? 'true' : 'false');
        });
      }
    }

    // Clickable pills jump directly to chosen card
    mgmtNavBtns.forEach((btn) => {
      btn.addEventListener('click', () => {
        const idx = parseInt(btn.getAttribute('data-mgmt-go') || '0', 10);
        if (window.innerWidth <= 720) {
          const targetStep = stepData[idx]?.step;
          if (targetStep) targetStep.scrollIntoView({ behavior: 'smooth', block: 'start' });
          return;
        }
        const runway = getDeckRunway();
        const n = stepData.length || 1;
        const targetPct = (idx + 0.88) / n;
        window.scrollTo({ top: mgmtSection.offsetTop + runway * targetPct, behavior: 'smooth' });
      });
    });

    // If arriving directly at #mgmt-* from a detail page, scroll to that card's completed stack position
    const initHash = window.location.hash.replace('#', '');
    if (initHash && /^mgmt-/.test(initHash) && window.innerWidth > 720) {
      const idx = stepData.findIndex((s) => s.step.id === initHash);
      if (idx >= 0) {
        requestAnimationFrame(() => {
          const runway = getDeckRunway();
          const n = stepData.length || 1;
          const targetPct = (idx + 0.88) / n;
          window.scrollTo({ top: mgmtSection.offsetTop + runway * targetPct, behavior: 'auto' });
          updateMgmtScroll();
        });
      }
    }

    function requestMgmtUpdate() {
      if (mgmtRaf) return;
      mgmtRaf = true;
      requestAnimationFrame(updateMgmtScroll);
    }

    updateMgmtScroll();
    window.addEventListener('scroll', requestMgmtUpdate, { passive: true });
    window.addEventListener('resize', requestMgmtUpdate);
  }

  // 13. Strategic Priorities 2027: centered letter-by-letter scroll reveal + alternating left/right card slide-in
  const rencanaSection = document.getElementById('rencana');
  if (rencanaSection) {
    const rencanaHead = rencanaSection.querySelector('.section-head');
    const rencanaHeading = rencanaSection.querySelector('.section-heading h2');
    const rencanaBtn = rencanaSection.querySelector('.detail-link');
    const rencanaCards = Array.from(rencanaSection.querySelectorAll('.strategy-card')).map((card, i) => ({
      card,
      face: card.querySelector('.strategy-face'),
      dir: i % 2 === 0 ? 1 : -1, // genap (01, 03): dari kanan, ganjil (02, 04): dari kiri
    }));
    const prefersReduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    const rencanaChars = [];
    if (rencanaHeading && !prefersReduced) {
      const rawText = rencanaHeading.textContent || '';
      rencanaHeading.setAttribute('aria-label', rawText);
      rencanaHeading.textContent = '';
      for (const ch of rawText) {
        const sp = document.createElement('span');
        sp.setAttribute('aria-hidden', 'true');
        if (ch === ' ') {
          sp.className = 'ma-space';
          sp.innerHTML = '&nbsp;';
        } else {
          sp.className = 'ma-char';
          sp.textContent = ch;
          rencanaChars.push(sp);
        }
        rencanaHeading.appendChild(sp);
      }
    }

    function clamp01R(v) {
      return v < 0 ? 0 : v > 1 ? 1 : v;
    }

    function easeOutCubicR(t) {
      return 1 - Math.pow(1 - t, 3);
    }

    let rencanaRaf = false;
    function updateRencanaScroll() {
      rencanaRaf = false;
      if (prefersReduced) return;
      const vh = window.innerHeight;
      const vw = window.innerWidth;

      if (rencanaHead) {
        const hr = rencanaHead.getBoundingClientRect();
        const headRaw = clamp01R((vh * 0.92 - hr.top) / Math.max(vh * 0.58, 280));
        const totalChars = rencanaChars.length || 1;
        rencanaChars.forEach((sp, i) => {
          const start = (i / totalChars) * 0.62;
          const p = easeOutCubicR(clamp01R((headRaw - start) / 0.28));
          sp.style.opacity = p.toFixed(3);
          sp.style.transform = `translate3d(0, ${((1 - p) * 30).toFixed(1)}px, 0) scale(${(0.92 + 0.08 * p).toFixed(3)})`;
        });
        if (rencanaBtn) {
          const lp = easeOutCubicR(clamp01R((headRaw - 0.55) / 0.4));
          rencanaBtn.style.opacity = lp.toFixed(3);
          rencanaBtn.style.transform = lp >= 0.999 ? '' : `translate3d(0, ${((1 - lp) * 18).toFixed(1)}px, 0)`;
        }
      }

      // Alternating right/left slide-in for strategy cards on scroll
      const maxOffset = vw <= 720 ? 56 : Math.min(Math.max(vw * 0.085, 84), 140);
      const startTop = vh * 0.96;
      const endTop = vh * 0.46;
      const span = Math.max(startTop - endTop, 220);

      rencanaCards.forEach(({ card, face, dir }) => {
        if (!face) return;
        const rect = card.getBoundingClientRect();
        const raw = clamp01R((startTop - rect.top) / span);
        const p = easeOutCubicR(raw);

        if (p >= 0.999) {
          card.classList.remove('is-entering');
          face.style.opacity = '1';
          face.style.transform = '';
        } else {
          card.classList.add('is-entering');
          const x = dir * (1 - p) * maxOffset;
          const scale = 0.97 + 0.03 * p;
          face.style.opacity = p.toFixed(3);
          face.style.transform = `translate3d(${x.toFixed(1)}px, 0, 0) scale(${scale.toFixed(3)})`;
        }
      });
    }

    function requestRencanaUpdate() {
      if (rencanaRaf) return;
      rencanaRaf = true;
      requestAnimationFrame(updateRencanaScroll);
    }

    updateRencanaScroll();
    window.addEventListener('scroll', requestRencanaUpdate, { passive: true });
    window.addEventListener('resize', requestRencanaUpdate);
  }

  // 14. Closing section (#penutup) spiral scroll-in reveal
  const penutupSection = document.getElementById('penutup');
  if (penutupSection) {
    const endHalo = penutupSection.querySelector('.end-halo');
    const prefersReducedP = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    if (endHalo && !prefersReducedP) {
      const ellipses = Array.from(endHalo.querySelectorAll('ellipse')).map((el) => {
        const baseOpacity = parseFloat(el.getAttribute('opacity') || '0.1');
        el.setAttribute('pathLength', '100');
        el.style.strokeDasharray = '100';
        el.style.strokeDashoffset = '100';
        return { el, baseOpacity };
      });
      const haloDots = Array.from(endHalo.querySelectorAll('i'));

      function clamp01P(v) {
        return v < 0 ? 0 : v > 1 ? 1 : v;
      }

      function easeOutCubicP(t) {
        return 1 - Math.pow(1 - t, 3);
      }

      let penutupRaf = false;
      function updatePenutupScroll() {
        penutupRaf = false;
        const vh = window.innerHeight;
        const rect = penutupSection.getBoundingClientRect();
        // Progress 0 as #penutup enters bottom of viewport, 1 before reaching footer
        const raw = clamp01P((vh * 0.96 - rect.top) / Math.max(vh * 0.88, 360));
        const p = easeOutCubicP(raw);

        // Whole spiral rotates in, expands from center, and fades in
        const scale = 0.72 + 0.28 * p;
        const rot = -18 * (1 - p);
        endHalo.style.opacity = clamp01P(raw / 0.35).toFixed(3);
        endHalo.style.transform =
          p >= 0.999 ? '' : `rotate(${rot.toFixed(2)}deg) scale(${scale.toFixed(3)})`;

        // Each concentric ring draws itself in staggered from inner to outer
        const total = Math.max(ellipses.length - 1, 1);
        ellipses.forEach(({ el, baseOpacity }, i) => {
          const start = (i / total) * 0.38;
          const rp = easeOutCubicP(clamp01P((raw - start) / 0.62));
          el.style.strokeDashoffset = (100 * (1 - rp)).toFixed(2);
          el.style.opacity = (baseOpacity * rp).toFixed(3);
        });

        // Orbit glow dots scale in after rings begin drawing (without overriding @keyframes spark)
        haloDots.forEach((dot, i) => {
          const dp = easeOutCubicP(clamp01P((raw - (0.42 + i * 0.1)) / 0.36));
          dot.style.scale = dp >= 0.999 ? '' : (0.15 + 0.85 * dp).toFixed(3);
        });
      }

      function requestPenutupUpdate() {
        if (penutupRaf) return;
        penutupRaf = true;
        requestAnimationFrame(updatePenutupScroll);
      }

      updatePenutupScroll();
      window.addEventListener('scroll', requestPenutupUpdate, { passive: true });
      window.addEventListener('resize', requestPenutupUpdate);
    }
  }
})();
