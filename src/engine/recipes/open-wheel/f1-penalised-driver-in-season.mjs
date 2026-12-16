// OpenF1 race_control (2023+): one season-wide call for "FIA STEWARDS: ... PENALTY FOR CAR n (XXX)" messages,
// then Jolpica {year}/drivers to turn the 3-letter code into a name and Wikipedia title.
// Verified live 2026-12-11: 2023 -> 19 drivers, 2024 -> 21, 2025 -> 20 (all sessions, race-control penalty messages only; no grid-drop penalties).
// Tagged mid, not deep: 19-21 of a ~22-driver grid qualify, so the test is knowing that season's
// grid, not expert recall (beta 2026-12: "barely deep").
import { jolpica, driverAnswer } from './_helpers.mjs';

const YEARS = [2023, 2024, 2025];
const SKIP = /NO FURTHER|NO PENALT|SERVED|REVIEWED|WILL BE|DISREGARD/;

export default {
  id: 'f1-penalised-driver-in-season',
  group: 'open-wheel',
  series: 'F1',
  difficulty: 'mid',
  params: (rng) => ({ year: rng.pick(YEARS) }),
  prompt: (p) => `Name a driver who was given a time, drive-through or stop-go penalty in an F1 session in ${p.year}`,
  explain: (p) => `Drivers named in an FIA stewards' time, drive-through or stop-go penalty message in any ${p.year} session (OpenF1 race control; grid-drop penalties are not in that feed).`,
  async resolve(p, src) {
    const msgs = await src.openf1('race_control', { 'date>': `${p.year}-01-01`, 'date<': `${p.year + 1}-01-01` });
    const codes = new Set();
    for (const m of msgs ?? []) {
      const t = String(m.message ?? '');
      if (!/PENALTY FOR CAR/.test(t) || SKIP.test(t)) continue;
      const x = /PENALTY FOR CAR \d+ \(([A-Z]{3})\)/.exec(t);
      if (x) codes.add(x[1]);
    }
    const ds = (await jolpica(src, `${p.year}/drivers`))?.DriverTable?.Drivers ?? [];
    return ds.filter((d) => codes.has(d.code)).map((d) => driverAnswer(d, src));
  },
};
