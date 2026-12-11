// Build a challenge: categories, sector count and difficulty mix, timer. Produces a
// #c= link that gives anyone who opens it the identical prompts.
import { encodeChallenge, GROUPS } from '../../engine/index.mjs';
import { h, linkBtn, shareButtons, mixFor, randomSeed } from '../kit.mjs';

const GROUP_LABEL = {
  'open-wheel': 'Open wheel (F1, IndyCar)',
  endurance: 'Endurance (WEC, IMSA, Le Mans)',
  'gt-touring': 'GT & touring (DTM, GTWC, NLS)',
  'two-wheels': 'Two wheels (MotoGP, SBK)',
  rally: 'Rally (WRC)',
  technical: 'Technical',
  'sim-racing': 'Sim racing',
  'tracks-events': 'Tracks & events',
};
const TIMERS = [[15, '15 s'], [25, '25 s'], [40, '40 s'], [0, 'Untimed']];
const DIFFS = ['Easy', 'Mid', 'Deep'];

export function show(ctx) {
  ctx.show((root) => {
    let seed = randomSeed();
    const groupBoxes = GROUPS.map((g) => h('input', { type: 'checkbox', name: 'group', value: g, checked: true }));
    const mixInputs = mixFor(7).map((v, i) => h('input.num', { type: 'number', min: '0', max: '10', value: String(v), 'aria-label': `${DIFFS[i]} sectors` }));
    const timerRadios = TIMERS.map(([v]) => h('input', { type: 'radio', name: 'timer', value: String(v), checked: v === 25 }));
    const total = h('span.total');
    const err = h('p.feedback', { role: 'status', 'aria-live': 'polite' });
    const out = h('div.build-out');

    const read = () => {
      const groups = groupBoxes.filter((b) => b.checked).map((b) => b.value);
      const mix = mixInputs.map((i) => Math.max(0, Math.min(10, Math.floor(Number(i.value) || 0))));
      const rounds = mix.reduce((a, b) => a + b, 0);
      const timer = Number(timerRadios.find((r) => r.checked)?.value ?? 25);
      return { groups, mix, rounds, timer };
    };

    const update = () => {
      const s = read();
      total.textContent = `${s.rounds} sectors`;
      out.replaceChildren();
      if (!s.groups.length) { err.textContent = 'Pick at least one category.'; return; }
      if (s.rounds < 3 || s.rounds > 10) { err.textContent = 'A lap needs 3 to 10 sectors.'; return; }
      err.textContent = '';
      const code = encodeChallenge({ kind: 'custom', seed, ...s });
      const link = `${location.origin}${location.pathname}#c=${code}`;
      const text = () => `ElevenTenths challenge · ${s.rounds} sectors. Same prompts for everyone: ${link}`;
      out.append(
        h('p', 'Code ', h('code#build-code', code)),
        h('p', h('a#build-link', { href: `#c=${code}` }, link)),
        shareButtons(text),
        h('div.row', h('a.btn.primary', { href: `#c=${code}`, 'data-act': 'play-built' }, 'Play it »'),
          h('button.btn', { type: 'button', on: { click: () => { seed = randomSeed(); update(); } } }, '🎲 New prompts')),
      );
    };
    for (const el of [...groupBoxes, ...mixInputs, ...timerRadios]) el.addEventListener('input', update);

    root.append(h('section.screen.build', { 'data-screen': 'build' },
      h('div.panel',
        h('h1', 'Build a challenge'),
        h('p.dim', 'Same link, same prompts for everyone. Answers still come live, so nothing is spoiled by sharing.'),
        h('fieldset.choices', h('legend', 'Categories'),
          groupBoxes.map((b, i) => h('label.check', b, h('span', GROUP_LABEL[GROUPS[i]] ?? GROUPS[i])))),
        h('fieldset.choices', h('legend', 'Sectors by difficulty ', total),
          h('div.mix', mixInputs.map((inp, i) => h('label.field', h('span', DIFFS[i]), inp)))),
        h('fieldset.choices', h('legend', 'Timer per sector'),
          h('div.row', timerRadios.map((r, i) => h('label.check', r, h('span', TIMERS[i][1]))))),
        err,
        out,
      ),
      h('div.row', linkBtn('#', 'Back to the grid')),
    ));
    update();
  });
}
