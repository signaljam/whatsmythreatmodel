/* ui.js — UI layer for My Threat Model: welcome/screen/question cards,
   results dashboard, print report, and the compare-with-a-friend modal. */
(() => {
  'use strict';

  const DATA = window.MTM_DATA;
  const ENG  = window.MTM_ENGINE;
  const APP  = document.getElementById('app');
  if (!APP || !DATA || !ENG) return;

  const SCREEN = DATA.SCREEN.items;
  const CATS   = DATA.CATEGORIES;
  const LABELS = [
    { v: 'not_important', t: DATA.ANSWER_LABELS.not_important },
    { v: 'somewhat',      t: DATA.ANSWER_LABELS.somewhat },
    { v: 'very',          t: DATA.ANSWER_LABELS.very }
  ];
  const CORE_TOTAL = CATS.reduce((n, c) => n + c.cores.length, 0);
  const TIER_WORDS = { relaxed: 'Relaxed', moderate: 'Moderate', strict: 'Strict' };
  const SHORT = {
    physical: 'Physical', digital: 'Digital', communications: 'Communications',
    financial: 'Financial', brokers: 'Brokers', gov: 'Government',
    health: 'Health', social: 'Social'
  };

  /* Short, second-person titles for flagged circumstances (used in the
   * recommendations modal). Keys = survey-data SCREEN item ids. */
  const FLAG_TITLES = {
    activist: 'You\u2019re an activist or organizer.',
    harmed: 'Someone is trying to harm or harass you.',
    reproductive: 'You face consequences for your reproductive or healthcare choices.',
    repressive_gov: 'Your government has repressive policies.',
    identity_targeted: 'People target you based on your identity or expression.',
    journalist: 'You report on or expose powerful people or organizations.',
    public_figure: 'You are a public figure.',
    other: 'Some situation draws heavy scrutiny to you.'
  };

  let EST = ENG.createState();
  let stream = [];
  let cursor = 0;
  let ringAnimStart = 0;
  let skipped = new Set();
  let stepCatalog = [];

  /* Session persistence: same lifetime as the survey itself — close the
   * tab and it's gone. Saved after every answer so a refresh never
   * costs progress. */
  const EST_KEY = 'mtm-est';
  function saveEst() {
    sessionStorage.setItem(EST_KEY, JSON.stringify({
      est: EST, skipped: [...skipped]
    }));
  }
  function loadEst() {
    try {
      const s = JSON.parse(sessionStorage.getItem(EST_KEY));
      if (s && s.est && Array.isArray(s.est.screen)) return s;
    } catch (e) { /* corrupted save: start fresh */ }
    return null;
  }

  /* ---------------------------------------------------------- helpers */

  /* Create an element. `cls` optional class; `txt` optional textContent
   * (set as textContent — data is never parsed as HTML, except for the
   * explicitly-marked brand heading below). */
  const el = (tag, cls, txt) => {
    const n = document.createElement(tag);
    if (cls) n.className = cls;
    if (txt !== undefined) n.textContent = txt;
    return n;
  };

  const shuffle = arr => {
    const b = arr.slice();
    for (let i = b.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [b[i], b[j]] = [b[j], b[i]];
    }
    return b;
  };

  const btn = (label, cls) =>
    el('button', 'btn' + (cls ? ' ' + cls : ''), label);

  /* Modal scroll lock: every modal calls modalOpen() on show and routes
   * its close through modalClose(), which also releases the lock. */
  const modalOpen = () => {
    document.documentElement.style.overflow = 'hidden';
    document.body.style.overflow = 'hidden';
  };
  const modalClose = (overlay, onEsc) => {
    overlay.remove();
    document.removeEventListener('keydown', onEsc);
    document.documentElement.style.overflow = '';
    document.body.style.overflow = '';
  };

  const tile = (cls, ...kids) => {
    const t = el('div', 'dash-tile ' + cls);
    kids.filter(Boolean).forEach(k => t.appendChild(k));
    return t;
  };

  /* Scroll-fade: mask the clipped edges only when content is hidden. */
  const scrollFade = node => {
    const upd = () => {
      const atTop = node.scrollTop <= 0;
      const atBot = node.scrollTop + node.clientHeight >= node.scrollHeight - 1;
      let m = '';
      if (atTop && !atBot) m = 'linear-gradient(to bottom, black calc(100% - 2rem), transparent)';
      else if (atBot && !atTop) m = 'linear-gradient(to bottom, transparent 0, black 2rem)';
      else if (!atTop && !atBot)
        m = 'linear-gradient(to bottom, transparent 0, black 2rem, black calc(100% - 2rem), transparent)';
      node.style.webkitMaskImage = m;
      node.style.maskImage = m;
    };
    node.addEventListener('scroll', upd);
    upd();
  };

  /* Make a tile behave as an accessible button: focusable, announced
   * as a button, opened by Enter/Space, named by its own text content
   * unless the caller sets a richer aria-label. onAct is the
   * click/equiv action. */
  const tileButton = (node, onAct) => {
    node.tabIndex = 0;
    node.setAttribute('role', 'button');
    node.addEventListener('click', onAct);
    node.addEventListener('keydown', e => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();   // Space would otherwise scroll the page
        onAct();
      }
    });
  };

  const confirmModal = msg => new Promise(resolve => {
    const overlay = el('div', 'modal-overlay');
    const card = el('div', 'card modal-card');
    card.appendChild(el('p', 'modal-msg', msg));
    const row = el('div', 'modal-row');
    const yes = btn('Yes, start over');
    const no = btn('No, go back', 'ghost');
    const close = val => {
      modalClose(overlay, onEsc);
      resolve(val);
    };
    const onEsc = e => { if (e.key === 'Escape') close(false); };
    yes.addEventListener('click', () => close(true));
    no.addEventListener('click', () => close(false));
    overlay.addEventListener('click', e => {
      if (e.target === overlay) close();
    });
    row.appendChild(yes);
    row.appendChild(no);
    card.appendChild(row);
    overlay.appendChild(card);
    document.body.appendChild(overlay);
    document.addEventListener('keydown', onEsc);
    modalOpen();
    no.focus();
  });

  const exportModal = (onPdf, onJson) => {
    const m = makeModal('How would you like to save your results?');
    const row = el('div', 'modal-row');
    const pdf = btn('Save as PDF');
    const json = btn('Export JSON', 'ghost');
    pdf.addEventListener('click', () => { m.close(); onPdf(); });
    json.addEventListener('click', () => { m.close(); onJson(); });
    row.appendChild(pdf);
    row.appendChild(json);
    m.card.appendChild(row);
    m.overlay.appendChild(m.card);
    document.body.appendChild(m.overlay);
    modalOpen();
    pdf.focus();
  };

  /* Inline SVG icons for the three model states (buffed / nuanced /
   * standard). Extracted here so tiles + modals share one source. */
  const STATE_ICONS = {
    buffed:
      '<svg viewBox="0 0 24 24" aria-hidden="true">' +
      '<path d="M12 3 L22 20 H2 Z" fill="#f0b429" stroke="#f0b429" ' +
      'stroke-width="3" stroke-linejoin="round"/>' +
      '<rect x="11" y="9" width="2" height="6" rx="1" fill="#06101f"/>' +
      '<circle cx="12" cy="17.5" r="1.3" fill="#06101f"/></svg>',
    nuanced:
      '<svg viewBox="0 0 24 24" aria-hidden="true">' +
      '<path d="M3 14 C6 9, 9 9, 12 12 S18 15, 21 11" fill="none" ' +
      'stroke="var(--acc-b)" stroke-width="2.5" stroke-linecap="round"/></svg>',
    standard:
      '<svg viewBox="0 0 24 24" aria-hidden="true">' +
      '<circle cx="12" cy="12" r="11" fill="var(--tier-green)"/>' +
      '<path d="M6.8 12.4 L10.3 15.9 L17.2 9" fill="none" stroke="#ffffff" ' +
      'stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/></svg>'
  };

  /* Explain-tile modal: "See details" popup per model state.
   * flags: array of { id, text, advice, action } from realFlags(). */
  const explainModal = (state, flags) => {
    const m = makeModal(null, 'explain-card');

    // Header row: icon + label
    const head = el('p', 'explain-modal-head');
    const ic = el('span', 'warn-tri');
    ic.innerHTML = STATE_ICONS[state];
    head.appendChild(ic);
    head.appendChild(el('span', null, `Your model is ${state}.`));
    m.card.appendChild(head);
    m.card.appendChild(el('div', 'explain-rule'));

    // Body copy
    let body;
    if (state === 'buffed') {
      body = 'A "buffed" threat model means the overall tier was elevated ' +
        'to reflect the additional risks posed by specific circumstances ' +
        'you indicated at the beginning of the survey. In this case, you marked:';
    } else if (state === 'nuanced') {
      body = 'Your model reflects a diversity of concern across different ' +
        'categories. In some areas, you scored low or modestly, and in ' +
        'others, very high. Treat your threat model with caution and ' +
        'carefully consider which areas of your life you should apply ' +
        'extra resources to in order to protect what you care most about.';
    } else {
      body = 'Your threat model is standard. You didn\u2019t indicate any ' +
        'major life circumstances that significantly elevate your risk ' +
        'profile, and your answers across categories were fairly consistent.';
    }
    const escroll = el('div', 'explain-scroll');
    scrollFade(escroll);
    escroll.appendChild(el('p', 'explain-modal-body', body));
    if (state === 'buffed') {
      flags.forEach(f => {
        escroll.appendChild(el('p', 'explain-quote', '\u201C' + f.text + '\u201D'));
      });
    }
    m.card.appendChild(escroll);

    const row = el('div', 'modal-row');
    const ok = btn('Close');
    ok.addEventListener('click', m.close);
    row.appendChild(ok);
    m.card.appendChild(row);
    m.overlay.appendChild(m.card);
    document.body.appendChild(m.overlay);
    modalOpen();
    ok.focus();
  };

  /* Tier-explainer modal: repeats the headline verdict, then summarizes
   * how the tier was derived from the user's answers. */
  const tierModal = R => {
    const m = makeModal('How Your Threat Model is Calculated', 'tier-modal');
    const scroll = el('div', 'tier-scroll');
    scroll.appendChild(el('p', 'tier-modal-body',
      'The survey begins by screening you for high\u2013risk situations. If any are selected, your overall threat model is automatically elevated \u0028to varying degrees\u0029. This prevents your model from being inaccurately skewed lower if your situation demands stricter precautions. For example, a government whistleblower who responds to survey questions with little concern will still receive a Strict threat model.'));
    scroll.appendChild(el('p', 'tier-modal-body',
      'Scenarios presented are tied to one of eight categories: Physical Security, Digital Accounts & Devices, Communications, Financial, Data Brokers & Profiling, Government & Political, Health, and Social Exposure. Responses are scored from 0\u2013100\u0025: "Not important" is scored 0\u0025, "Somewhat Important" as 50\u0025, and "Very Important" as 100\u0025. The resulting scores are averaged together to create an overall Category Score.'));
    scroll.appendChild(el('p', 'tier-modal-body',
      'Certain scenarios trigger Follow Up Questions depending on how they are scored. For instance, expressing concern about surveillance at protests triggers a question about your phone etiquette at one. Follow Up Questions do not impact your threat model score. They only produce tailored advice in your Results Dashboard.'));
    scroll.appendChild(el('p', 'tier-modal-body',
      'Finally, your threat model Tier is calculated by taking the median \u0028middle\u0029 score of all categories. For instance, if three categories were scored as Relaxed \u0028R\u0029, three as Moderate \u0028M\u0029, and two as Strict \u0028S\u0029, the median would be Moderate \u0028in scenario R R R M M M S S, the median is M M\u0029. In the event of a tie between categories, the survey favours a more conservative posture. For instance, in scenario M M M M S S S S, the median is M S, and the model will tilt Strict.'));
    m.card.appendChild(scroll);
    const row = el('div', 'modal-row');
    const ok = btn('Close');
    ok.addEventListener('click', m.close);
    row.appendChild(ok);
    m.card.appendChild(row);
    m.overlay.appendChild(m.card);
    document.body.appendChild(m.overlay);
    modalOpen();
    ok.focus();
  };

  function optRow(name, value, text, isCheck, checked, onSel) {
    const row = el('label',
      'opt' + (isCheck ? ' check' : '') + (checked ? ' sel' : ''));
    const input = document.createElement('input');
    input.type = isCheck ? 'checkbox' : 'radio';
    input.name = name;
    input.value = value;
    input.checked = checked;
    row.appendChild(input);
    row.appendChild(el('span', 'mark'));
    row.appendChild(el('span', null, text));
    input.addEventListener('change', () => {
      row.parentElement.querySelectorAll('.opt').forEach(o =>
        o.classList.toggle('sel', !!o.querySelector('input:checked')));
      onSel();
    });
    input.addEventListener('click', () => {
      // Re-clicking an already-selected option still counts as an answer:
      // radio checkedness updates before click handlers run, so a click on
      // a "sel" row that's still checked = deliberate re-confirmation.
      if (input.type === 'radio' && input.checked && row.classList.contains('sel')) {
        onSel();
      }
    });
    return row;
  }

  const condOf = catId => {
    const c = CATS.find(c => c.id === catId);
    return (c && c.conditionals) || [];
  };
  const rank = l => l === 'very' ? 2 : l === 'somewhat' ? 1 : 0;
  const realFlags = () => {
    const ids = new Set(EST.screen);
    return SCREEN.filter(i =>
      ids.has(i.id) && i.riskFloor && i.riskFloor !== 'none');
  };

  /* --------------------------------------- persistent shell components */

  /* Reset all state and return to welcome. */
  function reset(toFlags) {
    EST = ENG.createState();
    skipped = new Set();
    sessionStorage.removeItem('mtm-steps');
    sessionStorage.removeItem(EST_KEY);
    if (toFlags) screen(); else welcome();
  }

  /* Shared topbar: optional Back button left, ring + restart right. */
  function buildTopbar(showBack, onBack) {
    const top = el('div', 'topbar');
    if (showBack) {
      const back = btn('Back', 'ghost');
      back.addEventListener('click', onBack);
      top.appendChild(back);
    } else {
      top.appendChild(el('span', 'spacer'));
    }
    top.appendChild(buildRing());
    top.appendChild(buildRestart(reset));
    return top;
  }

  /* Progress ring: SVG circle whose stroke fills with completion.
   * Number (%) sits inside; subtle pulse via CSS. */
  function buildRing() {
    const done = Object.keys(EST.cores).length;
    const pct = Math.round((done / CORE_TOTAL) * 100);
    const C = 2 * Math.PI * 40;             // r=40 circumference

    const NS = 'http://www.w3.org/2000/svg';
    const svg = document.createElementNS(NS, 'svg');
    svg.setAttribute('viewBox', '0 0 100 100');
    svg.setAttribute('class', 'pringsvg');
    svg.setAttribute('aria-label', pct + '% complete');

    const mk = (cls, dash, off) => {
      const c = document.createElementNS(NS, 'circle');
      c.setAttribute('class', cls);
      c.setAttribute('cx', '50');
      c.setAttribute('cy', '50');
      c.setAttribute('r', '40');
      if (dash) {
        c.setAttribute('stroke-dasharray', dash);
        c.setAttribute('stroke-dashoffset', off);
      }
      return c;
    };
    svg.appendChild(mk('pring-bg'));
    svg.appendChild(mk('pring-fill', C.toFixed(1), (C * (1 - pct / 100)).toFixed(1)));

    /* Sheen: short bright dash sweeping along the filled arc, from the
     * start of the stroke to the fill tip, on repeat. */
    const L = C * (pct / 100);                 // filled arc length
    const travel = Math.max(L - 3, 0);
    const sheen = mk('pring-sheen', '3 ' + (C - 3).toFixed(1));
    svg.appendChild(sheen);
    if (travel > 0) {
      const a = sheen.animate(
        [{ strokeDashoffset: 0 }, { strokeDashoffset: -travel }],
        { duration: 2600, iterations: Infinity, easing: 'ease-in-out' }
      );
      if (ringAnimStart) a.currentTime = (performance.now() - ringAnimStart) % 2600;
      else ringAnimStart = performance.now();
    }

    /* Halo: wider, dimmer twin of the sheen for a gradient feel. */
    const travelH = Math.max(L - 10, 0);
    const halo = mk('pring-halo', '10 ' + (C - 10).toFixed(1));
    svg.appendChild(halo);
    if (travelH > 0) {
      const h = halo.animate(
        [{ strokeDashoffset: 0 }, { strokeDashoffset: -travelH }],
        { duration: 2600, iterations: Infinity, easing: 'ease-in-out' }
      );
      if (ringAnimStart) h.currentTime = (performance.now() - ringAnimStart) % 2600;
      else ringAnimStart = performance.now();
    }

    const wrap = el('div', 'prog');
    wrap.title = 'Progress';
    wrap.appendChild(svg);
    wrap.appendChild(el('span', 'ppct', pct + '%'));
    return wrap;
  }

  /* Restart button: circle with X; opens the shared branded confirm. */
  function buildRestart(onConfirm) {
    const wrap = el('div', 'restart');
    const x = el('button', 'restart-x');
    x.setAttribute('aria-label', 'Start over');
    x.innerHTML =
      '<svg viewBox="0 0 16 16" width="14" height="14" aria-hidden="true">' +
      '<path d="M3 3 L13 13 M13 3 L3 13" stroke="currentColor" ' +
      'stroke-width="2" stroke-linecap="round" fill="none"/></svg>';
    x.addEventListener('click', async () => {
      const ok = await confirmModal('Start over?\nYour progress will be erased.');
      if (ok) onConfirm();
    });
    wrap.appendChild(x);
    return wrap;
  }

  /* Shared modal scaffolding: overlay + card + optional title +
   * Close row. Escape and overlay-click both dismiss. Caller adds
   * content and wires its own buttons via the returned object. */
  function makeModal(titleMsg, cardClass) {
    const overlay = el('div', 'modal-overlay');
    const card = el('div', 'card modal-card' + (cardClass ? ' ' + cardClass : ''));
    if (titleMsg) card.appendChild(el('p', 'modal-msg', titleMsg));
    const close = () => modalClose(overlay, onEsc);
    const onEsc = e => { if (e.key === 'Escape') close(); };
    document.addEventListener('keydown', onEsc);
    overlay.addEventListener('click', e => { if (e.target === overlay) close(); });
    return { overlay, card, close };
  }

  /* Path to a tool's icon image. */
  function iconURL(t) { return 'assets/img/icons/' + t.icon; }

  /* --------------------------------------------------------- welcome */
  function welcome() {
    APP.innerHTML = '';
    APP.className = '';
    const card = el('div', 'card welcome');
    const h1 = el('h1', 'brand');
    h1.innerHTML = 'My <span>Threat Model</span>';  // static markup, not data
    card.appendChild(h1);
    card.appendChild(el('p', 'lede',
      'Take this quick survey to get a better sense of your threat model, identify privacy priorities, and take actionable steps.'));
    card.appendChild(el('p', 'sub welcome-nudge',
      'Answer each scenario based on how much you care about it, even if it doesn\u2019t apply to you (example: if you don\u2019t have social media, respond to the social media scenarios as if you did).'));
    const facts = el('ul', 'facts');
    [`${CATS.length} topics, ${CORE_TOTAL} questions`,
     'Takes 5 minutes to complete.',
     'Runs entirely on your device. Nothing you enter ever leaves this page.']
      .forEach(f => facts.appendChild(el('li', null, f)));
    card.appendChild(facts);
    const saved = loadEst();
    if (saved && !ENG.isComplete(saved.est)) {
      const row = el('div', 'nav');
      const go = btn('Resume');
      go.addEventListener('click', () => {
        EST = saved.est;
        skipped = new Set(saved.skipped || []);
        stream = shuffle(CATS.flatMap(cat =>
          cat.cores.map(q => ({ kind: 'core', cat: cat.id, q }))));
        /* rebuild the queue exactly as answering would have:
           answered cores drop out, their still-unanswered
           triggered conditionals queue up, pending cores stay */
        const out = [];
        stream.forEach(item => {
          if (item.kind === 'conditional') return;
          if (EST.cores[item.q.id] !== undefined) {
            const conds = condOf(item.cat).filter(c =>
              EST.conditionals[c.id] === undefined &&
              c.triggers.some(t => t.coreId === item.q.id &&
                rank(EST.cores[item.q.id]) >= rank(t.minLevel)));
            conds.forEach(c =>
              out.push({ kind: 'conditional', cat: item.cat, q: c }));
            return;
          }
          out.push(item);
        });
        stream = out;
        cursor = 0;
        card_render();
      });
      const fresh = btn('Start over', 'ghost');
      fresh.addEventListener('click', () => reset());
      row.appendChild(go);
      row.appendChild(fresh);
      card.appendChild(row);
    } else {
      const b = btn('Begin');
      b.addEventListener('click', screen);
      card.appendChild(b);
    }
    APP.appendChild(card);
  }

  /* --------------------------------------------------------- screen */
  function screen() {
    APP.innerHTML = '';
    APP.className = '';
    const card = el('div', 'card');

    card.appendChild(buildTopbar(false));

    const inner = el('div', 'card-inner anim');
    inner.appendChild(el('h2', null,
      'First: do any of these describe your situation?'));
    inner.appendChild(el('p', 'sub', 'Select all that apply.'));

    const opts = el('div', 'opts');
    const nextBtn = btn('Next');
    nextBtn.disabled = EST.screen.length === 0;
    nextBtn.addEventListener('click', () => {
      stream = shuffle(CATS.flatMap(cat =>
        cat.cores.map(q => ({ kind: 'core', cat: cat.id, q }))));
      cursor = 0;
      card_render();
    });
    SCREEN.forEach(item => {
      const on = EST.screen.includes(item.id);
      opts.appendChild(optRow('scr', item.id, item.text, true, on, () => {
        ENG.toggleScreenItem(EST, item.id);
        saveEst();
        // Re-sync all rows to engine state — "none" is mutually exclusive,
        // so toggling one item may clear rows the user didn't touch.
        opts.querySelectorAll('input[type="checkbox"]').forEach(box => {
          const active = EST.screen.includes(box.value);
          box.checked = active;
          box.closest('label').classList.toggle('sel', active);
        });
        nextBtn.disabled = EST.screen.length === 0;
      }));
    });
    inner.appendChild(opts);

    const nav = el('div', 'nav');
    nav.appendChild(nextBtn);
    inner.appendChild(nav);
    card.appendChild(inner);
    APP.appendChild(card);
    window.scrollTo(0, 0);
  }

  /* --------------------------------------------------------- stream */
  function resync(item) {
    const conds = condOf(item.cat);
    let i = cursor + 1;
    while (i < stream.length && stream[i].kind === 'conditional' &&
           conds.some(c => c.id === stream[i].q.id)) {
      stream.splice(i, 1);
    }
    const ans = EST.cores[item.q.id];
    const due = conds.filter(c =>
      EST.conditionals[c.id] === undefined &&
      c.triggers.some(t => t.coreId === item.q.id && rank(ans) >= rank(t.minLevel)));
    due.forEach((c, k) =>
      stream.splice(cursor + 1 + k, 0,
        { kind: 'conditional', cat: item.cat, q: c }));
  }

  /* --------------------------------------------------------- cards */
  function card_render() {
    const item = stream[cursor];
    if (!item) return results();
    APP.innerHTML = '';
    const card = el('div', 'card');

    // persistent top bar
    card.appendChild(buildTopbar(cursor > 0, () => {
      cursor--;
      card_render();
    }));

    // animated content
    const inner = el('div', 'card-inner anim');
    const q = item.q;
    const isMulti = item.kind === 'conditional' && q.answerType === 'multi';

    if (item.kind === 'core') {
      inner.appendChild(el('p', 'stem', 'I want to\u2026'));
      inner.appendChild(el('h2', null, q.text.replace(/^\.\.\./, '')));
      inner.appendChild(el('p', 'sub card-nudge',
        'Remember: if a scenario doesn\u2019t strictly apply to you, that\u2019s ' +
        'okay. For the moment, pretend it does, and answer accordingly.'));
    } else {
      inner.appendChild(el('h2', null, q.question));
      inner.appendChild(el('p', 'sub',
        isMulti ? 'Select all that apply, then Next.'
                : 'Pick the closest fit.'));
    }

    const opts = el('div', 'opts');
    const commitNow = () => {
      if (item.kind === 'core') {
        const sel = opts.querySelector('input:checked');
        if (!sel) return;
        ENG.setCoreAnswer(EST, q.id, sel.value);
        saveEst();
        resync(item);
        cursor++;
        card_render();
      } else {
        const picked = [...opts.querySelectorAll('input:checked')]
          .map(i => i.value);
        if (!picked.length) return;
        skipped.delete(q.id);
        ENG.setConditionalAnswer(EST, q.id, isMulti ? picked : picked[0]);
        saveEst();
        cursor++;
        card_render();
      }
    };

    if (item.kind === 'core') {
      const prev = EST.cores[q.id];
      LABELS.forEach(a => {
        opts.appendChild(optRow('q', a.v, a.t, false, prev === a.v, commitNow));
      });
    } else {
      const prev = EST.conditionals[q.id];
      q.options.forEach(o => {
        const on = Array.isArray(prev) ? prev.includes(o.id) : prev === o.id;
        opts.appendChild(optRow('q', o.id, o.text, isMulti, on, () => {
          if (!isMulti) commitNow();
        }));
      });
    }
    inner.appendChild(opts);

    if (item.kind === 'conditional') {
      const nav = el('div', 'nav');
      const skip = btn('Skip', 'ghost');
      skip.addEventListener('click', () => {
        skipped.add(q.id);
        ENG.setConditionalAnswer(EST, q.id, '__skipped__');
        saveEst();
        cursor++;
        card_render();
      });
      nav.appendChild(skip);
      if (isMulti) {
        const nextBtn = btn('Next');
        nextBtn.disabled = true;
        opts.addEventListener('change', () => {
          nextBtn.disabled = !opts.querySelector('input:checked');
        });
        nextBtn.addEventListener('click', commitNow);
        nav.appendChild(nextBtn);
      }
      inner.appendChild(nav);
    }
    card.appendChild(inner);
    APP.appendChild(card);
    window.scrollTo(0, 0);
  }

  /* ---------------------------------------------------------- print */
  /* Utilitarian printable report: plain text-first layout, no
   * decorative chrome. Everything the dashboard concluded, nothing else. */
  function buildPrintReport(R, ACT) {
    const root = document.getElementById('print-root');
    if (!root) return;
    root.textContent = '';

    /* verdict */
    const h = el('h1', null, 'My Threat Model: ' + TIER_WORDS[R.overall.tier]);
    root.appendChild(h);
    root.appendChild(el('p', 'pr-tier ' + R.overall.tier,
      'Overall tier: ' + TIER_WORDS[R.overall.tier]));

    /* explainer: what the tier classification means */
    const floor = R.overall.riskFloor && R.overall.riskFloor !== 'none';
    let state, lead;
    if (floor) {
      state = 'buffed';
      lead = 'Your overall tier was elevated to reflect the additional risks ' +
        'posed by specific circumstances you indicated at the beginning of ' +
        'the survey. In this case, you marked:';
    } else if (R.overall.isSplit) {
      state = 'nuanced';
      lead = 'Your answers varied across categories: low or modest concern in ' +
        'some areas, very high in others. Which areas deserve extra resources ' +
        'is worth careful consideration.';
    } else {
      state = 'standard';
      lead = 'Your threat model is standard: no major life circumstances ' +
        'significantly elevate your risk profile, and your answers across ' +
        'categories were fairly consistent.';
    }
    root.appendChild(el('p', 'pr-explain-' + state, lead));
    if (state === 'buffed') {
      (R.flagged || []).filter(f => f.id !== 'none').forEach(f => {
        root.appendChild(el('p', 'pr-flag-quote',
          '\u201C' + f.text + '\u201D'));
      });
    }

    /* scores */
    const tbl = el('table', 'pr-table');
    R.categories.forEach(c => {
      const r = el('tr');
      r.appendChild(el('td', null, c.name));
      r.appendChild(el('td', null, c.pct + '%'));
      r.appendChild(el('td', null, TIER_WORDS[c.tier]));
      tbl.appendChild(r);
    });
    root.appendChild(tbl);

    /* radar */
    root.appendChild(el('h2', null, 'Areas of Concern'));
    root.appendChild(radar(R.categories));

    /* circumstances, one line each */
    const flags = (R.flagged || []).filter(f => f.id !== 'none' && f.advice);
    if (flags.length) {
      root.appendChild(el('h2', null, 'Your Circumstances'));
      flags.forEach(f => {
        const p = el('p');
        p.appendChild(el('strong', null, f.text + '. '));
        p.appendChild(document.createTextNode(f.advice));
        root.appendChild(p);
      });
    }

    /* advice: flat paragraphs, no accordions */
    let anyAdvice = false;
    const advSec = el('div');
    R.categories.forEach(c => {
      const bits = [];
      c.adviceCores.forEach(s => { if (s.advice) bits.push(s.advice); });
      if (bits.length) {
        anyAdvice = true;
        const p = el('p');
        p.appendChild(el('strong', null, c.name + ': '));
        p.appendChild(document.createTextNode(bits.join(' ')));
        advSec.appendChild(p);
      }
    });
    if (anyAdvice) {
      root.appendChild(el('h2', null, 'Recommendations'));
      root.appendChild(advSec);
    }

    /* steps: numbered list, title + detail */
    const all = ACT.now.concat(ACT.soon, ACT.later);
    if (all.length) {
      root.appendChild(el('h2', null, 'Action Steps'));
      const ol = el('ol');
      all.forEach(a => {
        const li = el('li');
        li.appendChild(el('p', 'pr-step-title', a.title));
        if (a.detail) li.appendChild(el('p', 'pr-step-detail', a.detail));
        ol.appendChild(li);
      });
      root.appendChild(ol);
    }

    /* --- footer --- */
    root.appendChild(el('p', 'pr-foot',
      'Generated locally on your device by My Threat Model \u2014 ' +
      'whatsmythreatmodel.com. Nothing you entered left this page.'));
  }

  function compareModal(R) {
    const m = makeModal('Compare With Someone Else', 'compare-modal');
    const body = el('div', 'compare-body');

    const friend = friendCode();
    const myCode = ENG.encodeShare(R);
    /* Remember YOUR code for this tab: the compare page uses it to
       figure out which side of a comparison is "You". */
    localStorage.setItem('mtm-self', myCode);
    const link = location.origin + location.pathname + '#c=' + myCode;

    if (!friend) {

      /* -- SHARE MODE -- */

      body.appendChild(el('p', 'cmp-lede',
        'Send this link to someone, or have them scan the QR code. When they complete their survey, their Share tile will have a link to compare each other\u2019s models side by side. Anyone with this link can see your category scores, so only share it with people you trust.'));

      /* link field with inline copy button + QR, side by side;
         the link column is ~25% wider than the QR column */
      const field = el('div', 'cmp-field');
      const input = document.createElement('input');
      input.className = 'cmp-code';
      input.readOnly = true;
      input.value = link;
      input.addEventListener('focus', () => input.select());
      field.appendChild(input);
      const copy = el('button', 'cmp-copy');
      copy.type = 'button';
      copy.setAttribute('aria-label', 'Copy link');
      copy.innerHTML =
        '<svg viewBox="0 0 24 24" aria-hidden="true">' +
        '<rect x="9" y="9" width="11" height="13" rx="2" ' +
          'fill="none" stroke="currentColor" stroke-width="2"/>' +
        '<path d="M5 15 H4 a2 2 0 0 1 -2 -2 V4 a2 2 0 0 1 2 -2 h9 ' +
          'a2 2 0 0 1 2 2 v1" fill="none" stroke="currentColor" ' +
          'stroke-width="2"/>' +
        '</svg>';
      copy.addEventListener('click', () => {
        navigator.clipboard.writeText(input.value).then(() => {
          copy.classList.add('copied');
          setTimeout(() => copy.classList.remove('copied'), 1600);
        }).catch(() => input.select());
      });
      field.appendChild(copy);

      body.appendChild(field);

      const qrWrap = el('div', 'cmp-qr');
      try {
        const qr = qrcode(0, 'M');
        qr.addData(link);
        qr.make();
        qrWrap.innerHTML = qr.createSvgTag({ cellSize: 4, margin: 0 });
      } catch (e) {
        qrWrap.appendChild(el('p', 'cmp-qr-fallback',
          'QR unavailable \u2014 the link above works everywhere.'));
      }
      body.appendChild(qrWrap);

      /* paste field: activate by pasting a friend's link back */
      body.appendChild(el('p', 'cmp-paste-label',
        'If your friend already sent you their link, paste it here:'));

      const loadFromPaste = () => {
        const match = /[#&?]c=([A-Za-z0-9\-_]+)/.exec(paste.value.trim());
        const f = match && ENG.decodeShare(match[1]);
        if (!f) {
          paste.classList.add('cmp-bad');
          setTimeout(() => paste.classList.remove('cmp-bad'), 1200);
          return;
        }
        localStorage.setItem(FRIEND_KEY,
          JSON.stringify({ data: f, code: match[1] }));
        location.href = 'compare.html#a=' + myCode + '&b=' + match[1];
      };

      const pasteWrap = el('div', 'cmp-field');
      const paste = document.createElement('input');
      paste.className = 'cmp-code';
      paste.placeholder = 'https://\u2026#c=\u2026';
      paste.addEventListener('keydown', e => {
        if (e.key === 'Enter') loadFromPaste();
      });
      pasteWrap.appendChild(paste);
      const go = el('button', 'cmp-copy cmp-go');
      go.type = 'button';
      go.setAttribute('aria-label', 'Load your friend\u2019s results');
      go.innerHTML =
        '<svg viewBox="0 0 24 24" aria-hidden="true">' +
        '<path d="M4 12 H20 M14 6 L20 12 L14 18" fill="none" ' +
          'stroke="currentColor" stroke-width="2.4" ' +
          'stroke-linecap="round" stroke-linejoin="round"/>' +
        '</svg>';
      go.addEventListener('click', loadFromPaste);
      pasteWrap.appendChild(go);
      body.appendChild(pasteWrap);

    } else {

      /* -- READY MODE -- */

      body.appendChild(el('p', 'cmp-lede',
        'Your friend\u2019s results are loaded. Open the side-by-side ' +
        'comparison, or forget them and share your link with someone ' +
        'else instead.'));

      const row = el('div', 'modal-row');
      const open = btn('Open comparison');
      open.addEventListener('click', () => {
        const stashed = friendCode();
        if (!stashed || !stashed.code) {
          /* stash predates the fix: wipe it so the modal returns
             to share mode and the user can re-share properly */
          localStorage.removeItem(FRIEND_KEY);
          m.close();
          return;
        }
        location.href = 'compare.html#a=' + stashed.code +
          '&b=' + myCode;
      });
      row.appendChild(open);

      const forget = btn('Forget friend', 'ghost');
      forget.addEventListener('click', () => {
        localStorage.removeItem(FRIEND_KEY);
        m.close();
      });
      row.appendChild(forget);
      body.appendChild(row);
    }

    m.card.appendChild(body);
    m.overlay.appendChild(m.card);
    document.body.appendChild(m.overlay);
    modalOpen();
  }


  /* ------------------------------------ results dashboard (tiles) */
  function buildDashboard(R, ACT) {
    const dash = el('div', 'dash');
    const flagHigh = R.overall.riskFloor && R.overall.riskFloor !== 'none';

    /* tile 1: banner — kicker + tier word, opens tier-explainer modal */
    const banner = el('div', 'dash-tile tile-banner');
    banner.appendChild(el('p', 'kicker banner-kicker', 'Your threat model is likely'));
    banner.appendChild(el('p', 'tier-word ' + R.overall.tier, TIER_WORDS[R.overall.tier]));
    banner.appendChild(el('p', 'how-hint', 'See how this was calculated.'));
    tileButton(banner, () => tierModal(R));

    /* tile 2: explainer — icon above status line, "See details" below */
    const explain = el('div', 'dash-tile tile-explain');
    const tileIcon = el('span', 'warn-tri tile-icon');
    tileIcon.innerHTML =
      flagHigh ? STATE_ICONS.buffed :
      R.overall.isSplit ? STATE_ICONS.nuanced :
      STATE_ICONS.standard;
    explain.appendChild(tileIcon);

    const tileMsg =
      flagHigh ? 'Your model is buffed.' :
      R.overall.isSplit ? 'Your model is nuanced.' :
      'Your model is standard.';
    const warn = el('p', 'explain-warn' + (flagHigh ? '' :
      R.overall.isSplit ? ' explain-nuanced' : ' explain-ok'));
    warn.appendChild(el('span', null, tileMsg));
    explain.appendChild(warn);

    explain.appendChild(el('p', 'explain-cta', 'See what this means.'));
    tileButton(explain, () =>
      explainModal(flagHigh ? 'buffed' : (R.overall.isSplit ? 'nuanced' : 'standard'), realFlags()));

    /* radar tile */
    const rad = tile('tile-radar',
      el('p', 'kicker radar-kicker', 'Your Areas of Concern — Radar Graph'));
    rad.appendChild(radar(R.categories));

    /* key categories tile */
    const allRelaxed = R.categories.every(c => c.tier === 'relaxed');
    const key = tile('tile-keycats', el('h3', 'tc-name', 'What matters most to you'));
    if (allRelaxed) {
      key.appendChild(el('p', 'kc-note',
        'All your categories scored low. There is still wisdom in ' +
        'adopting basic best practices. See your \'Personalized ' +
        'Recommendations\' for examples.'));
    } else {
      const kl = el('ul');
      R.categories
        .filter(c => c.tier !== 'relaxed')
        .sort((a, b) => b.pct - a.pct)
        .forEach(c => {
          const li = el('li');
          li.appendChild(el('span', 'kc-name', SHORT[c.id] || c.name));
          const track = el('span', 'kc-track');
          const fill = el('span', 'kc-fill ' + c.tier);
          fill.style.width = c.pct + '%';
          track.appendChild(fill);
          li.appendChild(track);
          li.appendChild(el('span', 'kc-pct', c.pct + '%'));
          kl.appendChild(li);
        });
      key.appendChild(kl);
      const nRelaxed = R.categories.filter(c => c.tier === 'relaxed').length;
      if (nRelaxed) {
        if (flagHigh) {
          key.appendChild(el('p', 'kc-note',
            'Your remaining categories all scored Relaxed (\u226433%), ' +
            'but see the flagged items above.'));
        } else {
          key.appendChild(el('p', 'kc-note',
            'Your remaining categories all scored Relaxed (\u226433%).'));
        }
      }
    }

    /* top concern tile */
    const ranked = [...R.categories].sort((a, b) => b.pct - a.pct);
    const tied = ranked.filter(c => c.pct === ranked[0].pct);
    const top = tied[0];
    let topTile;
    if (allRelaxed && !flagHigh) {
      topTile = tile('tile-topconcern',
        el('p', 'kicker', 'Your top concern'),
        el('p', 'tc-name', 'No high concerns.'),
        el('p', 'tc-sub', 'All categories scored low importance.'));
    } else if (allRelaxed && flagHigh) {
      topTile = tile('tile-topconcern',
        el('p', 'kicker', 'Heads Up'),
        el('p', 'tc-name', 'Mismatched Priorities'),
        el('p', 'tc-sub', 'You scored several areas low, but your life circumstances pose real risks. See the Personalized Recommendations tile for more information.'));
    } else {
      const topName = tied.length === 1
        ? (SHORT[top.id] || top.name)
        : (SHORT[top.id] || top.name) + ', tied with ' + (tied.length - 1) +
          (tied.length === 2 ? ' other.' : ' others.');
      topTile = tile('tile-topconcern',
        el('p', 'kicker',
          tied.length > 1 ? 'Your top concerns' : 'Your top concern'),
        el('p', 'tc-name', topName),
        el('p', 'tc-sub', top.pct + '% importance'));
    }

    /* tile: action steps — opens the checkable steps browser */
    const stepsTile = tile('tile-steps',
      el('p', 'big-num', String(stepCatalog.length)),
      el('p', 'tile-label', 'steps you can take'));
    stepsTile.setAttribute('aria-label', 'Open your action steps');
    tileButton(stepsTile, () => {
      const m = makeModal('Action Steps', 'steps-modal');
      const sub = el('p', 'steps-count', '');
      const doneNow = doneSteps();
      sub.textContent = doneNow.size + ' of ' + stepCatalog.length + ' steps done';
      m.card.appendChild(sub);
      const scroll = el('div', 'steps-scroll');
      scrollFade(scroll);
      scroll.appendChild(buildStepsBrowser(ACT));
      m.card.appendChild(scroll);
      const row = el('div', 'modal-row');
      const ok = btn('Close');
      ok.addEventListener('click', m.close);
      row.appendChild(ok);
      m.card.appendChild(row);
      m.overlay.appendChild(m.card);
      document.body.appendChild(m.overlay);
      modalOpen();
      ok.focus();
    });

    /* tile: tools — opens a modal with recommended tools (linked actions) */
    const nTools = (DATA.TOOLS || [])
      .filter(t => toolGroupsFor(R, ACT).includes(t.group)).length;
    const appsTile = tile('tile-apps',
      el('p', 'big-num', String(nTools)),
      el('p', 'tile-label', 'tools can help'));
    tileButton(appsTile, () => {
      const m = makeModal('Recommended Tools', 'tools-modal');
      const scroll = el('div', 'tools-scroll');
      scrollFade(scroll);
      scroll.appendChild(buildToolsBody(R, ACT));
      m.card.appendChild(scroll);
      const row = el('div', 'modal-row');
      const ok = btn('Close');
      ok.addEventListener('click', m.close);
      row.appendChild(ok);
      m.card.appendChild(row);
      m.overlay.appendChild(m.card);
      document.body.appendChild(m.overlay);
      modalOpen();
      ok.focus();
    });

    /* control tiles — retake (confirm + reset) and export (PDF/JSON) */
    const retake = el('div', 'dash-tile tile-retake');
    const retakeBtn = el('button', 'btn tile-btn retake-btn');
    retakeBtn.type = 'button';
    retakeBtn.innerHTML =
      '<svg viewBox="0 0 24 24" class="retake-icon" aria-hidden="true">' +
      '<path d="M12 4V1L7 6l5 5V7a6 6 0 1 1-6 6H4a8 8 0 1 0 8-8z" fill="currentColor"/></svg>';
    retakeBtn.appendChild(el('span', null, 'Retake'));
    retakeBtn.addEventListener('click', async () => {
      const ok = await confirmModal('Start over?\nYour current results will be erased.');
      if (ok) reset(true);
    });
    retake.appendChild(retakeBtn);

    const expo = el('div', 'dash-tile tile-export');
    const expBtn = el('button', 'btn tile-btn retake-btn');
    expBtn.type = 'button';
    expBtn.innerHTML =
      '<svg viewBox="0 0 24 24" class="retake-icon" aria-hidden="true">' +
      '<path d="M12 15 V2 M7 7 L12 2 L17 7" stroke="currentColor" ' +
        'stroke-width="2" stroke-linecap="round" stroke-linejoin="round" ' +
        'fill="none"/>' +
      '<path d="M8 11 H4 v9 h16 v-9 h-4" stroke="currentColor" ' +
        'stroke-width="2" stroke-linecap="round" stroke-linejoin="round" ' +
        'fill="none"/></svg>';
    expBtn.appendChild(el('span', null, 'Export'));
    expBtn.addEventListener('click', () => exportModal(
      () => {
        buildPrintReport(R, ACT);
        window.print();
      },
      () => {
        const data = JSON.stringify(
          { version: 1, savedAt: new Date().toISOString(), results: R }, null, 2);
        const blob = new Blob([data], { type: 'application/json' });
        const a = document.createElement('a');
        a.href = URL.createObjectURL(blob);
        a.download = 'my-threat-model.json';
        a.click();
        URL.revokeObjectURL(a.href);
      }
    ));
    expo.appendChild(expBtn);

    /* tile 8: recommendations — opens a modal with the full advice list */
    const recsTile = tile('tile-recs',
      el('p', 'tc-name', 'Personalized'),
      el('p', 'tc-name', 'Recommendations'));
    const chev = el('span', 'recs-chev');
    chev.innerHTML =
      '<svg viewBox="0 0 24 24" aria-hidden="true">' +
      '<path d="M9 5 L16 12 L9 19" fill="none" stroke="currentColor" ' +
      'stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/></svg>';
    recsTile.appendChild(chev);
    tileButton(recsTile, () => {
      const m = makeModal('Personalized Recommendations', 'recs-modal');
      const scroll = el('div', 'recs-scroll');
      scrollFade(scroll);
      scroll.appendChild(buildRecsBody(R));
      m.card.appendChild(scroll);
      const row = el('div', 'modal-row');
      const ok = btn('Close');
      ok.addEventListener('click', m.close);
      row.appendChild(ok);
      m.card.appendChild(row);
      m.overlay.appendChild(m.card);
      document.body.appendChild(m.overlay);
      modalOpen();
      ok.focus();
    });

    /* tile 11: compare — share your link; label flips when a friend's
       results have been stashed. */
    const hasFriend = !!friendCode();
    const cmp = tile('tile-compare',
      el('p', 'kicker', 'Share'),
      el('p', 'cmp-kicker', hasFriend ? 'Compare each other\u2019s results'
                                      : 'Compare your model with someone else.'),
      el('p', 'cmp-sub', hasFriend ? 'Your friend\u2019s results are ready'
                                   : 'See where you overlap.'));
    const cmpIcon = el('span', 'cmp-icon');
    cmpIcon.innerHTML =
      '<svg viewBox="0 0 48 48" aria-hidden="true">' +
      /* arrow pointing right (top), pulled slightly left */
      '<path d="M8 18 H30" stroke="var(--acc-a)" stroke-width="3.5" ' +
        'stroke-linecap="round" fill="none"/>' +
      '<path d="M28 13 L36 18 L28 23 Z" fill="var(--acc-a)"/>' +
      /* arrow pointing left (bottom), pulled slightly right */
      '<path d="M40 30 H18" stroke="var(--acc-b)" stroke-width="3.5" ' +
        'stroke-linecap="round" fill="none"/>' +
      '<path d="M20 25 L12 30 L20 35 Z" fill="var(--acc-b)"/>' +
      /* magnifier: lens over the arrows' meeting point, handle to corner */
      '<circle cx="32" cy="30" r="9" fill="none" ' +
        'stroke="var(--text)" stroke-width="3"/>' +
      '<path d="M38.5 36.5 L45 43" stroke="var(--text)" stroke-width="3.5" ' +
        'stroke-linecap="round" fill="none"/>' +
      '</svg>';
    cmp.appendChild(cmpIcon);
    tileButton(cmp, () => compareModal(R));

    /* Single ordered append — DOM order drives the stacked mobile layout;
       desktop placement is pinned by grid classes in mtm.css, so this
       order affects mobile only. */
        [
      banner,    // 1. tier
      explain,   // 2. explainer
      rad,       // 3. radar
      topTile,   // 4. top concern
      key,       // 5. key categories
      stepsTile, // 6. action steps
      appsTile,  // 7. tools
      recsTile,  // 8. personalized recommendations
      retake,    // 9. retry
      expo,      // 10. export
      cmp,       // 11. compare
    ].forEach(t => dash.appendChild(t));

    return dash;
  }

  /* Build the personalized-recommendations body: per-category advice
   * accordions, or — when no category advice applies — a flag-aware
   * fallback (single flag: direct response; multiple flags: intro +
   * list; none: baseline-practices copy). */
  function buildRecsBody(R) {
    const cats = el('div', 'cats');

    /* Circumstance-driven advice first, then the category accordions.
     * One flag: advice renders inline. Multiple: each collapses into
     * an expandable row so the section reads as a scannable list. */
    const circumFlags = (R.flagged || []).filter(f => f.advice);
    if (circumFlags.length === 1) {
      const f = circumFlags[0];
      const sect = el('div', 'circumstances');
      sect.appendChild(el('h3', 'circum-title', 'Your Circumstances'));
      sect.appendChild(el('p', 'explain-modal-advice', f.advice));
      cats.appendChild(sect);
    } else if (circumFlags.length > 1) {
      const sect = el('div', 'circumstances');
      sect.appendChild(el('h3', 'circum-title', 'Your Circumstances'));
      sect.appendChild(el('p', 'circum-intro', 'Because you said\u2026'));
      circumFlags.forEach(f => {
        const det = el('details', 'cat circum-flag');
        const sum = el('summary');
        sum.appendChild(el('h3', null, FLAG_TITLES[f.id] || f.text));
        det.appendChild(sum);
        const bodyDiv = el('div', 'body');
        bodyDiv.appendChild(el('p', 'circum-advice', f.advice));
        det.appendChild(bodyDiv);
        sect.appendChild(det);
      });
      cats.appendChild(sect);
    }

    /* Category advice: quiet outer accordions, nested per-scenario rows. */
    let catHeadDone = false;
    R.categories.forEach(c => {
      const hasBody =
        c.adviceCores.some(s => s.advice) ||
        c.answeredConditionals.some(k =>
          k.advices.length && !skipped.has(k.id));
      if (!hasBody) return;
      if (!catHeadDone) {
        const head = el('div', 'cat-head');
        head.appendChild(el('h3', 'circum-title', 'By Category'));
        cats.appendChild(head);
        catHeadDone = true;
      }
      const det = el('details', 'cat circum-cat');
      det.id = 'cat-' + c.id;
      const sum = el('summary');
      sum.appendChild(el('h3', null, c.name));
      sum.appendChild(el('span', 'tier ' + c.tier, TIER_WORDS[c.tier]));
      det.appendChild(sum);
      const body = el('div', 'body');
      c.adviceCores.forEach(s => {
        if (!s.advice) return;
        const adv = el('details', 'adv-item');
        const asum = el('summary');
        asum.appendChild(el('h4', null, s.title || s.text));
        adv.appendChild(asum);
        const ab = el('div', 'body');
        ab.appendChild(el('p', null, s.advice));
        adv.appendChild(ab);
        body.appendChild(adv);
      });
      c.answeredConditionals.forEach(s => {
        if (skipped.has(s.id) || !s.answers.length || !s.advices.length) return;
        const adv = el('details', 'adv-item');
        const asum = el('summary');
        asum.appendChild(el('h4', null, s.question));
        adv.appendChild(asum);
        const ab = el('div', 'body');
        ab.appendChild(el('p', 'said', 'You said: ' + s.answers.join('; ')));
        s.advices.forEach(x => ab.appendChild(el('p', null, x)));
        adv.appendChild(ab);
        body.appendChild(adv);
      });
      det.appendChild(body);
      cats.appendChild(det);
    });

    /* Category advice exists → show it; flags remain in the explain modal. */
    if (cats.childElementCount) return cats;

    /* No category advice → flag-aware fallback. */
    const flags = (R.flagged || []).filter(f => f.id !== 'none');
    const empty = el('div', 'recs-empty');

    if (flags.length === 1) {
      const f = flags[0];
      empty.appendChild(el('p', null, f.advice || ''));
      empty.appendChild(el('p', 'recs-flag-ref',
        'Based on your indication that ' +
        f.text.charAt(0) + f.text.slice(1)));
      return empty;
    }

    if (flags.length > 1) {
      empty.appendChild(el('p', null,
        'You indicated several high-risk situations apply to you, but ' +
        'scored low importance in each category. Keep in mind:'));
      flags.forEach(f => {
        const p = el('p');
        p.appendChild(el('strong', null, f.text + ' '));
        p.appendChild(document.createTextNode(f.advice || ''));
        empty.appendChild(p);
      });
      return empty;
    }

    /* Zero flags: friendly baseline. */
    empty.appendChild(el('p', null,
      'Privacy may not be a major concern for you; no problem. That ' +
      'said, there\u2019s a baseline of simple actions you can take to ' +
      'ward off common threats.'));
    empty.appendChild(el('p', null,
      'You should consider using a password manager and enabling two ' +
      'factor authentication (2FA) on all applicable accounts. This ' +
      'makes it much harder for anyone to brute-force their way in ' +
      'and cause you trouble.'));
    empty.appendChild(el('p', null,
      'Check out the Helpful Tools tile to see our recommendations.'));
    return empty;
  }

  /* Checked steps persist for the session only (sessionStorage dies
   * with the tab — same promise as the survey itself). */
  function doneSteps() {
    try {
      return new Set(JSON.parse(sessionStorage.getItem('mtm-steps') || '[]'));
    } catch (e) {
      return new Set();
    }
  }

  /* Refresh the in-modal N-of-M counter after a toggle. */
  function updateStepsCount() {
    const sub = document.querySelector('.steps-count');
    if (!sub || !stepCatalog.length) return;
    const done = doneSteps();
    sub.textContent = done.size + ' of ' + stepCatalog.length + ' steps done';
  }

  /* Re-evaluate every nav badge: visible only when a group's steps
   * are all checked. Called after each toggle. */
  function refreshBadges() {
    const done = doneSteps();
    document.querySelectorAll('.tools-nav .step-group-done').forEach(span => {
      const btnEl = span.closest('button');
      const gid = btnEl ? btnEl.dataset.group : null;
      const groupItems = stepCatalog.filter(a => a.group === gid);
      span.textContent = '';
      const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
      svg.setAttribute('viewBox', '0 0 24 24');
      svg.setAttribute('aria-hidden', 'true');
      svg.innerHTML = STATE_ICONS.standard;
      span.appendChild(svg);
      btnEl.classList.toggle('group-complete',
        groupItems.length && groupItems.every(a => done.has(a.id)));
    });
  }

  /* Build the action-steps browser: left rail of themed groups, right
   * panel of checkable steps. Items arrive pre-prioritized (urgency
   * order) from compileActions; within a group that order is kept. */
  function buildStepsBrowser(ACT) {
    const GROUPS = DATA.STEP_GROUPS || [];
    const items = ACT.now.concat(ACT.soon, ACT.later);
    stepCatalog = items;

    const body = el('div', 'tools-browser steps-browser');
    const nav = el('nav', 'tools-nav');
    nav.setAttribute('aria-label', 'Step categories');
    const panel = el('div', 'steps-panel');

    const select = gid => {
      nav.querySelectorAll('button').forEach(b =>
        b.classList.toggle('sel', b.dataset.group === gid));
      panel.innerHTML = '';
      const done = doneSteps();

      /* green check when a group's steps are all completed */
      nav.querySelectorAll('button').forEach(b => {
        const groupItems = items.filter(a => a.group === b.dataset.group);
        const allDone = groupItems.length &&
          groupItems.every(a => done.has(a.id));
        b.classList.toggle('group-complete', allDone);
      });

      items.filter(a => a.group === gid).forEach(a => {
        const row = el('li', 'step-check');
        row.dataset.id = a.id;
        if (done.has(a.id)) row.classList.add('done');
        row.appendChild(el('span', 'check-box'));
        const txt = el('div', 'step-txt');
        txt.appendChild(el('p', 'step-title', a.title));
        if (a.detail) txt.appendChild(el('p', 'step-detail', a.detail));
        row.appendChild(txt);
        row.addEventListener('click', () => {
          const d = doneSteps();
          if (d.has(a.id)) d.delete(a.id);
          else d.add(a.id);
          sessionStorage.setItem('mtm-steps', JSON.stringify([...d]));
          row.classList.toggle('done');
          updateStepsCount();
          refreshBadges();
        });
        panel.appendChild(row);
      });
    };

    GROUPS.forEach(g => {
      const count = items.filter(a => a.group === g.id).length;
      if (!count) return;
      const b = el('button', 'tools-nav-btn', g.name + ' (' + count + ')');
      b.type = 'button';
      b.dataset.group = g.id;
      b.addEventListener('click', () => select(g.id));
      b.appendChild(el('span', 'step-group-done', ''));
      nav.appendChild(b);
    });

    body.appendChild(nav);
    body.appendChild(panel);
    const first = GROUPS.find(g => items.some(a => a.group === g.id));
    if (first) select(first.id);
    return body;
  }

  /* Unlocked tool-group ids for this run — single source of truth for
   * both the tools tile count and the tools browser. Groups unlock via
   * action steps (ACT); Communications via its category tier directly;
   * Passwords & 2FA is the universal baseline. */
  function toolGroupsFor(R, ACT) {
    const ACTION_TO_GROUPS = {
      'pw-migrate':       ['passwords'],
      'twofa':            ['passwords'],
      'vpn':              ['vpns'],
      'dns':              ['vpns'],
      'aliases':          ['identity'],
      'browser':          ['browsers'],
      'search':           ['browsers'],
      'mobile-os':        ['os'],
      'virtual-cards':    ['payments'],
      'storage':          ['storage'],
      'flag-journalist':  ['storage'],
      'maps':             ['maps']
    };
    const surfaced = new Set(['passwords']);
    if (ACT) {
      ['now', 'soon', 'later'].forEach(tier => {
        (ACT[tier] || []).forEach(a => {
          (ACTION_TO_GROUPS[a.id] || []).forEach(g => surfaced.add(g));
        });
      });
    }
    const commTier = R && R.categories
      ? (R.categories.find(c => c.id === 'communications') || {}).tier
      : null;
    if (commTier === 'moderate' || commTier === 'strict') {
      surfaced.add('communications');
    }
    return [...surfaced];
  }

  /* Recommended tools browser. Groups unlock three ways:
   * action steps (ACT), Communications via its category tier, and
   * Passwords & 2FA as the universal baseline.
   * Within each group, tools are ordered by badge: our picks first,
   * then alternatives, then consider; ties keep their survey-data
   * order. Untagged tools sort last. */
  function buildToolsBody(R, ACT) {
    const TOOLS  = DATA.TOOLS  || [];
    const GROUPS = DATA.TOOL_GROUPS || [];
    const BADGE_TEXT = {
      pick: 'Our pick',
      alt: 'Alternative',
      consider: 'Consider'
    };
    const BADGE_RANK = { pick: 0, alt: 1, consider: 2 };

    const unlocked = toolGroupsFor(R, ACT);
    const showGroups = GROUPS.filter(g => unlocked.includes(g.id));

    const body = el('div', 'tools-browser');
    const nav = el('nav', 'tools-nav');
    nav.setAttribute('aria-label', 'Tool categories');
    const panel = el('div', 'tools-panel');

    const select = gid => {
      nav.querySelectorAll('button').forEach(b =>
        b.classList.toggle('sel', b.dataset.group === gid));
      panel.innerHTML = '';
      TOOLS
        .filter(t => t.group === gid)
        .slice()
        .sort((a, b) =>
          (BADGE_RANK[a.badge] ?? 3) - (BADGE_RANK[b.badge] ?? 3))
        .forEach(t => {
          const card = el('div', 'tool-card');
          const box = el('span', 'tool-icon');
          const img = document.createElement('img');
          img.src = iconURL(t);
          img.alt = '';
          box.appendChild(img);
          card.appendChild(box);
          const info = el('div', 'tool-info');
          const nameRow = el('div', 'tool-name-row');
          nameRow.appendChild(el('h4', null, t.name));
          if (t.badge) {
            nameRow.appendChild(el('span', 'tool-badge ' + t.badge,
              BADGE_TEXT[t.badge] || ''));
          }
          info.appendChild(nameRow);
          if (t.blurb) info.appendChild(el('p', 'tool-blurb', t.blurb));
          const lk = el('a', 'tool-link', 'Download');
          lk.href = t.url;
          lk.target = '_blank';
          lk.rel = 'noopener noreferrer';
          info.appendChild(lk);
          card.appendChild(info);
          panel.appendChild(card);
        });
    };

    showGroups.forEach(g => {
      const count = TOOLS.filter(t => t.group === g.id).length;
      const b = el('button', 'tools-nav-btn', g.name + ' (' + count + ')');
      b.type = 'button';
      b.dataset.group = g.id;
      b.addEventListener('click', () => select(g.id));
      nav.appendChild(b);
    });

    body.appendChild(nav);
    body.appendChild(panel);
    if (showGroups.length) select(showGroups[0].id);
    return body;
  }

  /* ------------------------------------------------------- results */
  function results() {
    APP.innerHTML = '';
    APP.className = 'results-page';
    const R = ENG.compileResults(EST);
    const ACT = ENG.compileActions(R, 5);
    const wrap = el('div', 'results');
    const head = el('div', 'results-head');
    head.appendChild(el('h2', 'results-title', 'Your Results'));
    head.appendChild(el('span', 'results-tip',
      'This is your dashboard. Click tiles for more information and practical advice.'));
    sessionStorage.removeItem('mtm-steps');
    stepCatalog = ACT.now.concat(ACT.soon, ACT.later);
    wrap.appendChild(head);
    wrap.appendChild(buildDashboard(R, ACT));

    APP.appendChild(wrap);
    window.scrollTo(0, 0);

    /* Warm the cache for tool icons so the tools modal opens instantly. */
    (DATA.TOOLS || []).forEach(t => {
      const im = new Image();
      im.src = iconURL(t);
    });
  }

  /* --------------------------------------------------------- radar */
  function radar(cats) {
    const NS = 'http://www.w3.org/2000/svg';
    const W = 660, H = 390;
    const cx = W / 2, cy = H / 2, r = 150;
    const ang = i => (Math.PI * 2 * i) / cats.length - Math.PI / 2;
    const pt = (i, f) => {
      const a = ang(i);
      return [cx + Math.cos(a) * r * f, cy + Math.sin(a) * r * f];
    };
    const svgEl = (tag, cls) => {
      const n = document.createElementNS(NS, tag);
      if (cls) n.setAttribute('class', cls);
      return n;
    };

    const svg = svgEl('svg', 'radar');
    svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
    svg.setAttribute('role', 'img');
    svg.setAttribute('aria-label', 'Topic scores');

    /* defs: gradient (colors from CSS palette via custom properties) */
    const defs = svgEl('defs');
    const grad = svgEl('linearGradient');
    grad.setAttribute('id', 'mtmGrad');
    grad.setAttribute('x1', '0');
    grad.setAttribute('y1', '0');
    grad.setAttribute('x2', '1');
    grad.setAttribute('y2', '1');
    [['0%', '--acc-a'], ['100%', '--acc-b']].forEach(([off, prop]) => {
      const stop = svgEl('stop');
      stop.setAttribute('offset', off);
      stop.style.stopColor = `var(${prop})`;
      grad.appendChild(stop);
    });
    defs.appendChild(grad);
    svg.appendChild(defs);

    /* rings + scale labels */
    [0.25, 0.5, 0.75, 1].forEach(f => {
      const poly = svgEl('polygon', 'ring');
      poly.setAttribute('points',
        cats.map((_, i) => pt(i, f).join(',')).join(' '));
      svg.appendChild(poly);
      if (f < 1) {
        const [lx, ly] = pt(0, f);
        const t = svgEl('text', 'rscale');
        t.setAttribute('x', lx + 6);
        t.setAttribute('y', ly + 4);
        t.textContent = String(Math.round(f * 100));
        svg.appendChild(t);
      }
    });

    /* spokes */
    cats.forEach((_, i) => {
      const [x, y] = pt(i, 1);
      const line = svgEl('line', 'spoke');
      line.setAttribute('x1', cx);
      line.setAttribute('y1', cy);
      line.setAttribute('x2', x);
      line.setAttribute('y2', y);
      svg.appendChild(line);
    });

    /* score shape — Math.max(..., 4): min 4% radius so near-zero
       topics still render a visible vertex */
    const shape = svgEl('polygon', 'shape');
    shape.setAttribute('points',
      cats.map((c, i) => pt(i, Math.max(c.pct, 4) / 100).join(',')).join(' '));
    svg.appendChild(shape);

    /* category labels — ring sits just outside the outer spoke */
    cats.forEach((c, i) => {
      const [x, y] = pt(i, 1.12);
      const t = svgEl('text', 'rlabel');
      t.setAttribute('x', x);
      t.setAttribute('y', y + (y < cy ? -6 : y > cy ? 10 : 0));
      t.setAttribute('text-anchor',
        Math.abs(x - cx) < 14 ? 'middle' : (x > cx ? 'start' : 'end'));
      t.setAttribute('dominant-baseline', 'middle');
      t.textContent = SHORT[c.id] || c.name;
      svg.appendChild(t);
    });

    const fig = el('figure', 'radar-wrap');
    fig.appendChild(svg);
    return fig;
  }

  /* Friend/self stashes use localStorage so links opened in new tabs can
     resolve You/Them labels; survey state (mtm-est/mtm-steps) stays
     sessionStorage (tab-scoped, per the site's privacy promise). */
  const FRIEND_KEY = 'mtm-friend';
  if (location.hash.startsWith('#c=')) {
    const raw = location.hash.slice(3);
    const f = ENG.decodeShare(raw);
    if (f) localStorage.setItem(FRIEND_KEY,
      JSON.stringify({ data: f, code: raw }));
    history.replaceState(null, '', location.pathname + location.search);
  }
  const friendCode = () => {
    try {
      return JSON.parse(localStorage.getItem(FRIEND_KEY));
    } catch (e) {
      return null;
    }
  };

  /* Router: fresh visit → welcome; complete survey → dashboard;
     otherwise welcome offers Resume (via loadEst in welcome()). */
  const savedBoot = loadEst();
  if (savedBoot && ENG.isComplete(savedBoot.est)) {
    EST = savedBoot.est;
    skipped = new Set(savedBoot.skipped || []);
    results();
  } else {
    welcome();
  }
})();
