// ElevenTenths browser app: hash router, shared state and the solo lap flow.
// Routes: # (title), #d=, #c=, #r=, #tower=a,b, #night, #build, #garage, #settings, #about
import { challengeFor, decodeResult, encodeResult, makeSources, TIER_INDEX } from '../engine/index.mjs';
import { createAudio } from './audio.mjs';
import { storage, resultFits, HEARTBEAT_MS } from './storage.mjs';
import { messageScreen, linkBtn, h, trackOf, lapOfTiers, todayUTC, parseResultRef } from './kit.mjs';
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
// Fixture mode is a local, offline dev aid: canned data from tests/fixtures/. The
// deployed site does not ship tests/, so ?fixture=1 there falls back to live data.
const fixture = params.get('fixture') === '1';
let fixtureModule = null;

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
    syncMotion();
    return ctx.settings;
  },

  /** Sources + registry for resolveChallenge (fixture mode is dev-only and offline). */
  async engineOptions() {
    if (ctx.fixture) {
      try {
        fixtureModule ??= await import('../../tests/fixtures/ui-fixture.mjs');
        return { src: fixtureModule.makeSrc(), registry: fixtureModule.registry };
      } catch {
        ctx.fixture = false; // not shipped here (e.g. GitHub Pages): use live data
        console.warn('ElevenTenths: ?fixture=1 is only available in a local checkout; using live data.');
      }
    }
    return { src: makeSources({ fetch: globalThis.fetch.bind(globalThis), env: 'browser' }) };
  },
  cacheKey: (code) => (ctx.fixture ? `fixture:${code}` : code),

  /** Today's or past dailies only: a future daily shows "Not out yet". True when blocked. */
  blockFuture(challenge) {
    if (challenge.settings.kind === 'daily' && challenge.settings.date > todayUTC()) {
      notYet(challenge.settings.date);
      return true;
    }
    return false;
  },

  /** Play one lap solo: warm-up, sectors, chequered flag. */
  playLap(challenge, { friend } = {}) {
    if (ctx.blockFuture(challenge)) return;
    const isDaily = challenge.settings.kind === 'daily';
    const practice = isDaily && ctx.store.daily.used(challenge.code);
    const firstRun = isDaily ? ctx.store.history.list().find((e) => e.challenge === challenge.code) : null;
    const usedInNight = isDaily && ctx.store.daily.get(challenge.code)?.via === 'night';
    warmup.show(ctx, {
      challenge,
      practice,
      onReady(rounds) {
        sector.show(ctx, {
          challenge,
          rounds,
          practice,
          // The daily is used up by the "Lights out" tap, before sector 1's prompt shows.
          onStart() {
            if (!isDaily || practice) return;
            ctx.store.daily.start(challenge.code, {
              track: challenge.track.id, date: todayUTC(), groups: rounds.map((x) => x.group),
            });
          },
          // While the lap runs, this tab checks in so other tabs don't settle it.
          heartbeat: isDaily && !practice ? () => ctx.store.daily.beat(challenge.code) : null,
          heartbeatMs: HEARTBEAT_MS,
          onProgress(tiers) {
            if (isDaily && !practice) ctx.store.daily.progress(challenge.code, tiers);
          },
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
              if (recorded && isDaily) ctx.store.daily.finish(challenge.code);
            }
            flag.show(ctx, {
              challenge, rounds, result, practice: isPractice, recorded, friend,
              saveFailed: !practice && !recorded && !isPractice,
              firstRun: practice ? (ctx.store.history.list().find((e) => e.challenge === challenge.code) ?? firstRun) : null,
              usedInNight,
            });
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
}
function syncMotion() {
  document.documentElement.classList.toggle('reduced-motion', !!ctx.settings.reducedMotion);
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

function friendIntro(friend, challenge, { own = false } = {}) {
  const track = trackOf(challenge.track.id);
  const lap = formatLap(lapOfTiers(friend.tiers, track));
  const already = challenge.settings.kind === 'daily' && ctx.store.daily.used(challenge.code);
  ctx.show((r) => {
    r.append(h('section.screen.friend', { 'data-screen': 'friend' },
      h('div.panel.hero',
        h('p.kicker', 'Incoming challenge'),
        h('h1.friend-line', `${friend.name} — ${lap} at ${track.name}`, h('span.race', ' · Race them')),
        h('p.dim', `${challenge.settings.kind === 'daily' ? `Daily ${challenge.settings.date}` : 'Custom challenge'} · ${friend.tiers.length} sectors. Same prompts, your answers.`),
        own ? h('p.note', 'This is your own result link, so it was not added to your friends.') : null,
        already ? h('p.note', 'You have already used this daily. This run is practice; your first lap stays in the record.') : null,
        h('div.row',
          h('button.btn.primary', { type: 'button', autofocus: true, 'data-act': 'race', on: { click: () => ctx.playLap(challenge, own ? {} : { friend }) } }, 'Race them »'),
          linkBtn(`#tower=${friend.code}`, 'Timing tower'),
        ),
      )));
  });
}

function route() {
  ctx.settings = ctx.store.loadSettings();
  ctx.audio.setMuted(ctx.settings.mute);
  syncMute();
  syncMotion();
  // A daily left mid-lap (reload, back, another route) is settled as a recorded lap.
  ctx.store.daily.settle();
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
      return ctx.playLap(challenge);
    }
    case 'c': {
      const challenge = challengeFor({ code: val });
      return challenge ? ctx.playLap(challenge) : damaged('challenge link');
    }
    case 'r': {
      const ref = parseResultRef(val);
      const res = decodeResult(ref.code);
      const challenge = res && resultFits(res) && challengeFor({ code: res.challenge });
      if (!res || !challenge) return damaged('result link');
      if (ctx.blockFuture(challenge)) return;
      // Your own link opened on your device is not a friend's result.
      const own = ctx.store.own.is(res, ref.tag);
      const friend = (own ? null : ctx.store.friends.add(ref.code)) ?? { ...res, code: encodeResult(res) };
      return friendIntro(friend, challenge, { own });
    }
    case 'tower':
      return tower.show(ctx, { codes: val ? val.split(/[,\s]+/).filter(Boolean).map((c) => parseResultRef(c)) : [] });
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
