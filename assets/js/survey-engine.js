/**
 * survey-engine.js — "My Threat Model" — pure logic module.
 * No DOM access. All functions take data + state in, return values out.
 * Consumes MTM_DATA (survey-data.js). Exposes MTM_ENGINE globally.
 *
 * RESPONSIBILITIES
 * - Answer state (screen selections, core answers, conditional answers)
 * - Branching: which conditionals to show, given current core answers
 * - Scoring: category % -> category tier (Relaxed / Moderate / Strict)
 * - Overall tier: median of category tiers (ties break toward the
 *   stricter tier), raised to the screen-derived risk floor, with a
 *   divergence note and a split indicator
 */

var MTM_ENGINE = ((DATA) => {

  /* ------------------------- Tunable constants ------------------------- */

  // Category tier bands, as % of maximum possible core points.
  // 0-33% Relaxed, 34-66% Moderate, 67%+ Strict. (Tune after real data.)
  const TIERS = ['relaxed', 'moderate', 'strict'];
  const TIER_LABELS = { relaxed: 'Relaxed', moderate: 'Moderate', strict: 'Strict' };
  const BANDS = { moderate: 34, strict: 67 }; // % thresholds

  const LEVEL_RANK = { not_important: 0, somewhat: 1, very: 2 };
  const TIER_RANK = { relaxed: 0, moderate: 1, strict: 2 };

  /* Share-code codec: packs the comparison-relevant slice of a result
   * set (8 category percentages, overall tier, screening flags, plus a
   * random nonce) into a URL-fragment-safe string. Fragments (#...)
   * are never sent to any server. Pure functions. */
  const SCREEN_IDS = (DATA.SCREEN && DATA.SCREEN.items
    ? DATA.SCREEN.items.map(i => i.id) : []);

  function encodeShare(R) {
    if (!R || !R.overall || !Array.isArray(R.categories)) return null;
    /* 'none' ("none of the above") is deliberately excluded from share
       codes — carrying it adds bytes and no meaning. decodeShare knows
       nothing of it, by design. */
    const bits = (R.flagged || []).reduce((m, f) => {
      if (f.id === 'none') return m;
      const i = SCREEN_IDS.indexOf(f.id);
      return i < 0 ? m : m | (1 << i);
    }, 0);
    const payload = {
      v: 1,
      t: TIER_RANK[R.overall.tier],
      p: R.categories.map(c => Math.max(0, Math.min(100, c.pct))),
      f: bits,
      /* Random suffix so identical answers yield distinct links.
         Uniqueness only — this is not a security mechanism. */
      n: Math.random().toString(36).slice(2, 8)
    };
    return btoa(JSON.stringify(payload))
      .replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  }

  function decodeShare(code) {
    try {
      /* base64url → base64, restoring '=' padding stripped when encoding */
      const b64 = code.replace(/-/g, '+').replace(/_/g, '/') +
        '==='.slice((code.length + 3) % 4);
      const d = JSON.parse(atob(b64));
      if (d.v !== 1 || !Array.isArray(d.p) || d.p.length !== 8 ||
          !Number.isInteger(d.f)) {
        return null;
      }
      const pcts = d.p.map(n => Math.max(0, Math.min(100, Number(n) || 0)));
      /* 'none' is never encoded (the share link omits it), so no special
         handling here. Screen items without matching data come back as
         bare {id} objects — enough for the compare page. */
      const flags = SCREEN_IDS.filter((id, i) => d.f & (1 << i))
        .map(id => (DATA.SCREEN.items.find(s => s.id === id) || { id }));
      return {
        pcts,
        tier: TIERS[d.t] || 'moderate',
        flags,
        nonce: d.n || ''
      };
    } catch (e) {
      return null;
    }
  }

  /* Payload identity ignoring the random nonce (the nonce exists only
   * to make identical answers produce distinct links — it is not a
   * security measure): two codes for the same answers compare equal
   * even if minted at different times. */
  function canonicalCode(code) {
    const d = decodeShare(code);
    if (!d) return null;
    return JSON.stringify({
      t: d.tier,
      p: d.pcts,
      f: d.flags.map(x => x.id).sort()
    });
  }

  /* ------------------------------ State ------------------------------- */

  function createState() {
    return {
      screen: [],        // array of screen item ids checked
      cores: {},         // coreId -> 'not_important' | 'somewhat' | 'very'
      conditionals: {}   // conditionalId -> option id or [option ids]
    };
  }

  function toggleScreenItem(state, itemId) {
    const item = DATA.SCREEN.items.find(i => i.id === itemId);
    if (!item) return;
    const idx = state.screen.indexOf(itemId);

    if (item.mutuallyExclusive) {
      // Checking "none" clears everything else; checking anything clears "none".
      state.screen = (idx === -1) ? [itemId] : [];
    } else {
      if (idx === -1) state.screen.push(itemId);
      else state.screen.splice(idx, 1);
      const noneIdx = state.screen.indexOf('none');
      if (noneIdx !== -1) state.screen.splice(noneIdx, 1);
    }
  }

  function setCoreAnswer(state, coreId, level) {
    state.cores[coreId] = level;
    // Retract conditional answers whose triggers are no longer satisfied
    // (handles a user lowering a core answer after answering a conditional).
    DATA.CATEGORIES.forEach(cat => cat.conditionals.forEach(cond => {
      if (state.conditionals[cond.id] !== undefined &&
          !isTriggered(cond, state)) {
        delete state.conditionals[cond.id];
      }
    }));
  }

  function setConditionalAnswer(state, conditionalId, optionId) {
    state.conditionals[conditionalId] = optionId;
  }

  /* ---------------------------- Branching ----------------------------- */

  function meetsTrigger(trigger, state) {
    const level = state.cores[trigger.coreId];
    if (!level) return false;
    return LEVEL_RANK[level] >= LEVEL_RANK[trigger.minLevel];
  }

  function isTriggered(cond, state) {
    return cond.triggers.some(t => meetsTrigger(t, state));
  }

  // All conditionals currently due to be shown, grouped by category id.
  function pendingConditionals(state) {
    const map = {}; // categoryId -> [conditional]
    DATA.CATEGORIES.forEach(cat => {
      const due = cat.conditionals.filter(c =>
        isTriggered(c, state) && state.conditionals[c.id] === undefined);
      if (due.length) map[cat.id] = due;
    });
    return map;
  }

  // Has the user answered everything required to reach the results page?
  function isComplete(state) {
    const allCoresAnswered = DATA.CATEGORIES.every(cat =>
      cat.cores.every(c => state.cores[c.id] !== undefined));
    if (!allCoresAnswered) return false;
    // Every *shown* conditional must be answered (pending = shown, unanswered).
    return Object.keys(pendingConditionals(state)).length === 0;
  }

  /* ----------------------------- Scoring ------------------------------ */

  function categoryScore(state, cat) {
    const pts = cat.cores.reduce((sum, c) =>
      sum + (DATA.POINTS[state.cores[c.id]] ?? 0), 0);
    const max = cat.cores.length * DATA.POINTS.very;
    return { points: pts, max, pct: max ? Math.round(pts / max * 100) : 0 };
  }

  function pctToTier(pct) {
    if (pct >= BANDS.strict) return 'strict';
    if (pct >= BANDS.moderate) return 'moderate';
    return 'relaxed';
  }

  // Gate for core advice: answered somewhat-or-very renders the single
  // advice string; not_important renders nothing. (One advice field per
  // question — no separate short/long tiers.)
  function adviceLevel(coreAnswer) {
    if (coreAnswer === 'very') return 'high';
    if (coreAnswer === 'somewhat') return 'mid';
    return null; // not_important — no advice
  }

  function categoryResults(state) {
    return DATA.CATEGORIES.map(cat => {
      const score = categoryScore(state, cat);
      return {
        id: cat.id,
        name: cat.name,
        points: score.points,
        max: score.max,
        pct: score.pct,
        tier: pctToTier(score.pct),
        // Cores with renderable advice, in order.
        adviceCores: cat.cores
          .filter(c => adviceLevel(state.cores[c.id]) !== null)
          .map(c => ({
            id: c.id,
            text: c.text,
            title: c.adviceTitle,
            advice: c.advice,
            answer: state.cores[c.id]
          })),
        // Answered conditionals with their chosen option(s) + advice.
        answeredConditionals: cat.conditionals
          .filter(c => state.conditionals[c.id] !== undefined)
          .map(c => {
            const ans = state.conditionals[c.id];
            const picked = Array.isArray(ans)
              ? c.options.filter(o => ans.includes(o.id))
              : c.options.filter(o => o.id === ans);
            return {
              id: c.id,
              question: c.question,
              answers: picked.map(o => o.text),
              advices: picked.map(o => o.advice).filter(Boolean)
            };
          })
      };
    });
  }

  /* ------------------------- Screen & risk floor ---------------------- */

  function screenItems(state) {
    return state.screen
      .map(id => DATA.SCREEN.items.find(i => i.id === id))
      .filter(Boolean);
  }

  function riskFloor(state) {
    const checked = screenItems(state)
      .filter(i => i.riskFloor && i.riskFloor !== 'none');
    if (!checked.length) return 'none';
    if (checked.some(i => i.riskFloor === 'strict')) return 'strict';
    const moderates = checked.filter(i => i.riskFloor === 'moderate').length;
    return moderates >= 2 ? 'strict' : 'moderate';
  }

  /* ---------------------------- Overall tier -------------------------- */

  function overallTier(state, cats) {
    // 1. Median of category tiers: sort the tiers and take the middle.
    //    Even count (8 cats) = a tie straddling the middle; we take the
    //    UPPER-middle value, so ties break toward the more cautious tier.
    const sorted = cats.map(c => TIER_RANK[c.tier]).sort((a, b) => a - b);
    const mid = Math.floor(sorted.length / 2);
    const upperMed = sorted[mid];       // upper-middle (ties break up)
    const lowerMed = sorted[mid - 1];   // lower-middle (undefined if odd count)
    const isSplit = sorted.length % 2 === 0 && upperMed !== lowerMed;
    const medianTier = TIERS[upperMed];

    // 2. Screen risk floor: the overall tier can never fall below the
    //    floor implied by the high-risk screen.
    const floor = riskFloor(state);
    const tier = (TIER_RANK[floor] > TIER_RANK[medianTier]) ? floor : medianTier;

    // 3. Divergence: categories running a full tier ABOVE the median.
    //    Called out in the results copy / nuanced tile state.
    const divergent = cats
      .filter(c => TIER_RANK[c.tier] > upperMed)
      .map(c => ({ name: c.name, tier: c.tier }));

    return {
      tier,
      medianTier,
      floorApplied: floor,
      isSplit,
      divergentCategories: divergent
    };
  }

  /* ---------------------------- Final results ------------------------- */

  function compileResults(state) {
    const cats = categoryResults(state);
    const overall = overallTier(state, cats);
    const flagged = screenItems(state);

    return {
      complete: isComplete(state),
      overall: {
        tier: overall.tier,
        label: TIER_LABELS[overall.tier],
        medianTier: overall.medianTier,
        isSplit: overall.isSplit,
        divergentCategories: overall.divergentCategories,
        riskFloor: overall.floorApplied
      },
      flagged: flagged.map(i => ({
        id: i.id, text: i.text, advice: i.advice, action: i.action
      })),
      categories: cats
    };
  }

  /* ------------------------- Action steps ----------------------------- */

  /** Build tiered action lists from compiled results.
   *  now/soon/later derive from categories that ran strict/moderate/relaxed.
   *  An action lands in its authored tier only if the user's categories
   *  justify at least that urgency; otherwise it's demoted to the user's
   *  best matching tier. Flag-derived items lead 'now'. */
  function compileActions(results, cap = 5) {
    const tierOf = { strict: 'now', moderate: 'soon', relaxed: 'later' };
    const order = ['now', 'soon', 'later'];
    const catTier = {};
    results.categories.forEach(c => { catTier[c.id] = c.tier; });

    const out = { now: [], soon: [], later: [] };
    (DATA.ACTIONS || []).forEach(a => {
      // Actions can require a served category to reach a minimum tier
      // before they're offered (e.g. Signal needs a real messaging concern).
      if (a.minTier) {
        const need = TIER_RANK[a.minTier];
        const ok = a.serves.some(id => TIER_RANK[catTier[id]] >= need);
        if (!ok) return;
      }
      let best = null;
      a.serves.forEach(catId => {
        const t = tierOf[catTier[catId]];
        if (!t) return;
        if (!best || order.indexOf(t) < order.indexOf(best)) best = t;
      });
      const placed = (best && order.indexOf(best) <= order.indexOf(a.tier))
        ? a.tier
        : best;
      if (placed && out[placed].length < cap) out[placed].push(a);
    });

    // Flag-driven actions (screen items with an authored `action`) lead 'now'.
    results.flagged.forEach(i => {
      if (i.action) {
        out.now.unshift({
          id: 'flag-' + i.id,
          title: i.action,
          detail: i.advice || '',
          url: null,
          serves: [],
          flag: true
        });
      }
    });

    return out;
  }

  return {
    TIERS, TIER_LABELS, BANDS, LEVEL_RANK, TIER_RANK,
    createState, toggleScreenItem, setCoreAnswer, setConditionalAnswer,
    meetsTrigger, isTriggered, pendingConditionals, isComplete,
    categoryScore, pctToTier, adviceLevel, categoryResults,
    screenItems, riskFloor, overallTier, compileResults, compileActions,
    encodeShare, decodeShare, canonicalCode
  };
})(typeof MTM_DATA !== 'undefined' ? MTM_DATA : null);
