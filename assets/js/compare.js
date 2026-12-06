/**
 * compare.js — "My Threat Model" — compare page
 *
 * Reads two share codes from the URL fragment (#a=...&b=...),
 * rebuilds each side with the shared survey-engine codec, and
 * renders a side-by-side dashboard: dual radars, category bars,
 * tier badges. Nothing is fetched; the fragment never touches a
 * server. Runs standalone — survey UI (mtm-ui.js) is not loaded.
 */
(() => {
    'use strict';

    const DATA = window.MTM_DATA;
    const ENG = window.MTM_ENGINE;
    const APP = document.getElementById('compare-app');
    if (!APP || !DATA || !ENG) return;

    const TIER_WORDS = { relaxed: 'Relaxed', moderate: 'Moderate', strict: 'Strict' };
    const SHORT = {
        physical: 'Physical',
        digital: 'Digital',
        communications: 'Communications',
        financial: 'Financial',
        brokers: 'Brokers',
        gov: 'Government',
        health: 'Health',
        social: 'Social'
    };
    const TIER_RANK = { relaxed: 0, moderate: 1, strict: 2 };

    /* ---------- helpers ---------- */

    const el = (tag, cls, txt) => {
        const n = document.createElement(tag);
        if (cls) n.className = cls;
        if (txt !== undefined) n.textContent = txt;
        return n;
    };

    const tierOfPct = p => (p >= 67 ? 'strict' : p >= 34 ? 'moderate' : 'relaxed');

    const plural = (n, word) => `${n} ${word}${n === 1 ? '' : 's'}`;

    const readStoredJSON = key => {
        try {
            return JSON.parse(localStorage.getItem(key));
        } catch {
            return null;
        }
    };

    /* tier → CSS palette variable, for the near-axis gradient blend */
    const FLY_COLORS = {
        relaxed: 'var(--tier-green)',
        moderate: 'var(--tier-amber)',
        strict: 'var(--tier-red)'
    };

    /* explainer icons: model state → inline SVG */
    const STATE_ICONS = {
        buffed: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3 L22 20 H2 Z" fill="#f0b429" stroke="#f0b429" stroke-width="3" stroke-linejoin="round"/><rect x="11" y="9" width="2" height="6" rx="1" fill="#06101f"/><circle cx="12" cy="17.5" r="1.3" fill="#06101f"/></svg>',
        nuanced: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 14 C6 9, 9 9, 12 12 S18 15, 21 11" fill="none" stroke="var(--acc-b)" stroke-width="2.5" stroke-linecap="round"/></svg>',
        standard: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="11" fill="var(--tier-green)"/><path d="M6.8 12.4 L10.3 15.9 L17.2 9" fill="none" stroke="#ffffff" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/></svg>'
    };

    /* ---------- fragment parsing: #a=<code>&b=<code> ----------
       Keeps both the decoded data (a/b) and the raw code strings
       (aRaw/bRaw): the raw codes let us tell which side the viewer
       stashed as "friend" (for You/Them labels) and power the
       share-this-comparison button. */

    function readCodes() {
        const out = { a: null, b: null, aRaw: '', bRaw: '' };
        if (!location.hash) return out;

        location.hash.slice(1).split('&').forEach(part => {
            const eq = part.indexOf('=');
            if (eq < 0) return;
            const key = part.slice(0, eq);
            const val = part.slice(eq + 1);
            if (key === 'a') { out.a = ENG.decodeShare(val); out.aRaw = val; }
            if (key === 'b') { out.b = ENG.decodeShare(val); out.bRaw = val; }
        });
        return out;
    }

    /* ---------- who's viewing? ----------
       If the stashed friend code matches one side of the comparison,
       the OTHER side is "You" (the viewer opened a link containing
       their own code as the friend's). No stash or no match: neutral
       labels. Self/friend stashes may be raw strings or objects with
       a .code property. */

    function labelsFor(aRaw, bRaw) {
        const fallback = { a: 'Person A', b: 'Person B' };
        if (!ENG.canonicalCode) return fallback;

        const ca = ENG.canonicalCode(aRaw);
        const cb = ENG.canonicalCode(bRaw);
        if (!ca || !cb) return fallback;

        const selfCode = codeFromStash(readStoredJSON('mtm-self'), localStorage.getItem('mtm-self'));
        const friendCode = codeFromStash(readStoredJSON('mtm-friend'));

        if (friendCode) {
            const cf = ENG.canonicalCode(friendCode);
            if (cf === ca) return { a: 'Them', b: 'You' };
            if (cf === cb) return { a: 'You', b: 'Them' };
        }
        if (typeof selfCode === 'string' && selfCode) {
            const cs = ENG.canonicalCode(selfCode);
            if (cs === ca) return { a: 'You', b: 'Them' };
            if (cs === cb) return { a: 'Them', b: 'You' };
        }
        return fallback;
    }

    /* Stash values arrive as: JSON object with .code, raw code string,
       or garbage. Normalize to a code string or null. `raw` is the
       pre-parse value, used when the stash was stored unquoted. */
    function codeFromStash(parsed, raw) {
        if (parsed && typeof parsed === 'object' && typeof parsed.code === 'string') return parsed.code;
        if (typeof parsed === 'string') return parsed;
        if (typeof raw === 'string' && raw) return raw;
        return null;
    }

    /* ---------- derived stats ----------
       Flags imply a risk floor (any flag ⇒ buffed, mirroring the
       engine); nuanced = even-count median tie, recomputed from band
       thresholds (34/67). */

    function explainState(code) {
        if (code.flags.length) return 'buffed';
        const ranks = code.pcts.map(p => TIER_RANK[tierOfPct(p)]).sort((x, y) => x - y);
        const mid = ranks.length / 2;
        return ranks[mid - 1] !== ranks[mid] ? 'nuanced' : 'standard';
    }

    function topConcern(code) {
        const max = Math.max(...code.pcts);
        const tied = code.pcts.filter(p => p === max).length;
        const idx = code.pcts.indexOf(max);
        const cat = DATA.CATEGORIES[idx];
        return { name: SHORT[cat.id] || cat.name, pct: max, tiedWith: tied - 1 };
    }

    /* ---------- side panel: tier + elevated-risk flags ----------
       Category bars moved to the butterfly comparison, so the side
       panel carries only what's truly per-person. */

    function sidePanel(code, label, cls) {
        const panel = el('div', `cmp-side ${cls}`);
        panel.appendChild(el('p', 'cmp-side-label', label));
        panel.appendChild(el('p', `tier-word ${code.tier}`, TIER_WORDS[code.tier]));

        const state = explainState(code);
        const cap = s => s.charAt(0).toUpperCase() + s.slice(1);

        const ex = el('p', 'cmp-explain');
        const ic = el('span', 'cmp-explain-ic');
        ic.innerHTML = STATE_ICONS[state];
        ex.appendChild(ic);
        ex.appendChild(el('span', null, `Model is ${cap(state)}`));
        panel.appendChild(ex);

        const fl = el('div', 'cmp-flags');
        fl.appendChild(el('p', 'cmp-flags-head', `Elevated Risk Case${code.flags.length === 1 ? '' : 's'}`));
        if (code.flags.length) {
            code.flags.forEach(f => fl.appendChild(el('p', 'cmp-flag', f.text || f.id)));
        } else {
            fl.appendChild(el('p', 'cmp-flag cmp-none', 'None.'));
        }
        panel.appendChild(fl);
        return panel;
    }

    /* ---------- butterfly bars: one row per category, zero at center ----------
       Person A pulls left (purple), Person B pulls right (cyan). Each
       half is its own track anchored at the middle, so both scores
       share one axis and mirror each other. Green at the axis blooms
       outward into the side's tier color; relaxed = flat green. */

    function butterfly(a, b, labels) {
        const list = el('ul', 'cmp-fly');

        DATA.CATEGORIES.forEach((cat, i) => {
            const li = el('li');
            li.appendChild(el('p', 'cmp-fly-name', SHORT[cat.id] || cat.name));

            const row = el('div', 'cmp-fly-row');

            /* left half — Person A, fill grows leftward */
            const leftCell = el('div', 'cmp-fly-half cmp-fly-l');
            const lFill = el('span', 'cmp-fly-fill');
            lFill.style.width = a.pcts[i] + '%';
            lFill.style.background =
                `linear-gradient(to left, var(--tier-green) 0, ${FLY_COLORS[tierOfPct(a.pcts[i])]} 100%)`;
            leftCell.appendChild(el('span', 'cmp-fly-pct', a.pcts[i] + '%'));
            leftCell.appendChild(lFill);
            row.appendChild(leftCell);

            /* right half — Person B, mirrored */
            const rightCell = el('div', 'cmp-fly-half cmp-fly-r');
            const rFill = el('span', 'cmp-fly-fill');
            rFill.style.width = b.pcts[i] + '%';
            rFill.style.background =
                `linear-gradient(to right, var(--tier-green) 0, ${FLY_COLORS[tierOfPct(b.pcts[i])]} 100%)`;
            rightCell.appendChild(el('span', 'cmp-fly-pct', b.pcts[i] + '%'));
            rightCell.appendChild(rFill);
            row.appendChild(rightCell);

            li.appendChild(row);
            list.appendChild(li);
        });

        const legend = el('div', 'cmp-legend cmp-fly-legend');
        legend.appendChild(el('span', 'cmp-you', `${labels.a} \u2190`));
        legend.appendChild(el('span', 'cmp-them', `\u2192 ${labels.b}`));

        const wrap = el('div', 'cmp-fly-wrap');
        wrap.appendChild(list);
        wrap.appendChild(legend);
        return wrap;
    }

    /* ---------- shared radar skeleton with two shapes ---------- */

    function dualRadar(a, b) {
        const NS = 'http://www.w3.org/2000/svg';
        const W = 660, H = 390;
        const cx = W / 2, cy = H / 2, r = 150;
        const cats = DATA.CATEGORIES;
        const ang = i => (Math.PI * 2 * i) / cats.length - Math.PI / 2;
        const pt = (i, f) => [
            cx + Math.cos(ang(i)) * r * f,
            cy + Math.sin(ang(i)) * r * f
        ];
        const svgEl = (tag, cls) => {
            const n = document.createElementNS(NS, tag);
            if (cls) n.setAttribute('class', cls);
            return n;
        };

        const svg = svgEl('svg', 'radar cmp-radar');
        svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
        svg.setAttribute('role', 'img');
        svg.setAttribute('aria-label', 'Comparison of two threat models');

        /* purple→cyan gradient for the shapes */
        const defs = svgEl('defs');
        const grad = svgEl('linearGradient');
        grad.setAttribute('id', 'mtmGradC');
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

        /* grid: rings + spokes */
        [0.25, 0.5, 0.75, 1].forEach(f => {
            const poly = svgEl('polygon', 'ring');
            poly.setAttribute('points', cats.map((_, i) => pt(i, f).join(',')).join(' '));
            svg.appendChild(poly);
        });
        cats.forEach((_, i) => {
            const [x, y] = pt(i, 1);
            const line = svgEl('line', 'spoke');
            line.setAttribute('x1', cx);
            line.setAttribute('y1', cy);
            line.setAttribute('x2', x);
            line.setAttribute('y2', y);
            svg.appendChild(line);
        });

        /* data shapes — B first (underneath), A on top */
        [[b, 'shape cmp-shape-them'], [a, 'shape cmp-shape-me']].forEach(([person, cls]) => {
            const shape = svgEl('polygon', cls);
            shape.setAttribute('points',
                cats.map((_, i) => pt(i, Math.max(person.pcts[i], 4) / 100).join(',')));
            svg.appendChild(shape);
        });

        /* category labels */
        cats.forEach((cat, i) => {
            const [x, y] = pt(i, 1.12);
            const t = svgEl('text', 'rlabel');
            t.setAttribute('x', x);
            t.setAttribute('y', y + (y < cy ? -6 : y > cy ? 10 : 0));
            t.setAttribute('text-anchor', Math.abs(x - cx) < 14 ? 'middle' : x > cx ? 'start' : 'end');
            t.setAttribute('dominant-baseline', 'middle');
            t.textContent = SHORT[cat.id] || cat.name;
            svg.appendChild(t);
        });

        return svg;
    }

    /* ---------- top-concern duel: one card, center rule ---------- */

    function topConcernHalf(concern) {
        const half = el('div', 'cmp-duel-half');
        half.appendChild(el('p', 'cmp-duel-kicker', 'Top concern'));
        half.appendChild(el('p', 'cmp-duel-name', concern.name));
        const tieNote = concern.tiedWith
            ? ` — tied with ${plural(concern.tiedWith, 'other')}`
            : '';
        half.appendChild(el('p', 'cmp-duel-sub', concern.pct + '%' + tieNote));
        return half;
    }

    function topConcernCard(a, b) {
        const card = el('div', 'cmp-duel');
        card.appendChild(topConcernHalf(topConcern(a)));
        const right = topConcernHalf(topConcern(b));
        right.classList.add('cmp-duel-r');
        card.appendChild(right);
        return card;
    }

    /* ---------- render: assemble the page ----------
       a/b are decoded payloads; raw carries the raw code strings for
       label resolution and the share button. */

    function render(a, b, raw) {
        const labels = labelsFor(raw.aRaw, raw.bRaw);

        APP.innerHTML = '';
        APP.className = 'results-page';

        const wrap = el('div', 'results');

        const head = el('div', 'results-head');
        head.appendChild(el('h2', 'results-title', 'Side by Side'));
        wrap.appendChild(head);

        /* hero: overlaid radars + tier legend */
        const hero = el('div', 'cmp-hero');
        hero.appendChild(el('p', 'lede', 'Radar Graph \u2014 Comparison'));
        hero.appendChild(dualRadar(a, b));
        const legend = el('div', 'cmp-legend');
        legend.appendChild(el('span', 'cmp-you', `${labels.a} (${TIER_WORDS[a.tier]})`));
        legend.appendChild(el('span', 'cmp-them', `${labels.b} (${TIER_WORDS[b.tier]})`));
        hero.appendChild(legend);
        wrap.appendChild(hero);

        /* per-person: tier word + elevated-risk cases */
        const cols = el('div', 'cmp-cols');
        cols.appendChild(sidePanel(a, labels.a, 'cmp-side-a'));
        cols.appendChild(sidePanel(b, labels.b, 'cmp-side-b'));
        wrap.appendChild(cols);

        wrap.appendChild(topConcernCard(a, b));
        wrap.appendChild(butterfly(a, b, labels));

        /* share-back: the URL carries both codes, so sending this link
           to the other person shows them the identical comparison */
        const shareBtn = el('button', 'btn', 'Share this comparison');
        shareBtn.addEventListener('click', () => {
            navigator.clipboard.writeText(location.href).then(() => {
                shareBtn.textContent = 'Copied!';
                setTimeout(() => { shareBtn.textContent = 'Share this comparison'; }, 1600);
            }).catch(() => { /* clipboard blocked: URL bar still works */ });
        });
        const shareRow = el('div', 'cmp-share-row');
        shareRow.appendChild(shareBtn);
        wrap.appendChild(shareRow);

        wrap.appendChild(el('p', 'cmp-note',
            'Scores are self-reported. This comparison was built entirely on ' +
            'your devices \u2014 nothing was sent to any server.'));

        APP.appendChild(wrap);
        window.scrollTo(0, 0);
    }

    function renderError(msg) {
        APP.innerHTML = '';
        const card = el('div', 'card welcome');
        card.appendChild(el('h1', 'brand', 'Hmm.'));
        card.appendChild(el('p', 'lede', msg));
        const b = el('button', 'btn', 'Take the survey');
        b.addEventListener('click', () => { location.href = 'assessment.html'; });
        card.appendChild(b);
        APP.appendChild(card);
    }

    /* ---------- boot ----------
       The fragment is deliberately NOT scrubbed — the URL is the share
       mechanism (both codes ride in #a/#b, so "Share this comparison"
       hands the whole page to the other person). Nothing is sent to any
       server either way; fragments never leave the browser. */

    const { a, b, aRaw, bRaw } = readCodes();
    if (a && b) {
        render(a, b, { aRaw, bRaw });
    } else {
        renderError(
            'This comparison link is incomplete or damaged. Both people\u2019s ' +
            'links are needed \u2014 ask for a fresh one.'
        );
    }
})();
