// The lap: canvas stage plus, per sector, a 3 s preview, the timed answer input
// (rejected answers retry while time remains), and the reveal (tier, points, fact,
// accepted answers by tier). Also exports the stage and turn pieces for race night.
import { judge, TIER_INDEX, TIERS, lapTime } from '../../engine/index.mjs';
import { createScene } from '../render/scene.mjs';
import { h, tierLabel, tierOf, answersByTier, gemFact, challengeLabel } from '../kit.mjs';

export const PREVIEW_MS = 3000;
/** Submits (Enter) right after a reveal appears are ignored, so a double Enter or key repeat can't skip it. */
export const REVEAL_GUARD_MS = 600;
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
 * The answer bar: one input that lives for the whole lap, so the phone keyboard can
 * stay up. It is never readonly or disabled (iOS only opens the keyboard for an
 * editable input focused inside a user gesture); instead `mode` decides what a
 * submit means: 'idle' and 'preview' ignore it, 'answer' judges, 'reveal' = next.
 */
export function createAnswerBar() {
  const input = h('input.answer-input', {
    type: 'text', id: 'answer', name: 'answer', autocomplete: 'off', autocapitalize: 'off', autocorrect: 'off',
    spellcheck: 'false', enterkeyhint: 'go', maxlength: '120', 'aria-label': 'Your answer', 'aria-describedby': 'prompt',
  });
  const go = h('button.btn.primary.go', { type: 'submit' }, 'GO');
  const pass = h('button.btn.ghost.pass', { type: 'button' }, 'Pass');
  const feedback = h('p.feedback', { role: 'status', 'aria-live': 'polite' });
  const form = h('form.answer-form', { autocomplete: 'off' }, input, go, pass);
  const bar = {
    el: h('div.answer-bar', feedback, form),
    input, go, pass, feedback,
    mode: 'idle',
    onSubmit: null,
    onPass: null,
    setMode(mode, { placeholder = '', goLabel = 'GO', canPass = false } = {}) {
      bar.mode = mode;
      input.dataset.mode = mode;
      form.dataset.mode = mode;
      input.placeholder = placeholder;
      go.textContent = goLabel;
      pass.hidden = !canPass;
    },
    /** Focus without scrolling; call from inside a tap/click handler for iOS. */
    focus() { if (document.activeElement !== input) input.focus({ preventScroll: true }); },
  };
  form.addEventListener('submit', (ev) => { ev.preventDefault(); bar.onSubmit?.(input.value); });
  // A held Enter key never submits twice.
  input.addEventListener('keydown', (ev) => { if (ev.key === 'Enter' && ev.repeat) ev.preventDefault(); });
  pass.addEventListener('click', () => bar.onPass?.());
  bar.setMode('idle', { placeholder: 'Waiting for the lights…' });
  return bar;
}

/**
 * One answer turn: the prompt card goes in `slot`, the shared `bar` takes the input.
 * 3 s preview (submits ignored), then the timer. Rejected answers retry while time
 * remains; on timeout the text left in the box is checked once.
 * Resolves { input, result } (result from judge(); a miss on pass/timeout).
 * `onOpen` fires when the answer box opens.
 */
export function answerTurn(ctx, slot, bar, { round, index, total, timer, stage, who, onOpen }) {
  return new Promise((resolve) => {
    const secs = h('span.secs', '');
    const fill = h('span.fill');
    const cue = h('span.sr-only', { 'aria-live': 'polite' });
    const card = h('div.prompt-card', { 'data-difficulty': round.difficulty },
      h('div.meta',
        h('span', `S${index + 1}/${total}`),
        h('span', `${round.series ?? round.group} · ${String(round.difficulty).toUpperCase()}`),
        who ? h('span.who', who) : null,
      ),
      h('h2.prompt', { id: 'prompt' }, round.prompt),
      h('div.timer', { 'aria-hidden': 'true', hidden: !timer }, fill, secs),
      cue,
    );
    slot.replaceChildren(card);
    bar.input.value = '';
    bar.feedback.textContent = '';

    let deadline = 0;
    let iv = 0;
    let lastSec = -1;
    let done = false;
    const miss = (text) => ({ input: text, result: { ok: false, input: text, tier: 'barriers', points: 0, corrected: false } });
    const finish = (value) => {
      if (done) return;
      done = true;
      clearInterval(iv);
      clearInterval(countdown);
      clearTimeout(previewTimer);
      bar.onSubmit = null;
      bar.onPass = null;
      bar.setMode('idle');
      resolve(value);
    };

    // Preview: the prompt is readable; typing is allowed but submits are ignored.
    stage?.setSpeed(0.45);
    bar.setMode('preview', { placeholder: 'Read the prompt…' });
    let left = Math.ceil(PREVIEW_MS / 1000);
    bar.feedback.textContent = `Lights in ${left}…`;
    const countdown = setInterval(() => {
      left -= 1;
      if (left > 0) bar.feedback.textContent = `Lights in ${left}…`;
    }, 1000);
    const previewTimer = setTimeout(() => { clearInterval(countdown); if (!done) start(); }, PREVIEW_MS);
    bar.onSubmit = () => { bar.feedback.textContent = 'Wait for the lights…'; };
    slot.__cancel = () => finish(miss(''));

    function start() {
      stage?.setSpeed(0.85);
      // Text typed while reading would be a head start on the clock: clear it. Setting
      // the value keeps focus, so the phone keyboard stays up.
      bar.input.value = '';
      bar.setMode('answer', { placeholder: 'Type any correct answer', canPass: true });
      bar.feedback.textContent = '';
      onOpen?.();
      bar.onSubmit = (text) => {
        if (!text.trim()) { bar.feedback.textContent = 'Type an answer, or Pass.'; return; }
        const r = judge(round, text);
        if (r.ok) { finish({ input: text, result: r }); return; }
        bar.feedback.textContent = `No match for “${text.trim()}”. Try again${timer ? ' while the clock runs' : ''}.`;
        card.classList.remove('shake');
        void card.offsetWidth; // restart the animation
        card.classList.add('shake');
        bar.input.select();
      };
      bar.onPass = () => finish(miss(''));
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
            if (s === 5) cue.textContent = '5 seconds left';
          }
          if (ms <= 0) {
            const text = bar.input.value;
            const r = judge(round, text);
            finish(r.ok ? { input: text, result: r } : miss(text));
          }
        };
        draw();
        iv = setInterval(draw, 100);
      }
    }
  });
}

/**
 * Wait for "next": the Next button or Enter in the bar. The button handler focuses
 * the input inside the tap, so the keyboard comes back for the next sector. Enter is
 * ignored for REVEAL_GUARD_MS after the reveal appears.
 */
export function waitNext(bar, button, label, { guardMs = REVEAL_GUARD_MS } = {}) {
  bar.input.value = '';
  bar.setMode('reveal', { placeholder: `Enter: ${label}`, goLabel: 'NEXT' });
  const armed = performance.now() + guardMs;
  return new Promise((resolve) => {
    const go = () => { bar.onSubmit = null; button.removeEventListener('click', click); resolve(); };
    const click = () => { bar.focus(); go(); };
    button.addEventListener('click', click);
    bar.onSubmit = () => { if (performance.now() >= armed) go(); };
  });
}

/**
 * Resolve on a click of `button`. Keyboard presses (click detail 0) in the first
 * `guardMs` are ignored, so an Enter held or doubled from the previous step can't
 * press it; real taps always count. `onTap` runs inside the click handler.
 */
export function waitTap(button, { guardMs = REVEAL_GUARD_MS, onTap } = {}) {
  const armed = performance.now() + guardMs;
  return new Promise((resolve) => {
    const click = (ev) => {
      if (ev.detail === 0 && performance.now() < armed) { ev.preventDefault(); return; }
      button.removeEventListener('click', click);
      onTap?.();
      resolve();
    };
    button.addEventListener('click', click);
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

/**
 * Solo lap. Calls onStart() on the "Lights out" tap, heartbeat() every heartbeatMs
 * while the lap runs, onProgress(tiers) after each sector and onFinish({...}).
 */
export function show(ctx, { challenge, rounds, practice, onStart, heartbeat, heartbeatMs = 5000, onProgress, onFinish }) {
  let stage;
  let slot;
  let bar;
  const token = ctx.show((root) => {
    stage = createStage(ctx, { challenge, rounds });
    slot = h('div.card-slot');
    bar = createAnswerBar();
    root.append(h('section.screen.play', { 'data-screen': 'sector' },
      stage.el,
      h('div.lap-strip',
        h('span', challengeLabel(challenge)),
        practice ? h('span.badge', 'Practice') : null,
      ),
      h('div.play-panel', slot, bar.el),
    ));
    return () => { clearInterval(beat); slot.__cancel?.(); stage.destroy(); };
  });

  let beat = 0;
  const tiers = [];
  const answers = [];
  let score = 0;
  (async () => {
    // A real tap starts the lap: it focuses the answer box inside the gesture,
    // which is what lets iOS open the keyboard.
    const lights = h('button.btn.primary.big', { type: 'button', 'data-act': 'lights' }, 'Lights out »');
    slot.replaceChildren(h('div.curtain.start-card',
      h('p.kicker', `${rounds.length} sectors · ${challenge.settings.timer ? `${challenge.settings.timer} s each` : 'untimed'}`),
      h('h2', challenge.track.name),
      h('p.dim', 'Each sector: 3 s to read, then type any correct answer. Rarer scores more.'),
      lights,
    ));
    lights.focus({ preventScroll: true });
    await new Promise((r) => lights.addEventListener('click', () => { bar.focus(); r(); }, { once: true }));
    if (!ctx.alive(token)) return;
    // The tap commits to the lap: sector 1's prompt is about to show.
    onStart?.();
    if (heartbeat) beat = setInterval(heartbeat, heartbeatMs);
    ctx.audio.jingle('start');
    for (let i = 0; i < rounds.length; i++) {
      if (!ctx.alive(token)) return;
      stage.scene.setSector(i, rounds.length);
      const outcome = await answerTurn(ctx, slot, bar, {
        round: rounds[i], index: i, total: rounds.length, timer: challenge.settings.timer, stage,
      });
      if (!ctx.alive(token)) return;
      const tierId = outcome.result.ok ? outcome.result.tier : 'barriers';
      tiers.push(TIER_INDEX[tierId]);
      answers.push(outcome.result.ok ? outcome.result.answer.answer : '');
      score += outcome.result.points;
      onProgress?.(tiers);
      stage.scene.setTowerColors(tiers.map((t) => TIERS[t].id));
      stage.setSpeed(0.7);
      stage.playTier(tierId);
      const last = i === rounds.length - 1;
      const label = last ? 'Chequered flag »' : 'Next sector »';
      const next = h('button.btn.primary.next', { type: 'button', 'data-act': 'next' }, label);
      slot.replaceChildren(revealView(rounds[i], outcome), h('div.row.next-row', next));
      slot.scrollIntoView?.({ block: 'start', behavior: 'instant' });
      await waitNext(bar, next, last ? 'chequered flag' : 'next sector');
    }
    if (!ctx.alive(token)) return;
    clearInterval(beat);
    ctx.audio.jingle('finish');
    onFinish({ tiers, answers, score, lapMs: lapTime(score, rounds.length, challenge.track) });
  })();
}
