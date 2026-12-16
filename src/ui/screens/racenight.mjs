// Race night: 2-8 players on one device. Per sector, each player answers behind a
// "Pass to <name>" curtain, then everyone's answers are revealed together. A podium
// and one combined share text close the night. Optional Collisions rule: players who
// match the same answer in a sector get half points each.
import { challengeFor, encodeChallenge, lapTime, formatLap, TIERS, TIER_INDEX, GROUPS } from '../../engine/index.mjs';
import { h, tierLabel, tierOf, answersByTier, gemFact, shareButtons, linkBtn, challengeLink, challengeLabel, todayUTC, mixFor, randomSeed } from '../kit.mjs';
import * as warmup from './warmup.mjs';
import { createStage, createAnswerBar, answerTurn, waitNext, waitTap } from './sector.mjs';
import { towerTable } from './tower.mjs';

export const MIN_PLAYERS = 2;
export const MAX_PLAYERS = 8;

/** Display names stay distinct per slot even when players reuse a name. */
export function slotNames(names) {
  const clean = names.map((n, i) => [...String(n ?? '').trim()].slice(0, 12).join('') || `Player ${i + 1}`);
  const seen = new Map();
  return clean.map((n) => {
    const k = n.toLowerCase();
    const c = (seen.get(k) ?? 0) + 1;
    seen.set(k, c);
    return c > 1 ? `${n} (${c})` : n;
  });
}

/**
 * Score one sector for every slot. outcomes[i] = { input, result } (result from judge).
 * With collisions on, slots whose matched answers are identical get half points each.
 */
export function scoreSector(outcomes, { collisions = false } = {}) {
  const counts = new Map();
  for (const o of outcomes) if (o.result.ok) counts.set(o.result.answer.answer, (counts.get(o.result.answer.answer) ?? 0) + 1);
  return outcomes.map((o) => {
    const tier = o.result.ok ? o.result.tier : 'barriers';
    const collided = collisions && o.result.ok && counts.get(o.result.answer.answer) > 1;
    const base = o.result.ok ? o.result.points : 0;
    return { tier, points: collided ? Math.floor(base / 2) : base, collided, answer: o.result.ok ? o.result.answer.answer : '' };
  });
}

export function show(ctx) {
  setup(ctx);
}

function setup(ctx) {
  const saved = ctx.settings.name ? [ctx.settings.name, ''] : ['', ''];
  ctx.show((root) => {
    const list = h('ol.players');
    const addBtn = h('button.btn', { type: 'button', 'data-act': 'add-player' }, '+ Add player');
    const row = (value = '') => {
      const input = h('input.player-name', { type: 'text', maxlength: '12', value, autocomplete: 'off', 'aria-label': 'Player name' });
      const rm = h('button.btn.ghost.small', { type: 'button', 'aria-label': 'Remove player' }, '✖');
      const li = h('li', input, rm);
      rm.addEventListener('click', () => { if (list.children.length > MIN_PLAYERS) { li.remove(); sync(); } });
      return li;
    };
    const sync = () => {
      [...list.children].forEach((li, i) => { li.querySelector('input').placeholder = `Player ${i + 1}`; });
      addBtn.disabled = list.children.length >= MAX_PLAYERS;
      for (const b of list.querySelectorAll('li button')) b.disabled = list.children.length <= MIN_PLAYERS;
    };
    for (const n of saved) list.append(row(n));
    addBtn.addEventListener('click', () => { if (list.children.length < MAX_PLAYERS) { list.append(row()); sync(); list.lastChild.querySelector('input').focus(); } });
    sync();

    const lapChoice = h('fieldset.choices',
      h('legend', 'Lap'),
      ...[['daily', `Today's daily (7 sectors) — uses up everyone's solo daily on this device`], ['q3', 'Quick race: 3 fresh sectors'], ['q5', 'Sprint: 5 fresh sectors']].map(([v, label], i) =>
        h('label.check', h('input', { type: 'radio', name: 'lap', value: v, checked: i === 0 }), h('span', label))),
    );
    const collisions = h('input#collisions', { type: 'checkbox' });
    const form = h('form.panel',
      h('h1', 'Race night'),
      h('p', 'One device, 2–8 drivers. Each sector, pass the device: everyone answers in secret, then the sector reveal shows the lot.'),
      h('h2', 'Drivers'),
      list, addBtn,
      lapChoice,
      h('label.check', collisions, h('span', h('strong', 'Collisions'), ': identical answers in a sector score half points for everyone who gave them')),
      h('div.row', h('button.btn.primary', { type: 'submit', 'data-act': 'start-night' }, 'Lights out »'), linkBtn('#', 'Back')),
    );
    form.addEventListener('submit', (ev) => {
      ev.preventDefault();
      const names = slotNames([...list.querySelectorAll('input')].map((i) => i.value));
      const lap = form.querySelector('input[name=lap]:checked')?.value ?? 'daily';
      let challenge;
      if (lap === 'daily') challenge = challengeFor({ date: todayUTC() });
      else {
        const rounds = lap === 'q3' ? 3 : 5;
        challenge = challengeFor({ code: encodeChallenge({ kind: 'custom', seed: randomSeed(), groups: [...GROUPS], mix: mixFor(rounds), rounds, timer: 25 }) });
      }
      start(ctx, { names, challenge, collisions: collisions.checked });
    });
    root.append(h('section.screen.night', { 'data-screen': 'night-setup' }, form));
  });
}

function start(ctx, { names, challenge, collisions }) {
  warmup.show(ctx, {
    challenge,
    label: `Race night · ${challengeLabel(challenge)}`,
    onReady: (rounds) => night(ctx, { names, challenge, collisions, rounds }),
  });
}

function night(ctx, { names, challenge, collisions, rounds }) {
  let stage;
  let panel;
  let bar;
  const token = ctx.show((root) => {
    stage = createStage(ctx, { challenge, rounds });
    panel = h('div.card-slot');
    bar = createAnswerBar();
    root.append(h('section.screen.play.night-play', { 'data-screen': 'night' },
      stage.el,
      h('div.lap-strip', h('span', `Race night · ${names.length} drivers`), collisions ? h('span.badge', 'Collisions') : null),
      h('div.play-panel', panel, bar.el),
    ));
    ctx.audio.jingle('start');
    return () => { panel.__cancel?.(); stage.destroy(); };
  });
  // Curtain buttons get keyboard focus, and ignore clicks for a moment after they
  // appear, so an Enter held from the previous step can't press them. "I'm X — go"
  // focuses the answer box inside the tap, which is what lets iOS open the keyboard.
  const curtainButton = (btn) => btn.focus({ preventScroll: true });

  const players = names.map((name) => ({ name, tiers: [], points: 0, answers: [] }));

  (async () => {
    for (let i = 0; i < rounds.length; i++) {
      const round = rounds[i];
      stage.scene.setSector(i, rounds.length);
      const outcomes = [];
      for (let p = 0; p < players.length; p++) {
        if (!ctx.alive(token)) return;
        // Curtain: hide everything until the right driver has the device.
        stage.setSpeed(0.3);
        const ready = h('button.btn.primary.big', { type: 'button', 'data-act': 'ready' }, `I'm ${players[p].name} — go`);
        panel.replaceChildren(h('div.curtain', { 'data-player': p },
          h('p.kicker', `Sector ${i + 1}/${rounds.length} · driver ${p + 1} of ${players.length}`),
          h('h2', `Pass to ${players[p].name}`),
          h('p.dim', 'Everyone else: eyes off the screen.'),
          ready,
        ));
        bar.input.value = '';
        bar.setMode('idle', { placeholder: `Waiting for ${players[p].name}…` });
        curtainButton(ready);
        // The lap is under way once the first curtain opens: a daily's prompts are about
        // to be seen, so solo laps of it are practice from now on. (A red-flag warm-up
        // never gets here, so it doesn't use the daily up.)
        if (i === 0 && p === 0 && challenge.settings.kind === 'daily') {
          ctx.store.daily.start(challenge.code, { via: 'night', track: challenge.track.id, date: challenge.settings.date, rounds: challenge.settings.rounds });
        }
        await waitTap(ready, { onTap: () => bar.focus() });
        if (!ctx.alive(token)) return;
        const o = await answerTurn(ctx, panel, bar, { round, index: i, total: rounds.length, timer: challenge.settings.timer, stage, who: players[p].name });
        if (!ctx.alive(token)) return;
        outcomes.push(o);
        bar.input.value = '';
        if (p < players.length - 1) {
          const hide = h('button.btn.primary', { type: 'button', 'data-act': 'locked' }, 'Hide & pass »');
          panel.replaceChildren(h('div.curtain.locked', h('h2', '🔒 Locked in'), h('p.dim', 'Your answer is hidden until the sector reveal.'), hide));
          curtainButton(hide);
          await waitTap(hide);
        }
      }
      if (!ctx.alive(token)) return;

      // Sector reveal for everyone.
      const scored = scoreSector(outcomes, { collisions });
      scored.forEach((s, p) => {
        players[p].tiers.push(TIER_INDEX[s.tier]);
        players[p].points += s.points;
        players[p].answers.push(s.answer);
      });
      const best = scored.reduce((b, s) => (TIER_INDEX[s.tier] > TIER_INDEX[b.tier] ? s : b), scored[0]);
      stage.scene.setTowerColors(Array.from({ length: i + 1 }, (_, k) => TIERS[Math.max(...players.map((pl) => pl.tiers[k]))].id));
      stage.setSpeed(0.7);
      stage.playTier(best.tier);
      const last = i === rounds.length - 1;
      const next = h('button.btn.primary.next', { type: 'button', 'data-act': 'next' }, last ? 'Podium »' : 'Next sector »');
      panel.replaceChildren(h('div.reveal.night-reveal', { 'data-sector': i },
        h('p.kicker', `Sector ${i + 1} reveal`),
        h('h2.prompt', round.prompt),
        h('table.reveal-table',
          h('thead', h('tr', h('th', 'Driver'), h('th', 'Answer'), h('th', 'Tier'), h('th.num', 'Pts'))),
          h('tbody', scored.map((s, p) => h('tr', { class: s.collided ? 'collided' : '' },
            h('td', players[p].name),
            h('td', s.answer || (outcomes[p].input.trim() ? h('s', outcomes[p].input.trim()) : '—')),
            h('td', tierLabel(s.tier)),
            h('td.num', `+${s.points}`, s.collided ? h('span.collision', ' 💥 collision ½') : ''),
          ))),
        ),
        gemFact(round),
        answersByTier(round),
        h('div.row.next-row', next),
      ));
      panel.scrollIntoView?.({ block: 'start', behavior: 'instant' });
      await waitNext(bar, next, last ? 'podium' : 'next sector');
    }
    if (!ctx.alive(token)) return;
    ctx.audio.jingle('finish');
    podium(ctx, { players, challenge, rounds, collisions });
  })();
}

function podium(ctx, { players, challenge, rounds, collisions }) {
  const n = rounds.length;
  const ranked = players
    .map((p, slot) => ({ ...p, slot, lapMs: lapTime(p.points, n, challenge.track) }))
    .sort((a, b) => a.lapMs - b.lapMs || a.slot - b.slot);
  const medals = ['🥇', '🥈', '🥉'];
  const text = () => [
    `ElevenTenths Race Night · ${challengeLabel(challenge)} · ${challenge.track.name}${collisions ? ' · collisions on' : ''}`,
    ...ranked.map((p, i) => `${medals[i] ?? `${i + 1}.`} ${p.name} ${formatLap(p.lapMs)} ${p.tiers.map((t) => tierOf(t).emoji).join('')}`),
    `Race the same lap: ${challengeLink(challenge)}`,
  ].join('\n');

  ctx.show((root) => {
    const steps = [ranked[1], ranked[0], ranked[2]].map((p, i) => p && h('div.step', { class: `p${[2, 1, 3][i]}` },
      h('span.medal', medals[[1, 0, 2][i]]),
      h('span.name', p.name),
      h('span.lap', formatLap(p.lapMs)),
      h('span.block', String([2, 1, 3][i])),
    ));
    root.append(h('section.screen.podium', { 'data-screen': 'podium' },
      h('div.panel.hero.chequer',
        h('p.kicker', `${challengeLabel(challenge)} · ${challenge.track.name}`),
        h('h1', 'Podium'),
        h('div.podium-steps', steps),
      ),
      h('div.panel', towerTable(ranked.map((p) => ({ name: p.name, tiers: p.tiers, lapMs: p.lapMs, answers: p.answers })), {
        track: challenge.track, showAnswers: true, caption: 'Timing tower',
      })),
      h('div.panel',
        h('h2', 'Share the night'),
        h('pre.share-text#share-text', text()),
        shareButtons(text),
      ),
      h('div.row.end-actions',
        h('button.btn.primary', { type: 'button', on: { click: () => setup(ctx) } }, 'Another race'),
        linkBtn('#', 'Back to the grid'),
      ),
    ));
  });
}
