// The lap: canvas stage plus, per sector, a 3 s preview, the timed answer input
// (rejected answers retry while time remains), and the reveal (tier, points, fact,
// accepted answers by tier). Also exports the stage and turn pieces for race night.
import { judge, TIER_INDEX, TIERS, lapTime } from '../../engine/index.mjs';
import { createScene } from '../render/scene.mjs';
import { h, tierLabel, tierOf, answersByTier, gemFact, challengeLabel } from '../kit.mjs';

export const PREVIEW_MS = 3000;
const ENGINE_HZ = 10;

/** Canvas stage with the scene and a throttled engine sound. */
export function createStage(ctx, { challenge, rounds }) {
  const canvas = h('canvas.scene', { role: 'img' });
  const el = h('div.stage', canvas);
  const scene = createScene(canvas, {
    track: challenge.track.id,
    series: rounds[0]?.series,
    ...(ctx.settings.reducedMotion ? { reducedMotion: true } : {}),
  });
  scene.setSector(0, rounds.length);
  let speed = 0.4;
  scene.setSpeed(speed);
  const tick = setInterval(() => ctx.audio.engine(speed), 1000 / ENGINE_HZ);
  return {
    el,
    scene,
    setSpeed(v) { speed = v; scene.setSpeed(v); },
    /** Play a tier effect and its sting together. */
    playTier(tierId) {
      ctx.audio.tier(tierId);
      return scene.playTier(tierId);
    },
    destroy() {
      clearInterval(tick);
      ctx.audio.stopEngine();
      scene.destroy();
    },
  };
}

/**
 * One answer turn in `panel`: preview, then input with the timer.
 * Resolves { input, result } where result is judge()'s output (a miss on pass/timeout).
 */
export function answerTurn(ctx, panel, { round, index, total, timer, stage, who }) {
  return new Promise((resolve) => {
    const secs = h('span.secs', '');
    const fill = h('span.fill');
    const input = h('input.answer-input', {
      type: 'text', id: 'answer', name: 'answer', autocomplete: 'off', autocapitalize: 'off', autocorrect: 'off', spellcheck: 'false',
      enterkeyhint: 'go', maxlength: '120', placeholder: 'Get ready…', 'aria-label': 'Your answer', readOnly: true,
    });
    const go = h('button.btn.primary.go', { type: 'submit', disabled: true }, 'GO');
    const pass = h('button.btn.ghost.pass', { type: 'button', disabled: true }, 'Pass');
    const feedback = h('p.feedback', { role: 'status', 'aria-live': 'polite' });
    const form = h('form.answer-form', { autocomplete: 'off' }, input, go, pass);
    const card = h('div.prompt-card', { 'data-difficulty': round.difficulty },
      h('div.meta',
        h('span', `S${index + 1}/${total}`),
        h('span', `${round.series ?? round.group} · ${String(round.difficulty).toUpperCase()}`),
        who ? h('span.who', who) : null,
      ),
      h('h2.prompt', { id: 'prompt' }, round.prompt),
      h('div.timer', { 'aria-hidden': 'true', hidden: !timer }, fill, secs),
    );
    panel.replaceChildren(card, form, feedback);
    input.focus({ preventScroll: true });

    let deadline = 0;
    let iv = 0;
    let lastSec = -1;
    let done = false;
    const finish = (value) => {
      if (done) return;
      done = true;
      clearInterval(iv);
      clearTimeout(previewTimer);
      input.readOnly = true;
      go.disabled = true;
      pass.disabled = true;
      resolve(value);
    };
    const miss = (text) => ({ input: text, result: { ok: false, input: text, tier: 'barriers', points: 0, corrected: false } });

    // Preview: the prompt is readable but the box is locked.
    stage?.setSpeed(0.45);
    let left = Math.ceil(PREVIEW_MS / 1000);
    secs.textContent = '';
    feedback.textContent = `Read the prompt… ${left}`;
    const countdown = setInterval(() => {
      left -= 1;
      if (left > 0) feedback.textContent = `Read the prompt… ${left}`;
    }, 1000);
    const previewTimer = setTimeout(() => {
      clearInterval(countdown);
      if (done) return;
      start();
    }, PREVIEW_MS);
    panel.__cancel = () => { clearInterval(countdown); finish(miss('')); };

    function start() {
      stage?.setSpeed(0.85);
      input.readOnly = false;
      input.placeholder = 'Type any correct answer';
      go.disabled = false;
      pass.disabled = false;
      feedback.textContent = '';
      input.focus({ preventScroll: true });
      if (timer > 0) {
        deadline = performance.now() + timer * 1000;
        const draw = () => {
          const ms = Math.max(0, deadline - performance.now());
          const s = Math.ceil(ms / 1000);
          fill.style.width = `${(ms / (timer * 1000)) * 100}%`;
          secs.textContent = `${s}s`;
          card.classList.toggle('hurry', s <= 5);
          if (s !== lastSec) {
            lastSec = s;
            if (s > 0) ctx.audio.tick(s);
          }
          if (ms <= 0) {
            // Time: whatever is left in the box is checked once.
            const text = input.value;
            const r = judge(round, text);
            finish(r.ok ? { input: text, result: r } : miss(text));
          }
        };
        draw();
        iv = setInterval(draw, 100);
      }
    }

    form.addEventListener('submit', (ev) => {
      ev.preventDefault();
      if (done || input.readOnly) return;
      const text = input.value;
      if (!text.trim()) { feedback.textContent = 'Type an answer, or Pass.'; return; }
      const r = judge(round, text);
      if (r.ok) { finish({ input: text, result: r }); return; }
      feedback.textContent = `No match for “${text.trim()}”. Try again${timer ? ' while the clock runs' : ''}.`;
      card.classList.remove('shake');
      void card.offsetWidth; // restart the animation
      card.classList.add('shake');
      input.select();
    });
    pass.addEventListener('click', () => { if (!done && !input.readOnly) finish(miss('')); });
  });
}

/** Reveal for one player's answer. */
export function revealView(round, { input, result }, { points = result.points, note } = {}) {
  const tierId = result.ok ? result.tier : 'barriers';
  const said = result.ok
    ? h('p.said', '✔ ', h('strong', result.answer.answer), result.corrected ? h('span.dim', ` (you typed “${input.trim()}”)`) : '')
    : h('p.said', input.trim() ? `✖ No match for “${input.trim()}”.` : '✖ No answer.');
  return h('div.reveal', { 'data-tier': tierId, style: { '--c': tierOf(tierId).color } },
    h('div.reveal-head', h('h2.tier-big', tierLabel(tierId)), h('span.points', `+${points}`)),
    said,
    note ? h('p.note', note) : null,
    gemFact(round),
    answersByTier(round, { highlight: result.ok ? result.answer.answer : undefined }),
  );
}

/** Solo lap. Calls onFinish({ tiers, answers, score, lapMs }). */
export function show(ctx, { challenge, rounds, practice, onFinish }) {
  let stage;
  let panel;
  const token = ctx.show((root) => {
    stage = createStage(ctx, { challenge, rounds });
    panel = h('div.play-panel');
    root.append(h('section.screen.play', { 'data-screen': 'sector' },
      stage.el,
      h('div.lap-strip',
        h('span', challengeLabel(challenge)),
        practice ? h('span.badge', 'Practice') : null,
      ),
      panel,
    ));
    ctx.audio.jingle('start');
    return () => { panel.__cancel?.(); stage.destroy(); };
  });

  const tiers = [];
  const answers = [];
  let score = 0;
  (async () => {
    for (let i = 0; i < rounds.length; i++) {
      if (!ctx.alive(token)) return;
      stage.scene.setSector(i, rounds.length);
      const outcome = await answerTurn(ctx, panel, { round: rounds[i], index: i, total: rounds.length, timer: challenge.settings.timer, stage });
      if (!ctx.alive(token)) return;
      const tierId = outcome.result.ok ? outcome.result.tier : 'barriers';
      tiers.push(TIER_INDEX[tierId]);
      answers.push(outcome.result.ok ? outcome.result.answer.answer : '');
      score += outcome.result.points;
      stage.scene.setTowerColors(tiers.map((t) => TIERS[t].id));
      stage.setSpeed(0.7);
      stage.playTier(tierId);
      const last = i === rounds.length - 1;
      const next = h('button.btn.primary.next', { type: 'button', 'data-act': 'next' }, last ? 'Chequered flag »' : 'Next sector »');
      panel.replaceChildren(revealView(rounds[i], outcome), h('div.row.next-row', next));
      next.focus({ preventScroll: true });
      panel.scrollIntoView?.({ block: 'nearest' });
      await new Promise((r) => next.addEventListener('click', r, { once: true }));
    }
    if (!ctx.alive(token)) return;
    ctx.audio.jingle('finish');
    onFinish({ tiers, answers, score, lapMs: lapTime(score, rounds.length, challenge.track) });
  })();
}
