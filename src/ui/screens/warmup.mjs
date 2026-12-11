// "Warming the tyres": resolve every round before the lap starts, with progress.
// A RedFlagError (or being offline) shows the red-flag screen with Retry.
import { resolveChallenge, RedFlagError } from '../../engine/index.mjs';
import { h, linkBtn, challengeLabel } from '../kit.mjs';

const LINES = ['Warming the tyres…', 'Checking the timing loops…', 'Bleeding the brakes…', 'Clearing the grid…', 'Setting tyre pressures…'];

export function show(ctx, { challenge, practice = false, label, onReady }) {
  const cached = ctx.store.sessionCache.get(ctx.cacheKey(challenge.code));
  if (cached) {
    onReady(cached);
    return;
  }

  let timer = 0;
  const token = ctx.show((root) => {
    const total = challenge.settings.rounds;
    const cells = Array.from({ length: total }, (_, i) => h('span.cell', { 'data-i': i }));
    const line = h('p.loading-line', { 'aria-live': 'polite' }, LINES[0]);
    root.append(h('section.screen.warmup', { 'data-screen': 'warmup' },
      h('div.panel.hero',
        h('p.kicker', label ?? challengeLabel(challenge), practice ? h('span.badge', 'Practice') : null),
        h('h1', challenge.track.name),
        line,
        h('div.progress', { role: 'progressbar', 'aria-valuemin': 0, 'aria-valuemax': total, 'aria-valuenow': 0 }, cells),
        h('p.dim', practice
          ? 'You already set a lap on this daily. This run is practice and will not be recorded.'
          : `${total} sectors · ${challenge.settings.timer ? `${challenge.settings.timer} s per sector` : 'untimed'}. Rarer correct answers score more.`),
      )));
    let n = 0;
    timer = setInterval(() => { n += 1; line.textContent = LINES[n % LINES.length]; }, 1400);
    return () => clearInterval(timer);
  });

  const bar = () => ctx.root.querySelector('.progress');
  const onProgress = ({ slot, done, total, ok }) => {
    if (!ctx.alive(token)) return;
    const cell = ctx.root.querySelector(`.progress .cell[data-i="${slot}"]`);
    if (cell) cell.classList.add(ok ? 'ok' : 'bad');
    bar()?.setAttribute('aria-valuenow', String(done));
    if (done === total) bar()?.setAttribute('aria-valuenow', String(total));
  };

  (async () => {
    try {
      if (!ctx.fixture && globalThis.navigator?.onLine === false) throw Object.assign(new Error('offline'), { offline: true });
      const opts = await ctx.engineOptions();
      const rounds = await resolveChallenge(challenge, { ...opts, onProgress });
      if (!ctx.alive(token)) return;
      ctx.store.sessionCache.set(ctx.cacheKey(challenge.code), rounds);
      onReady(rounds);
    } catch (e) {
      if (!ctx.alive(token)) return;
      redFlag(ctx, e, () => show(ctx, { challenge, practice, label, onReady }));
    }
  })();
}

/** The red-flag screen: sources down, offline, or no recipe resolved for a sector. */
export function redFlag(ctx, error, retry) {
  const offline = error?.offline || globalThis.navigator?.onLine === false;
  const slot = error instanceof RedFlagError ? error.slot + 1 : null;
  ctx.show((root) => {
    root.append(h('section.screen.message', { 'data-screen': 'redflag' },
      h('div.panel.flag-red',
        h('div.redflag-flag', { 'aria-hidden': 'true' }),
        h('h1', 'Red flag'),
        h('p', offline
          ? "You're offline. The prompts come live from public racing data, so the session can't start without a connection."
          : slot
            ? `Sector ${slot} couldn't be set up: the live data sources didn't answer in time. Usually that clears in a minute.`
            : "The session was stopped: the live data sources didn't answer. Usually that clears in a minute."),
        h('div.row',
          h('button.btn.primary', { type: 'button', autofocus: true, 'data-act': 'retry', on: { click: retry } }, 'Retry'),
          linkBtn('#', 'Back to the grid'),
        ),
      )));
  });
}
