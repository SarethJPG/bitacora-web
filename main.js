/* ==========================================================================
   BITÁCORA · REPORTE ACADÉMICO
   main.js
   - Nav móvil, contadores animados, acordeones, tabs
   - Hábitos y plan con localStorage
   - Gráficas con Chart.js (bar, doughnut, radar)
   - Reveal on scroll con IntersectionObserver
   ========================================================================== */
(function () {
  'use strict';

  /* ===== Helpers ===== */
  const $  = (sel, ctx = document) => ctx.querySelector(sel);
  const $$ = (sel, ctx = document) => Array.from(ctx.querySelectorAll(sel));

  const prefersReducedMotion =
    window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ===== Paleta para Chart.js ===== */
  const COLORS = {
    green:         '#34d399',
    greenBright:   '#4ade80',
    purple:        '#a78bfa',
    purpleBright:  '#c4b5fd',
    text:          '#f1f5f2',
    textSoft:      '#c2cbc5',
    textMuted:     '#7f8f86',
    grid:          'rgba(255, 255, 255, 0.06)',
    tooltipBg:     '#151c19',
    tooltipBorder: 'rgba(255, 255, 255, 0.12)',
  };

  /* ===== Claves de storage ===== */
  const STORAGE = {
    habits: 'bitacora.habits.v1',
    plan:   'bitacora.plan.v1',
  };

  /* Lee un objeto JSON del localStorage; nunca lanza. */
  function readStore(key) {
    try {
      const raw = localStorage.getItem(key);
      return raw ? JSON.parse(raw) : {};
    } catch {
      return {};
    }
  }

  /* Escribe un objeto JSON; si localStorage está bloqueado, no rompe. */
  function writeStore(key, value) {
    try {
      localStorage.setItem(key, JSON.stringify(value));
    } catch {
      /* modo privado / cuota llena: no-op */
    }
  }

  /* ======================================================================
     1. NAV MÓVIL
     ====================================================================== */
  function initNav() {
    const toggle = $('#navToggle');
    const nav    = $('.main-nav');
    if (!toggle || !nav) return;

    const setOpen = (open) => {
      nav.classList.toggle('is-open', open);
      toggle.setAttribute('aria-expanded', String(open));
    };

    toggle.addEventListener('click', () => {
      setOpen(!nav.classList.contains('is-open'));
    });

    /* Cierra al hacer click en un enlace del menú */
    $$('.main-nav a').forEach((link) => {
      link.addEventListener('click', () => setOpen(false));
    });

    /* Cierra al hacer click fuera */
    document.addEventListener('click', (e) => {
      if (!nav.classList.contains('is-open')) return;
      if (nav.contains(e.target) || toggle.contains(e.target)) return;
      setOpen(false);
    });

    /* Cierra al pasar a desktop */
    let rafId = 0;
    window.addEventListener('resize', () => {
      cancelAnimationFrame(rafId);
      rafId = requestAnimationFrame(() => {
        if (window.innerWidth > 900) setOpen(false);
      });
    });
  }

  /* ======================================================================
     2. CONTADORES ANIMADOS
     ====================================================================== */
  function animateCounter(el) {
    const raw = el.getAttribute('data-counter');
    const target = parseFloat(raw);
    if (!isFinite(target)) return;

    const suffix   = el.getAttribute('data-suffix') || '';
    const decimals = (raw.split('.')[1] || '').length;
    const format   = (v) => v.toFixed(decimals) + suffix;

    if (prefersReducedMotion) {
      el.textContent = format(target);
      return;
    }

    const duration = 1400;
    const start = performance.now();

    const tick = (now) => {
      const t = Math.min(1, (now - start) / duration);
      const eased = 1 - Math.pow(1 - t, 3); /* easeOutCubic */
      el.textContent = format(target * eased);
      if (t < 1) requestAnimationFrame(tick);
      else el.textContent = format(target);
    };
    requestAnimationFrame(tick);
  }

  function initCounters() {
    const counters = $$('[data-counter]');
    if (!counters.length) return;

    if (!('IntersectionObserver' in window)) {
      counters.forEach(animateCounter);
      return;
    }

    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            animateCounter(entry.target);
            io.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.4 }
    );
    counters.forEach((c) => io.observe(c));
  }

  /* ======================================================================
     3. ACORDEONES
     ====================================================================== */
  function initAccordions() {
    $$('.accordion-item').forEach((item) => {
      const trigger = $('.accordion-trigger', item);
      const panel   = $('.accordion-panel', item);
      if (!trigger || !panel) return;

      /* Quitamos hidden para permitir búsqueda y lectura del contenido.
         La visibilidad la controla CSS vía .is-open (max-height + opacity). */
      if (panel.hidden) panel.hidden = false;

      trigger.addEventListener('click', () => {
        const isOpen = item.classList.toggle('is-open');
        trigger.setAttribute('aria-expanded', String(isOpen));
      });
    });
  }

  /* ======================================================================
     4. TABS (accesibles)
     ====================================================================== */
  function initTabs() {
    const tabs = $$('.tab[role="tab"]');
    if (!tabs.length) return;

    const tabList = tabs[0].parentElement;
    if (!tabList) return;

    const activate = (tab) => {
      const targetId = tab.getAttribute('aria-controls');
      const panel = targetId ? document.getElementById(targetId) : null;

      tabs.forEach((t) => {
        const isTarget = t === tab;
        t.classList.toggle('is-active', isTarget);
        t.setAttribute('aria-selected', String(isTarget));
        t.setAttribute('tabindex', isTarget ? '0' : '-1');
      });

      if (panel && panel.parentElement) {
        $$('.tab-panel', panel.parentElement).forEach((p) => {
          const show = p === panel;
          p.classList.toggle('is-active', show);
          if (show) p.removeAttribute('hidden');
          else p.setAttribute('hidden', '');
        });
      }
    };

    tabs.forEach((tab) => {
      if (!tab.hasAttribute('tabindex')) {
        tab.setAttribute(
          'tabindex',
          tab.classList.contains('is-active') ? '0' : '-1'
        );
      }

      tab.addEventListener('click', () => activate(tab));

      tab.addEventListener('keydown', (e) => {
        const idx = tabs.indexOf(tab);
        let target = null;

        if (e.key === 'ArrowRight') {
          target = tabs[(idx + 1) % tabs.length];
        } else if (e.key === 'ArrowLeft') {
          target = tabs[(idx - 1 + tabs.length) % tabs.length];
        } else if (e.key === 'Home') {
          target = tabs[0];
        } else if (e.key === 'End') {
          target = tabs[tabs.length - 1];
        }

        if (target) {
          e.preventDefault();
          activate(target);
          target.focus();
        }
      });
    });
  }

  /* ======================================================================
     5. HÁBITOS (localStorage)
     ====================================================================== */
  function initHabits() {
    const listKeep = $('#listKeep');
    const listDrop = $('#listDrop');
    if (!listKeep || !listDrop) return;

    const items = $$('.habit-item', listKeep).concat($$('.habit-item', listDrop));
    const store = readStore(STORAGE.habits);

    items.forEach((item) => {
      const key   = item.getAttribute('data-habit');
      const input = $('input[type="checkbox"]', item);
      if (!key || !input) return;

      if (store[key]) input.checked = true;

      input.addEventListener('change', () => {
        store[key] = input.checked;
        writeStore(STORAGE.habits, store);
        updateProgress('.habit-item input[type="checkbox"]', 'habitsProgressLabel', 'habitsProgressBar', 'habitsProgressFill');
      });
    });

    updateProgress('.habit-item input[type="checkbox"]', 'habitsProgressLabel', 'habitsProgressBar', 'habitsProgressFill');
  }

  /* ======================================================================
     6. PLAN (localStorage)
     ====================================================================== */
  function initPlan() {
    const timeline = $('#planTimeline');
    if (!timeline) return;

    const items = $$('.timeline-item', timeline);
    const store = readStore(STORAGE.plan);

    items.forEach((item) => {
      const key   = item.getAttribute('data-step');
      const input = $('input[type="checkbox"]', item);
      if (!key || !input) return;

      if (store[key]) input.checked = true;

      input.addEventListener('change', () => {
        store[key] = input.checked;
        writeStore(STORAGE.plan, store);
        updateProgress('.timeline-item input[type="checkbox"]', 'planProgressLabel', 'planProgressBar', 'planProgressFill');
      });
    });

    updateProgress('.timeline-item input[type="checkbox"]', 'planProgressLabel', 'planProgressBar', 'planProgressFill');
  }

  /* Actualiza label, aria-valuenow y ancho del fill de una barra de progreso. */
  function updateProgress(selector, labelId, barId, fillId) {
    const all = $$(selector);
    const total = all.length;
    const checked = all.filter((i) => i.checked).length;
    const pct = total ? Math.round((checked / total) * 100) : 0;

    const label = document.getElementById(labelId);
    const bar   = document.getElementById(barId);
    const fill  = document.getElementById(fillId);

    if (label) label.textContent = checked + ' / ' + total;
    if (bar)   bar.setAttribute('aria-valuenow', String(pct));
    if (fill)  fill.style.width = pct + '%';
  }

  /* ======================================================================
     7. GRÁFICAS (Chart.js)
     ====================================================================== */
  function initCharts() {
    if (typeof window.Chart === 'undefined') return;

    Chart.defaults.color = COLORS.textSoft;
    Chart.defaults.font.family = "'Inter', system-ui, -apple-system, sans-serif";
    Chart.defaults.font.size = 12;

    initChartPersonal();
    initChartLiderazgo();
    initChartCompetencias();
  }

  /* --- 7.1 Barras horizontales: frecuencia temática (bitácora personal) --- */
  function initChartPersonal() {
    const canvas = document.getElementById('chartPersonal');
    if (!canvas) return;

    /* Categorías agregadas: coinciden con la "Lectura de los indicadores".
       No se exponen temas íntimos; solo ejes observables del análisis. */
    const data = [
      { label: 'Académico',                  value: 87.5 },
      { label: 'Gestión del tiempo',         value: 75   },
      { label: 'Social / trabajo en equipo', value: 75   },
      { label: 'Estrés / autocrítica',       value: 62.5 },
      { label: 'Bienestar (rutina, ejercicio)', value: 62.5 },
      { label: 'Ocio regulado',              value: 50   },
      { label: 'Iniciativa / proyectos',     value: 50   },
      { label: 'Finanzas / presupuesto',     value: 37.5 },
      { label: 'Familia / corresponsabilidad', value: 37.5 },
      { label: 'Documentación de aprendizajes', value: 25 },
    ];

    const baseGreen  = 'rgba(52, 211, 153, 0.78)';
    const basePurple = 'rgba(167, 139, 250, 0.78)';

    new Chart(canvas, {
      type: 'bar',
      data: {
        labels: data.map((d) => d.label),
        datasets: [
          {
            label: '% de entradas',
            data: data.map((d) => d.value),
            backgroundColor: (ctx) =>
              ctx.dataIndex % 2 === 0 ? baseGreen : basePurple,
            hoverBackgroundColor: (ctx) =>
              ctx.dataIndex % 2 === 0 ? COLORS.green : COLORS.purple,
            borderRadius: 6,
            borderSkipped: false,
            maxBarThickness: 22,
          },
        ],
      },
      options: {
        indexAxis: 'y',
        responsive: true,
        maintainAspectRatio: false,
        animation: prefersReducedMotion
          ? false
          : { duration: 900, easing: 'easeOutQuart' },
        plugins: {
          legend: { display: false },
          tooltip: {
            backgroundColor: COLORS.tooltipBg,
            borderColor: COLORS.tooltipBorder,
            borderWidth: 1,
            padding: 10,
            titleColor: COLORS.text,
            bodyColor: COLORS.textSoft,
            displayColors: false,
            callbacks: {
              label: (ctx) => ctx.parsed.x + '% de entradas',
            },
          },
        },
        scales: {
          x: {
            beginAtZero: true,
            max: 100,
            grid: { color: COLORS.grid, drawTicks: false },
            border: { display: false },
            ticks: {
              color: COLORS.textMuted,
              padding: 8,
              callback: (v) => v + '%',
            },
          },
          y: {
            grid: { display: false },
            border: { display: false },
            ticks: {
              color: COLORS.textSoft,
              font: { size: 11.5 },
              padding: 8,
            },
          },
        },
      },
    });
  }

  /* --- 7.2 Doughnut: temas de liderazgo --- */
  function initChartLiderazgo() {
    const canvas = document.getElementById('chartLiderazgo');
    if (!canvas) return;

    const data = [
      { label: 'Autoconocimiento y estilos', value: 50   },
      { label: 'Trabajo en equipo (5C)',     value: 25   },
      { label: 'Comunicación asertiva',      value: 25   },
      { label: 'Motivación',                 value: 12.5 },
      { label: 'Sistemas y software',        value: 12.5 },
      { label: 'Herramientas de análisis',   value: 12.5 },
    ];

    const palette = [
      'rgba(52, 211, 153, 0.88)',
      'rgba(74, 222, 128, 0.88)',
      'rgba(167, 139, 250, 0.88)',
      'rgba(196, 181, 253, 0.88)',
      'rgba(52, 211, 153, 0.55)',
      'rgba(167, 139, 250, 0.55)',
    ];

    new Chart(canvas, {
      type: 'doughnut',
      data: {
        labels: data.map((d) => d.label),
        datasets: [
          {
            data: data.map((d) => d.value),
            backgroundColor: palette,
            borderColor: COLORS.tooltipBg,
            borderWidth: 3,
            hoverOffset: 8,
          },
        ],
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        cutout: '62%',
        animation: prefersReducedMotion
          ? false
          : { animateRotate: true, duration: 1000 },
        plugins: {
          legend: {
            position: 'bottom',
            labels: {
              color: COLORS.textSoft,
              boxWidth: 10,
              boxHeight: 10,
              padding: 12,
              font: { size: 11.5 },
              usePointStyle: true,
              pointStyle: 'circle',
            },
          },
          tooltip: {
            backgroundColor: COLORS.tooltipBg,
            borderColor: COLORS.tooltipBorder,
            borderWidth: 1,
            padding: 10,
            titleColor: COLORS.text,
            bodyColor: COLORS.textSoft,
            callbacks: {
              label: (ctx) => ctx.parsed + '% de entradas',
            },
          },
        },
      },
    });
  }

  /* --- 7.3 Radar: competencias --- */
  function initChartCompetencias() {
    const canvas = document.getElementById('chartCompetencias');
    if (!canvas) return;

    /* Se muestran las seis dimensiones visibles en la rúbrica
       más dos dimensiones complementarias mencionadas en los patrones,
       para que el perfil radial conserve profundidad analítica. */
    const labels = [
      'Autoconciencia',
      'Reflexión escrita',
      'Iniciativa',
      'Organización personal',
      'Comunicación asertiva',
      'Gestión emocional',
      'Constancia académica',
      'Autocuidado',
    ];
    const values = [9, 9, 8, 6, 6, 5, 5, 5];

    new Chart(canvas, {
      type: 'radar',
      data: {
        labels: labels,
        datasets: [
          {
            label: 'Nota / 10',
            data: values,
            backgroundColor: 'rgba(52, 211, 153, 0.18)',
            borderColor: COLORS.green,
            borderWidth: 2,
            pointBackgroundColor: COLORS.green,
            pointBorderColor: COLORS.tooltipBg,
            pointBorderWidth: 2,
            pointRadius: 4,
            pointHoverRadius: 6,
            pointHoverBackgroundColor: COLORS.purple,
            pointHoverBorderColor: COLORS.tooltipBg,
          },
        ],
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        animation: prefersReducedMotion ? false : { duration: 1000 },
        plugins: {
          legend: { display: false },
          tooltip: {
            backgroundColor: COLORS.tooltipBg,
            borderColor: COLORS.tooltipBorder,
            borderWidth: 1,
            padding: 10,
            titleColor: COLORS.text,
            bodyColor: COLORS.textSoft,
            displayColors: false,
            callbacks: {
              label: (ctx) => ctx.parsed.r + '/10',
            },
          },
        },
        scales: {
          r: {
            min: 0,
            max: 10,
            beginAtZero: true,
            ticks: {
              stepSize: 2,
              color: COLORS.textMuted,
              backdropColor: 'transparent',
              font: { size: 10 },
            },
            grid: { color: COLORS.grid },
            angleLines: { color: COLORS.grid },
            pointLabels: {
              color: COLORS.textSoft,
              font: { size: 11.5, weight: '500' },
            },
          },
        },
      },
    });
  }

  /* ======================================================================
     8. REVEAL ON SCROLL
     ====================================================================== */
  function initReveal() {
    if (!('IntersectionObserver' in window) || prefersReducedMotion) return;

    const sections = $$('.section:not(.hero)');
    if (!sections.length) return;

    document.body.classList.add('reveal-ready');

    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-visible');
            io.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.12, rootMargin: '0px 0px -8% 0px' }
    );

    sections.forEach((s) => io.observe(s));
  }

  /* ======================================================================
     BOOTSTRAP
     ====================================================================== */
  function init() {
    initNav();
    initCounters();
    initAccordions();
    initTabs();
    initHabits();
    initPlan();
    initCharts();
    initReveal();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init, { once: true });
  } else {
    init();
  }
})();