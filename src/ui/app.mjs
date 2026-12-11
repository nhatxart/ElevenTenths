// ElevenTenths browser app: hash router, shared state and the solo lap flow.
// Routes: # (title), #d=, #c=, #r=, #tower=a,b, #night, #build, #garage, #settings, #about
import { challengeFor, decodeResult, makeSources, TIER_INDEX } from '../engine/index.mjs';
import { createAudio } from './audio.mjs';
import { storage } from './storage.mjs';
import { messageScreen, linkBtn, h, trackOf, lapOfTiers, todayUTC } from './kit.mjs';
import { formatLap } from '../engine/challenge.mjs';
import * as title from './screens/title.mjs';
import * as warmup from './screens/warmup.mjs';
import * as sector from './screens/sector.mjs';
import * as flag from './screens/flag.mjs';
import * as builder from './screens/builder.mjs';
import * as racenight from './screens/racenight.mjs';
import * as tower from './screens/tower.mjs';
import * as garage from './screens/garage.mjs';
import * as settingsScreen from './screens/settings.mjs';
import * as about from './screens/about.mjs';

const root = document.getElementById('app');
const params = new URLSearchParams(location.search);
const fixture = params.get('fixture') === '1';

const ctx = {
  root,
  fixture,
  store: storage(),
  settings: null,
  audio: createAudio(),
  token: 0,
  cleanup: null,

  /** Replace the current screen. `mount(root)` may return a cleanup function. Returns a token. */
  show(mount) {
    try { ctx.cleanup?.(); } catch { /* a broken cleanup never blocks navigation */ }
    ctx.cleanup = null;
    root.replaceChildren();
    const token = ++ctx.token;
    const c = mount(root, token);
    if (typeof c === 'function') ctx.cleanup = c;
    window.scrollTo(0, 0);
    const focus = root.querySelector('[autofocus]') ?? root.querySelector('h1');
    if (focus) {
      if (focus.tagName === 'H1') focus.tabIndex = -1;
      focus.focus({ preventScroll: true });
    }
    return token;
  },
  alive: (token) => token === ctx.token,
  go(hash) {
    if (location.hash === hash || (hash === '#' && !location.hash)) route();
    else location.hash = hash;
  },
  saveSettings(patch) {
    ctx.settings = ctx.store.saveSettings(patch);
    ctx.audio.setMuted(ctx.settings.mute);
    syncMute();
    return ctx.settings;
  },

  /** Sources + registry for resolveChallenge (fixture mode is dev-only and offline). */
  async engineOptions() {
    if (fixture) {
      const fx = await import('../../tests/fixtures/ui-fixture.mjs');
      return { src: fx.makeSrc(), registry: fx.registry };
    }
    return { src: makeSources({ fetch: globalThis.fetch.bind(globalThis), env: 'browser' }) };
  },
  cacheKey: (code) => (fixture ? `fixture:${code}` : code),

  /** Play one lap solo: warm-up, sectors, chequered flag. */
  playLap(challenge, { friend } = {}) {
    const practice = challenge.settings.kind === 'daily' && ctx.store.history.played(challenge.code);
    warmup.show(ctx, {
      challenge,
      practice,
      onReady(rounds) {
        sector.show(ctx, {
          challenge,
          rounds,
          practice,
          onFinish(result) {
            let recorded = false;
            let isPractice = practice;
            if (!practice) {
              const r = ctx.store.history.add({
                challenge: challenge.code,
                date: todayUTC(),
                track: challenge.track.id,
                lapMs: result.lapMs,
                tiers: result.tiers,
                groups: rounds.map((x) => x.group),
              });
              recorded = r.recorded;
              isPractice = r.practice;
            }
            flag.show(ctx, { challenge, rounds, result, practice: isPractice, recorded, friend });
          },
        });
      },
    });
  },
};

// ---------- mute toggle in the top bar ----------
const muteBtn = document.getElementById('mute');
function syncMute() {
  if (!muteBtn) return;
  muteBtn.textContent = ctx.settings.mute ? '🔇' : '🔊';
  muteBtn.setAttribute('aria-pressed', String(ctx.settings.mute));
  muteBtn.setAttribute('aria-label', ctx.settings.mute ? 'Sound off' : 'Sound on');
}
muteBtn?.addEventListener('click', () => {
  ctx.audio.unlock();
  ctx.saveSettings({ mute: !ctx.settings.mute });
});

// The first user gesture unlocks Web Audio.
const unlock = () => ctx.audio.unlock();
window.addEventListener('pointerdown', unlock, { capture: true });
window.addEventListener('keydown', unlock, { capture: true });

// ---------- routes ----------
function damaged(what = 'link') {
  ctx.show((r) => messageScreen(r, {
    title: 'That link looks damaged',
    text: `This ${what} could not be read. It may have been cut off when it was pasted. Ask for it again, or start from the grid.`,
    flag: 'flag-yellow',
    actions: [linkBtn('#', 'Back to the grid', 'primary')],
  }));
}

function notYet(date) {
  ctx.show((r) => messageScreen(r, {
    title: 'Not out yet',
    text: `The ${date} daily hasn't been released. Dailies open at midnight UTC.`,
    actions: [linkBtn('#', 'Back to the grid', 'primary')],
  }));
}

function decodeHashValue(v) {
  try { return decodeURIComponent(v); } catch { return v; }
}

function friendIntro(friend, challenge) {
  const track = trackOf(challenge.track.id);
  const lap = formatLap(lapOfTiers(friend.tiers, track));
  const already = ctx.store.history.played(challenge.code);
  ctx.show((r) => {
    r.append(h('section.screen.friend', { 'data-screen': 'friend' },
      h('div.panel.hero',
        h('p.kicker', 'Incoming challenge'),
        h('h1.friend-line', `${friend.name} — ${lap} at ${track.name}`, h('span.race', ' · Race them')),
        h('p.dim', `${challenge.settings.kind === 'daily' ? `Daily ${challenge.settings.date}` : 'Custom challenge'} · ${friend.tiers.length} sectors. Same prompts, your answers.`),
        already ? h('p.note', 'You have already set a lap on this one. This run is practice; the tower keeps your first lap.') : null,
        h('div.row',
          h('button.btn.primary', { type: 'button', autofocus: true, 'data-act': 'race', on: { click: () => ctx.playLap(challenge, { friend }) } }, 'Race them »'),
          linkBtn(`#tower=${friend.code}`, 'Timing tower'),
        ),
      )));
  });
}

function route() {
  ctx.settings = ctx.store.loadSettings();
  ctx.audio.setMuted(ctx.settings.mute);
  syncMute();
  const raw = location.hash.replace(/^#/, '');
  const eq = raw.indexOf('=');
  const key = eq >= 0 ? raw.slice(0, eq) : raw;
  const val = decodeHashValue(eq >= 0 ? raw.slice(eq + 1) : '').trim();

  switch (key) {
    case '':
      return title.show(ctx);
    case 'd': {
      const date = val || todayUTC();
      const challenge = challengeFor({ code: `#d=${date}` });
      if (!challenge) return damaged('daily link');
      if (date > todayUTC()) return notYet(date);
      return ctx.playLap(challenge);
    }
    case 'c': {
      const challenge = challengeFor({ code: val });
      return challenge ? ctx.playLap(challenge) : damaged('challenge link');
    }
    case 'r': {
      const res = decodeResult(val);
      const challenge = res && challengeFor({ code: res.challenge });
      if (!res || !challenge) return damaged('result link');
      const friend = ctx.store.friends.add(val) ?? res;
      return friendIntro(friend, challenge);
    }
    case 'tower':
      return tower.show(ctx, { codes: val ? val.split(/[,\s]+/).filter(Boolean) : [] });
    case 'night':
      return racenight.show(ctx);
    case 'build':
      return builder.show(ctx);
    case 'garage':
      return garage.show(ctx);
    case 'settings':
      return settingsScreen.show(ctx);
    case 'about':
      return about.show(ctx);
    default:
      return damaged();
  }
}

window.addEventListener('hashchange', route);
route();

// Expose for the UI check and debugging (no secrets here).
globalThis.__eleventenths = { ctx, TIER_INDEX };
