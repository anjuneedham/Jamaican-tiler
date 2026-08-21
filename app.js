/* ==========================================================================
   Jamaican Tiler — estimator + page behaviour. No dependencies.
   ========================================================================== */
(function () {
  'use strict';

  // ── EDIT THESE RATES ONLY ──────────────────────────────
  const RATES = {
    base:      { floor: 0, bathroom: 0, kitchen: 0, countertop: 0, outdoor: 0 }, // J$ per sq ft, labour
    finish:    { ceramic: 1.0, porcelain: 1.15, largeFormat: 1.35, unsure: 1.1 }, // multiplier
    demolition: 0,        // J$ per sq ft added when old tile must come up
    minimumJob: 0,        // J$ floor for any job
    spreadLow: 0.85, spreadHigh: 1.20   // the range shown around the midpoint
  };
  // ───────────────────────────────────────────────────────

  // ── EDIT THESE TOO: what "small / medium / large" means in sq ft ───────
  const SIZE_BUCKETS = { Small: 45, Medium: 110, Large: 240 };

  // ── EDIT THESE: the client's real contact details ──────────────────────
  const CONFIG = {
    whatsapp: '8765551234',              // digits only, country code first
    business: 'Jamaican Tiler'
  };
  // ───────────────────────────────────────────────────────

  const ratesReady = Object.values(RATES.base).some(function (v) { return v > 0; });
  if (!ratesReady) {
    console.warn(
      '%c⚠ JAMAICAN TILER — RATES NOT SET',
      'background:#C8933A;color:#14161A;font-weight:bold;padding:2px 6px',
      '\nEvery value in RATES.base is still 0, so the estimator cannot show a J$ range.' +
      '\nOpen app.js, fill in the real J$ per-sq-ft labour rates, demolition rate and minimumJob, then redeploy.' +
      '\nUntil then the form still captures leads — it just shows a "range on the way" message instead of numbers.'
    );
  }

  const $  = function (s, c) { return (c || document).querySelector(s); };
  const $$ = function (s, c) { return Array.prototype.slice.call((c || document).querySelectorAll(s)); };

  // Webfonts were parked on media="print" so they never block the first paint.
  const wf = document.getElementById('webfonts');
  if (wf) wf.media = 'all';

  document.documentElement.classList.remove('no-js');
  document.documentElement.classList.add('js');

  const yearEl = $('#year');
  if (yearEl) yearEl.textContent = String(new Date().getFullYear());

  // ── Source tracking: ?src=tiktok-bio → sessionStorage → hidden field ────
  (function source() {
    const field = $('#f-source');
    if (!field) return;
    let src = 'direct';
    try {
      const fromUrl = new URLSearchParams(location.search).get('src');
      if (fromUrl) sessionStorage.setItem('jt_src', fromUrl.slice(0, 60));
      src = sessionStorage.getItem('jt_src') || fromUrl || 'direct';
    } catch (e) { /* private mode — fall back to direct */ }
    field.value = src;
    const page = $('#f-page');
    if (page) page.value = location.href.split('#')[0];
  }());

  // ── Smooth scroll to the estimator ─────────────────────────────────────
  $$('[data-scroll]').forEach(function (a) {
    a.addEventListener('click', function (e) {
      const target = $(a.getAttribute('href'));
      if (!target) return;
      e.preventDefault();
      target.scrollIntoView({ behavior: 'smooth', block: 'start' });
      const first = $('.step.is-active input, .step.is-active select', target);
      if (first) setTimeout(function () { first.focus({ preventScroll: true }); }, 450);
    });
  });

  // ── Sticky mobile bar: show once the hero is behind us ──────────────────
  (function mobileBar() {
    const bar = $('#mobile-bar'), hero = $('.hero');
    if (!bar || !hero || !('IntersectionObserver' in window)) return;
    new IntersectionObserver(function (entries) {
      const past = !entries[0].isIntersecting;
      bar.classList.toggle('is-visible', past);
      bar.setAttribute('aria-hidden', past ? 'false' : 'true');
    }, { rootMargin: '-60px 0px 0px 0px' }).observe(hero);
  }());

  // ── Fade-and-rise on section headers ───────────────────────────────────
  (function reveal() {
    const items = $$('.reveal');
    if (!items.length || !('IntersectionObserver' in window)) return;
    const io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting) { en.target.classList.add('is-in'); io.unobserve(en.target); }
      });
    }, { rootMargin: '0px 0px -12% 0px' });
    items.forEach(function (el) { io.observe(el); });
  }());

  // ── The estimator ──────────────────────────────────────────────────────
  const form = $('#estimate-form');
  if (!form) return;

  const steps    = $$('.step', form);
  const fill     = $('#progress-fill');
  const progText = $('#progress-text');
  const result   = $('#result');
  let current = 0;

  function showStep(i, focus) {
    current = Math.max(0, Math.min(i, steps.length - 1));
    steps.forEach(function (s, n) { s.classList.toggle('is-active', n === current); });
    if (fill) fill.style.width = ((current + 1) / steps.length * 100) + '%';
    if (progText) progText.textContent = 'Step ' + (current + 1) + ' of ' + steps.length;
    if (focus !== false) {
      const step = steps[current];
      const target = $('input:not([type=hidden]), select', step) || step;
      const top = form.getBoundingClientRect().top + window.scrollY - 90;
      if (window.scrollY > top + 60) window.scrollTo({ top: top, behavior: 'smooth' });
      try { target.focus({ preventScroll: true }); } catch (e) {}
    }
  }

  function err(step, on, msg) {
    const p = $('[data-err]', step);
    if (!p) return;
    if (msg) p.textContent = msg;
    p.hidden = !on;
  }

  function val(name) {
    const el = form.elements[name];
    if (!el) return '';
    if (!el.tagName && typeof el.length === 'number') { // a radio group
      const picked = Array.prototype.filter.call(el, function (r) { return r.checked; })[0];
      return picked ? picked.value : '';
    }
    return (el.value || '').trim();
  }

  // Step 2: swap the size panels
  const sizePanels = $$('.size-panel', form);
  function syncSizeMode() {
    const mode = val('size_mode');
    sizePanels.forEach(function (p) { p.hidden = p.getAttribute('data-panel') !== mode; });
  }
  $$('input[name="size_mode"]', form).forEach(function (r) { r.addEventListener('change', syncSizeMode); });
  syncSizeMode();

  // Live "that's about X sq ft" hint
  const hint = $('#area-hint');
  ['f-len', 'f-wid'].forEach(function (id) {
    const el = $('#' + id);
    if (el) el.addEventListener('input', function () {
      const a = area();
      if (hint) hint.textContent = a ? 'That’s about ' + Math.round(a) + ' sq ft.' : '';
    });
  });

  function area() {
    const mode = val('size_mode');
    if (mode === 'Square feet') return Math.max(0, parseFloat(val('sqft')) || 0);
    if (mode === 'Not sure')    return SIZE_BUCKETS[val('size_bucket')] || 0;
    const l = parseFloat(val('length_ft')) || 0, w = parseFloat(val('width_ft')) || 0;
    return Math.max(0, l * w);
  }

  function validate(i) {
    const step = steps[i];
    err(step, false);
    if (i === 0) {
      if (!val('project')) { err(step, true, 'Pick one to continue.'); return false; }
      return true;
    }
    if (i === 1) {
      if (!area()) {
        err(step, true, val('size_mode') === 'Not sure'
          ? 'Choose small, medium or large.'
          : 'Enter the size — or switch to “Not sure”.');
        return false;
      }
      return true;
    }
    if (i === 2) { if (!val('finish'))     { err(step, true, 'Pick one to continue.'); return false; } return true; }
    if (i === 3) { if (!val('demolition')) { err(step, true, 'Pick one to continue.'); return false; } return true; }
    if (i === 4) {
      const required = ['f-name', 'f-phone', 'f-email', 'f-parish', 'f-timeline'];
      let ok = true, firstBad = null;
      required.forEach(function (id) {
        const el = $('#' + id);
        const good = el.checkValidity() && el.value.trim() !== '' &&
                     (id !== 'f-phone' || el.value.replace(/\D/g, '').length >= 7);
        el.setAttribute('aria-invalid', good ? 'false' : 'true');
        if (!good && !firstBad) firstBad = el;
        ok = ok && good;
      });
      if (!ok) {
        err(step, true, 'Check the highlighted fields — we need a working number and email to send your estimate.');
        if (firstBad) firstBad.focus();
      }
      return ok;
    }
    return true;
  }

  $$('[data-next]', form).forEach(function (b) {
    b.addEventListener('click', function () { if (validate(current)) showStep(current + 1); });
  });
  $$('[data-prev]', form).forEach(function (b) {
    b.addEventListener('click', function () { showStep(current - 1); });
  });

  // Enter key advances instead of submitting early
  form.addEventListener('keydown', function (e) {
    if (e.key === 'Enter' && current < steps.length - 1 && e.target.tagName !== 'BUTTON') {
      e.preventDefault();
      if (validate(current)) showStep(current + 1);
    }
  });

  // Picking a card on a single-choice step nudges you forward
  [0, 2, 3].forEach(function (i) {
    $$('input[type="radio"]', steps[i]).forEach(function (r) {
      r.addEventListener('change', function () {
        err(steps[i], false);
        setTimeout(function () { if (current === i) showStep(i + 1); }, 260);
      });
    });
  });

  // ── The calculation ────────────────────────────────────────────────────
  const PROJECT_KEY = {
    'Floor': 'floor', 'Bathroom / Shower': 'bathroom', 'Kitchen / Backsplash': 'kitchen',
    'Countertop': 'countertop', 'Outdoor / Patio': 'outdoor'
  };
  const FINISH_KEY = {
    'Standard ceramic': 'ceramic', 'Porcelain': 'porcelain',
    'Large-format / feature': 'largeFormat', 'Not sure yet': 'unsure'
  };

  function estimate() {
    const sqft = area();
    const base = RATES.base[PROJECT_KEY[val('project')]] || 0;
    const mult = RATES.finish[FINISH_KEY[val('finish')]] || 1;
    const demo = val('demolition') === 'Yes' ? RATES.demolition : 0;
    let mid = sqft * (base * mult + demo);
    if (mid < RATES.minimumJob) mid = RATES.minimumJob;
    return {
      sqft: sqft,
      low:  Math.round(mid * RATES.spreadLow  / 500) * 500,
      high: Math.round(mid * RATES.spreadHigh / 500) * 500
    };
  }

  function money(n) { return 'J$' + n.toLocaleString('en-JM', { maximumFractionDigits: 0 }); }

  // ── Submit ─────────────────────────────────────────────────────────────
  function onSubmit(e) {
    if (!validate(4)) { e.preventDefault(); return; }

    const est = estimate();
    $('#f-area').value = est.sqft ? Math.round(est.sqft) : '';
    $('#f-low').value  = est.high > 0 ? est.low  : 'rates-not-set';
    $('#f-high').value = est.high > 0 ? est.high : 'rates-not-set';

    // No fetch available → let the browser post it the old-fashioned way.
    if (typeof fetch !== 'function') return;

    e.preventDefault();
    const btn = $('button[type="submit"]', form);
    if (btn) { btn.disabled = true; btn.textContent = 'Sending…'; }

    fetch('/', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams(new FormData(form)).toString()
    })
      .then(function (r) { if (!r.ok) throw new Error('Netlify responded ' + r.status); })
      .catch(function (e2) {
        console.error('Form POST failed — falling back to a normal submit.', e2);
        form.removeEventListener('submit', onSubmit);
        HTMLFormElement.prototype.submit.call(form); // still reaches Netlify Forms
      });

    render(est);
  }
  form.addEventListener('submit', onSubmit);

  function render(est) {
    const name    = val('name').split(' ')[0] || 'there';
    const project = val('project'), finish = val('finish');
    const sqft    = est.sqft ? Math.round(est.sqft) + ' sq ft' : 'your space';
    const priced  = est.high > 0;

    $('#result-range').textContent = priced
      ? money(est.low) + ' – ' + money(est.high)
      : 'Your range is on the way';

    $('#result-meta').textContent = priced
      ? project + ' · ' + sqft + ' · ' + finish + (val('demolition') === 'Yes' ? ' · old tile removed' : '')
      : 'Thanks ' + name + ' — we have your details (' + project + ' · ' + sqft + ') and will send your J$ range by WhatsApp shortly.';

    const msg =
      'Hi ' + CONFIG.business + ', I just used the estimator on your site.\n\n' +
      'Name: ' + val('name') + '\n' +
      'Parish: ' + val('parish') + '\n' +
      'Job: ' + project + '\n' +
      'Size: ' + sqft + '\n' +
      'Finish: ' + finish + '\n' +
      'Old tile to remove: ' + val('demolition') + '\n' +
      'Start: ' + val('timeline') + '\n' +
      (priced ? 'Estimate shown: ' + money(est.low) + ' – ' + money(est.high) + '\n' : '') +
      '\nCan we book a site visit?';

    $('#result-whatsapp').href = 'https://wa.me/' + CONFIG.whatsapp + '?text=' + encodeURIComponent(msg);

    steps.forEach(function (s) { s.classList.remove('is-active'); s.style.display = 'none'; });
    const prog = $('#progress'); if (prog) prog.hidden = true;
    result.hidden = false;
    result.scrollIntoView({ behavior: 'smooth', block: 'center' });
    result.focus({ preventScroll: true });
  }

  showStep(0, false);
}());
