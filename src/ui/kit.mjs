// Small shared UI helpers: DOM builder, tier chips, links, sharing, answer lists.
import { TIERS, TIER_INDEX } from '../engine/tiers.mjs';
import { TRACKS } from '../engine/tracks.mjs';
import { lapTime } from '../engine/challenge.mjs';

/** h('div.card#id', {attrs, on: {click}}, ...children) */
export function h(spec, props, ...kids) {
  if (props === null || typeof props !== 'object' || props instanceof Node || Array.isArray(props)) {
    if (props !== undefined && props !== null) kids.unshift(props);
    props = {};
  }
  const [, tag = 'div', rest = ''] = /^([a-z0-9-]*)(.*)$/i.exec(spec);
  const el = document.createElement(tag || 'div');
  for (const part of rest.match(/[.#][^.#]+/g) ?? []) {
    if (part[0] === '.') el.classList.add(part.slice(1));
    else el.id = part.slice(1);
  }
  for (const [k, v] of Object.entries(props)) {
    if (v === undefined || v === null || v === false) continue;
    if (k === 'on') for (const [ev, fn] of Object.entries(v)) el.addEventListener(ev, fn);
    else if (k === 'style' && typeof v === 'object') {
      for (const [prop, val] of Object.entries(v)) {
        if (prop.startsWith('--')) el.style.setProperty(prop, val);
        else el.style[prop] = val;
      }
    }
    else if (k === 'class') el.classList.add(...String(v).split(/\s+/).filter(Boolean));
    else if (k in el && typeof v !== 'string') el[k] = v;
    else el.setAttribute(k, v === true ? '' : v);
  }
  append(el, kids);
  return el;
}

function append(el, kids) {
  for (const k of kids.flat(Infinity)) {
    if (k === null || k === undefined || k === false) continue;
    el.append(k instanceof Node ? k : document.createTextNode(String(k)));
  }
}

/** Shape symbols, so tiers never rely on colour alone. */
export const SYMBOL = { barriers: '✖', yellow: '●', oversteer: '↻', green: '▲', latebraker: '»', purple: '◆', eleven: '★' };

export const tierOf = (t) => (typeof t === 'number' ? TIERS[t] : TIERS[TIER_INDEX[t]]) ?? TIERS[0];
export const trackOf = (id) => TRACKS.find((t) => t.id === id) ?? TRACKS[0];

/** Compact coloured square with the tier symbol (timing tower cells). */
export function tierChip(t, { label } = {}) {
  const tier = tierOf(t);
  return h('span.chip', { style: { '--c': tier.color }, title: tier.name, 'aria-label': label ?? tier.name }, SYMBOL[tier.id]);
}

/** "🟪 ◆ Purple Sector" label. */
export function tierLabel(t) {
  const tier = tierOf(t);
  return h('span.tier-label', { style: { '--c': tier.color } }, `${tier.emoji} `, h('span.sym', SYMBOL[tier.id]), ` ${tier.name}`);
}

export const scoreOf = (tiers) => tiers.reduce((s, t) => s + tierOf(t).points, 0);
export const lapOfTiers = (tiers, track) => lapTime(scoreOf(tiers), tiers.length, track);

export const todayUTC = () => new Date().toISOString().slice(0, 10);

const base = () => `${location.origin}${location.pathname}`;
/** A result link; `tag` marks it as this device's lap (see storage `own`). */
export const resultLink = (code, tag) => `${base()}#r=${code}${tag ? `&k=${tag}` : ''}`;

/**
 * Split a pasted result reference ("<code>", "<code>&k=<tag>", a full link, with
 * trailing chat punctuation) into { code, tag }. Never throws.
 */
export function parseResultRef(s) {
  const str = String(s ?? '').trim();
  const mark = Math.max(str.lastIndexOf('#r='), str.lastIndexOf('#tower='));
  const amp = str.indexOf('&', mark >= 0 ? mark : 0);
  const code = (amp >= 0 ? str.slice(0, amp) : str).replace(/[.,;:!?)\]'"”’]+$/, '');
  const m = amp >= 0 ? /(?:^|&)k=([a-z0-9]{4,16})/.exec(str.slice(amp)) : null;
  return { code, tag: m ? m[1] : null };
}
export const challengeHash = (challenge) =>
  challenge.settings.kind === 'daily' ? `#d=${challenge.settings.date}` : `#c=${challenge.code}`;
export const challengeLink = (challenge) => `${base()}${challengeHash(challenge)}`;
export const challengeLabel = (challenge) =>
  challenge.settings.kind === 'daily' ? `Daily ${challenge.settings.date}` : `Custom ${challenge.code}`;

/** Copy text; falls back to a hidden textarea for non-secure contexts. */
export async function copyText(text) {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    const ta = h('textarea', { style: { position: 'fixed', opacity: '0' } }, text);
    document.body.append(ta);
    ta.select();
    let ok = false;
    try { ok = document.execCommand('copy'); } catch { /* ignore */ }
    ta.remove();
    return ok;
  }
}

/** Copy + (when supported) native Share buttons for a text getter. */
export function shareButtons(getText, { title = 'ElevenTenths' } = {}) {
  const status = h('span.status', { role: 'status', 'aria-live': 'polite' });
  const copy = h('button.btn', {
    type: 'button',
    'data-act': 'copy',
    on: { click: async () => { status.textContent = (await copyText(getText())) ? 'Copied!' : 'Copy failed: select the text instead'; } },
  }, 'Copy');
  const kids = [copy];
  if (typeof navigator.share === 'function') {
    kids.push(h('button.btn', {
      type: 'button',
      'data-act': 'share',
      on: { click: () => navigator.share({ title, text: getText() }).catch(() => {}) },
    }, 'Share'));
  }
  return h('div.row.share-actions', kids, status);
}

/** Expandable "accepted answers by tier" list: the learning moment. */
export function answersByTier(round, { highlight } = {}) {
  const groups = new Map();
  for (const a of round.answers) {
    if (!groups.has(a.tier)) groups.set(a.tier, []);
    groups.get(a.tier).push(a);
  }
  const order = [...TIERS].reverse().filter((t) => groups.has(t.id));
  const pop = (a) => a.popularity ?? 0;
  const body = order.map((t) => {
    const list = groups.get(t.id).sort((a, b) => pop(a) - pop(b));
    const shown = list.slice(0, 40);
    return h('div.by-tier', { style: { '--c': t.color } },
      h('div.by-tier-head', `${t.emoji} ${SYMBOL[t.id]} ${t.name}`, h('span.dim', ` · ${t.points} pts · ${list.length}`)),
      h('div.by-tier-list', shown.map((a, i) => [
        i ? ', ' : '',
        a.answer === highlight ? h('mark', a.answer) : a.answer,
      ]), list.length > shown.length ? h('span.dim', ` +${list.length - shown.length} more`) : ''),
    );
  });
  return h('details.answers', h('summary', `Accepted answers by tier (${round.answers.length})`), body);
}

/** "Eleven Tenths: <answer> — <fact>" gem block, or nothing. */
export function gemFact(round) {
  if (!round.gem) return null;
  return h('p.gem', h('strong', `✨ Eleven Tenths: ${round.gem.answer}`), round.gem.fact ? ` — ${round.gem.fact}` : '');
}

/** Generic message screen (errors, damaged links). */
export function messageScreen(root, { title, text, flag = '', actions = [] }) {
  root.append(h('section.screen.message', { 'data-screen': 'message' },
    h('div.panel', { class: flag },
      h('h1', title),
      h('p', text),
      h('div.row', actions),
    )));
}

/** A link styled as a button. */
export const linkBtn = (href, text, cls = '') => h('a.btn', { href, class: cls }, text);

/** Mix for n sectors: about 2/7 easy, 2/7 deep, the rest mid. */
export function mixFor(n) {
  const e = Math.round((n * 2) / 7);
  const d = Math.round((n * 2) / 7);
  return [e, n - e - d, d];
}

/** Random uint32 seed. */
export function randomSeed() {
  const a = new Uint32Array(1);
  crypto.getRandomValues(a);
  return a[0] >>> 0;
}
