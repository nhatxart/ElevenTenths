// Title: attract-mode scene, today's daily card and the menu.
import { challengeFor, formatLap } from '../../engine/index.mjs';
import { createScene } from '../render/scene.mjs';
import { h, linkBtn, todayUTC, tierOf } from '../kit.mjs';

export function show(ctx) {
  const today = todayUTC();
  const daily = challengeFor({ date: today });
  const done = ctx.store.history.list().find((e) => e.challenge === daily.code);
  const night = !done && ctx.store.daily.get(daily.code)?.via === 'night';
  const elsewhere = !done && !night && ctx.store.daily.liveElsewhere(daily.code);
  const { streak } = ctx.store.history.stats();

  ctx.show((root) => {
    const canvas = h('canvas.scene', { role: 'img', 'aria-label': `${daily.track.name} at speed` });
    const scene = createScene(canvas, {
      track: daily.track.id,
      series: 'F1',
      hud: false, // attract mode: the logo sits where the HUD would
      ...(ctx.settings.reducedMotion ? { reducedMotion: true } : {}),
    });
    scene.setSpeed(0.75);

    const dailyCard = h('div.panel.daily-card',
      h('p.kicker', `Daily · ${today}`),
      h('h2', daily.track.name, h('span.dim', ` · ${daily.track.country}`)),
      done
        ? [
          h('p', 'Lap set: ', h('strong', formatLap(done.lapMs)), ' ', h('span.emoji-row', done.tiers.map((t) => tierOf(t).emoji).join(''))),
          done.abandoned ? h('p.note', 'Left unfinished: the sectors you didn\'t play count as Barriers.') : null,
          h('div.row', linkBtn(`#d=${today}`, 'Practice lap »'), linkBtn(`#tower`, 'Timing tower')),
        ]
        : night ? [
          h('p', 'Used in race night on this device. Solo laps today are practice.'),
          h('div.row', linkBtn(`#d=${today}`, 'Practice lap »'), linkBtn('#night', 'Race night')),
        ] : elsewhere ? [
          h('p', 'Today\'s lap is under way in another tab or window. Laps here are practice.'),
          h('div.row', linkBtn(`#d=${today}`, 'Practice lap »')),
        ] : [
          h('p', '7 sectors. Type any correct answer: the rarer it is, the faster your lap.'),
          h('div.row', h('a.btn.primary.big', { href: `#d=${today}`, 'data-act': 'play-daily', autofocus: true }, 'Start today\'s lap »')),
        ],
      streak ? h('p.streak', `🔥 ${streak}-day streak`) : null,
    );

    const menu = h('nav.menu', { 'aria-label': 'Main menu' },
      linkBtn('#night', '🏁 Race night'),
      linkBtn('#build', '🛠 Build a challenge'),
      linkBtn('#tower', '⏱ Timing tower'),
      linkBtn('#garage', '🧰 Garage'),
      linkBtn('#settings', '⚙ Settings'),
      linkBtn('#about', 'ℹ How to play'),
    );

    root.append(h('section.screen.title', { 'data-screen': 'title' },
      h('div.stage.title-stage', canvas,
        h('div.logo-overlay', h('h1.logo', 'Eleven', h('span', 'Tenths')), h('p.tagline', 'Hot Lap · daily racing trivia'))),
      dailyCard,
      menu,
    ));
    return () => scene.destroy();
  });
}
