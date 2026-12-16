// Chequered flag: lap time, sector tiers, share text (Copy / Share), opt-in answers,
// "Challenge a friend", and the timing tower with friends who raced this challenge.
import { encodeResult, shareText, formatLap } from '../../engine/index.mjs';
import { h, tierOf, lapOfTiers, SYMBOL, resultLink, challengeLink, challengeLabel, shareButtons, linkBtn, copyText } from '../kit.mjs';
import { towerTable } from './tower.mjs';

export function show(ctx, { challenge, rounds, result, practice, recorded, friend, saveFailed = false, firstRun = null, usedInNight = false }) {
  ctx.show((root) => {
    const nameInput = h('input#share-name', {
      type: 'text', maxlength: '12', value: ctx.settings.name, placeholder: 'Driver', autocomplete: 'nickname', 'aria-label': 'Your name on the share card',
    });
    const withAnswers = h('input#share-answers', { type: 'checkbox', checked: !!ctx.settings.showAnswersInShare });
    const pre = h('pre.share-text#share-text', { tabindex: '0' });
    const towerSlot = h('div.tower-slot');

    const name = () => nameInput.value.trim() || 'Driver';
    const code = () => encodeResult({
      challenge: challenge.code,
      name: name(),
      tiers: result.tiers,
      ...(withAnswers.checked ? { answers: result.answers } : {}),
    });
    // A random per-lap tag in the link lets this device recognise its own result later.
    const tag = ctx.store.own.newTag();
    const text = () => shareText({ challenge, track: challenge.track, lapMs: result.lapMs, tiers: result.tiers, url: resultLink(code(), tag) });

    const remember = () => ctx.store.own.remember(tag, { challenge: challenge.code, name: name(), tiers: result.tiers });

    const refresh = () => {
      pre.textContent = text();
      const rows = ctx.store.friends.list(challenge.code).map((r) => ({ name: r.name, tiers: r.tiers, answers: r.answers }));
      rows.push({ name: name(), tiers: result.tiers, lapMs: result.lapMs, you: true, answers: result.answers });
      towerSlot.replaceChildren(rows.length > 1
        ? towerTable(rows, { track: challenge.track, showAnswers: true, caption: 'Timing tower' })
        : h('p.dim', 'Send your result link to friends. Their laps appear here when you open their links.'));
    };
    nameInput.addEventListener('input', refresh);
    nameInput.addEventListener('change', () => { ctx.saveSettings({ name: nameInput.value }); remember(); });
    withAnswers.addEventListener('change', refresh);

    const sectors = h('ol.sector-list', result.tiers.map((t, i) => {
      const tier = tierOf(t);
      return h('li', { style: { '--c': tier.color } },
        h('span.s', `S${i + 1}`),
        h('span.e', tier.emoji),
        h('span.n', `${SYMBOL[tier.id]} ${tier.name}`),
        h('span.p', `${tier.points}`),
        h('span.a', result.answers[i] || '—'),
        h('span.q', rounds[i]?.prompt ?? ''),
      );
    }));

    const friendLink = challengeLink(challenge);
    const hasFriends = ctx.store.friends.list(challenge.code).length > 0;
    const status = h('span.status', { role: 'status', 'aria-live': 'polite' });
    root.append(h('section.screen.flag', { 'data-screen': 'flag' },
      h('div.panel.hero.chequer',
        h('p.kicker', `${challengeLabel(challenge)} · ${challenge.track.name}`, practice ? h('span.badge', 'Practice') : null),
        h('h1', 'Chequered flag'),
        h('p.lap-big#lap', formatLap(result.lapMs)),
        h('p.score', `${result.score} / ${result.tiers.length * 100} pts`),
        h('div.tier-row', { 'aria-label': 'Sector tiers' }, result.tiers.map((t) => h('span', { title: tierOf(t).name }, tierOf(t).emoji))),
        practice ? h('p.note', practiceNote(firstRun, usedInNight)) : null,
        recorded ? h('p.note.ok', 'Lap recorded in your garage.') : null,
        saveFailed ? h('p.note.warn', "Couldn't save this lap (browser storage full or blocked).") : null,
        friend ? h('p.note.versus', versus(friend, result, challenge)) : null,
      ),
      hasFriends ? h('div.panel', towerSlot) : null,
      h('div.panel',
        h('h2', 'Share'),
        h('label.field', h('span', 'Name'), nameInput),
        pre,
        h('label.check', withAnswers, h('span', 'Include my answers (spoilers for anyone who has not played)')),
        shareButtons(() => { remember(); return text(); }),
      ),
      h('div.panel',
        h('h2', 'Challenge a friend'),
        h('p', 'Send the same prompts without your result: ', h('a#challenge-link', { href: friendLink }, friendLink)),
        h('div.row',
          h('button.btn', { type: 'button', on: { click: async () => { status.textContent = (await copyText(friendLink)) ? 'Challenge link copied!' : ''; } } }, 'Copy challenge link'),
          status,
        ),
      ),
      hasFriends ? null : h('div.panel', towerSlot),
      h('div.panel', h('h2', 'Your sectors'), sectors),
      h('div.row.end-actions',
        linkBtn('#', 'Back to the grid', 'primary'),
        linkBtn('#garage', 'Garage'),
        linkBtn('#night', 'Race night'),
      ),
    ));
    remember();
    refresh();
  });
}

function versus(friend, result, challenge) {
  const theirs = lapOfTiers(friend.tiers, challenge.track);
  const gap = ((result.lapMs - theirs) / 1000).toFixed(3);
  if (result.lapMs < theirs) return `Versus ${friend.name} (${formatLap(theirs)}): you beat them by ${(-gap).toFixed(3)} s!`;
  if (result.lapMs === theirs) return `Versus ${friend.name}: a dead heat at ${formatLap(theirs)}.`;
  return `Versus ${friend.name} (${formatLap(theirs)}): they were ${gap} s quicker this time.`;
}

function practiceNote(firstRun, usedInNight) {
  if (usedInNight && !firstRun) return 'Practice lap: today\'s daily was used in race night on this device, so solo laps are not recorded.';
  if (firstRun?.abandoned) return `Practice lap: your first run was left unfinished and stays in the record at ${formatLap(firstRun.lapMs)}, with Barriers for the sectors you didn't play.`;
  return 'Practice lap: your first lap on this daily stays in the record.';
}
