// Timing tower: compare results by lap time, with per-sector tier colours.
// #tower=<codes joined by ,> plus every friend's result collected from #r= links.
import { decodeResult, encodeResult, challengeFor } from '../../engine/index.mjs';
import { formatLap } from '../../engine/challenge.mjs';
import { resultFits } from '../storage.mjs';
import { h, tierChip, lapOfTiers, trackOf, linkBtn, challengeLabel, challengeHash, copyText, parseResultRef } from '../kit.mjs';

/**
 * rows: [{ name, tiers, lapMs?, you?, answers?, note? }] (lapMs defaults to the tiers' lap)
 * Returns a <table> sorted by lap with gaps to the leader.
 */
export function towerTable(rows, { track, showAnswers = false, caption } = {}) {
  const sorted = rows
    .map((r) => ({ ...r, lapMs: r.lapMs ?? lapOfTiers(r.tiers, track) }))
    .sort((a, b) => a.lapMs - b.lapMs);
  const lead = sorted[0]?.lapMs ?? 0;
  const sectors = Math.max(0, ...sorted.map((r) => r.tiers.length));
  return h('table.tower',
    caption ? h('caption', caption) : null,
    h('thead', h('tr',
      h('th', { scope: 'col' }, 'P'),
      h('th', { scope: 'col' }, 'Driver'),
      h('th', { scope: 'col', class: 'num' }, 'Lap'),
      h('th', { scope: 'col', class: 'num gap-col' }, 'Gap'),
      h('th', { scope: 'col' }, `Sectors (${sectors})`),
    )),
    h('tbody', sorted.map((r, i) => h('tr', { class: r.you ? 'you' : '' },
      h('td.pos', String(i + 1)),
      h('td.driver',
        h('span.name', r.name), r.you ? h('span.badge', 'You') : null, r.note ? h('span.dim', ` ${r.note}`) : null,
        showAnswers && r.answers ? h('details.row-answers', h('summary', 'answers'), r.answers.map((a, j) => h('div', `S${j + 1} ${a || '—'}`))) : null,
      ),
      h('td.num.lap', formatLap(r.lapMs)),
      h('td.num.gap-col', i === 0 ? 'LEADER' : `+${((r.lapMs - lead) / 1000).toFixed(3)}`),
      h('td.sectors', r.tiers.map((t, j) => tierChip(t, { label: `S${j + 1}` }))),
    ))),
  );
}

/** Group decoded results by challenge code. */
function byChallenge(results) {
  const map = new Map();
  for (const r of results) {
    if (!map.has(r.challenge)) map.set(r.challenge, []);
    const list = map.get(r.challenge);
    if (!list.some((x) => x.code === r.code)) list.push(r);
  }
  return map;
}

/** codes: [{ code, tag }] from parseResultRef (plain strings are accepted too). */
export function show(ctx, { codes = [] }) {
  const pasted = codes.map((c) => {
    const ref = typeof c === 'string' ? parseResultRef(c) : c;
    const r = decodeResult(ref.code);
    return { raw: ref.code, tag: ref.tag, r: r && resultFits(r) ? r : null };
  });
  const bad = pasted.filter((p) => !p.r).map((p) => p.raw);
  const fromHash = pasted.filter((p) => p.r && !ctx.store.own.is(p.r, p.tag)) // your lap shows as the You row
    .map((p) => ({ ...p.r, code: encodeResult(p.r) }));
  // Codes in a #tower= link are shown, not saved: only opened #r= links become friends.
  const friends = ctx.store.friends.list();
  const groups = byChallenge([...fromHash, ...friends]);
  // Focus on the challenges named in the hash, if any.
  const focus = fromHash.length ? new Set(fromHash.map((r) => r.challenge)) : null;
  const history = ctx.store.history.list();
  const myName = ctx.settings.name || 'You';

  ctx.show((root) => {
    const area = h('textarea.paste', { rows: 3, placeholder: 'Paste result links or codes here, one per line', 'aria-label': 'Result links or codes' });
    const err = h('p.feedback', { role: 'status', 'aria-live': 'polite' });
    const add = h('button.btn.primary', {
      type: 'button',
      'data-act': 'add',
      on: {
        click() {
          const items = area.value.split(/[\s,]+/).map((s) => s.trim()).filter(Boolean);
          const good = items.map((s) => decodeResult(parseResultRef(s).code)).filter((r) => r && resultFits(r)).map(encodeResult);
          if (!good.length) { err.textContent = items.length ? 'That link looks damaged: nothing readable in there.' : 'Paste at least one result link.'; return; }
          ctx.go(`#tower=${[...new Set([...fromHash.map((r) => r.code), ...good])].join(',')}`);
        },
      },
    }, 'Add to tower');

    const sections = [];
    for (const [code, list] of groups) {
      if (focus && !focus.has(code)) continue;
      const challenge = challengeFor({ code });
      if (!challenge) continue;
      const mine = history.find((e) => e.challenge === code);
      const rows = list.map((r) => ({ name: r.name, tiers: r.tiers, answers: r.answers }));
      if (mine) rows.push({ name: myName, tiers: mine.tiers, lapMs: mine.lapMs, you: true });
      sections.push(h('div.panel.tower-panel',
        h('h2', `${challengeLabel(challenge)} · ${trackOf(challenge.track.id).name}`),
        towerTable(rows, { track: challenge.track, showAnswers: !!mine }),
        h('div.row',
          mine ? null : linkBtn(challengeHash(challenge), 'Race this lap »', 'primary'),
          !mine && rows.some((r) => r.answers) ? h('span.dim', 'Answers unlock after you race this one.') : null,
        ),
      ));
    }
    const link = location.href;
    root.append(h('section.screen.tower-screen', { 'data-screen': 'tower' },
      h('div.panel',
        h('h1', 'Timing tower'),
        h('p.dim', 'Results from friends land here automatically when you open their links. Paste more below.'),
        bad.length ? h('p.note.warn', `That link looks damaged: couldn't read ${bad.length} code${bad.length > 1 ? 's' : ''}.`) : null,
        area, h('div.row', add, fromHash.length
          ? h('button.btn', { type: 'button', on: { click: async () => { err.textContent = (await copyText(link)) ? 'Tower link copied!' : ''; } } }, 'Copy tower link')
          : null), err,
      ),
      sections.length ? sections : h('div.panel', h('p', 'No results yet. Share a lap, or open a friend\'s result link.')),
      h('div.row', linkBtn('#', 'Back to the grid')),
    ));
  });
}
