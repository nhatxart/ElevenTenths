// F1 Grand Prix weekends (2023 onward) in which the Race or the Sprint session was red-flagged,
// from OpenF1 race_control (all flag=RED rows are "RED FLAG", scope Track). Three parallel
// OpenF1 calls. OpenF1 covers 2023 onward and may be incomplete; new seasons are picked up
// automatically. Practice and qualifying red flags are deliberately excluded (too common).
// A red flag shown before the start counts: the 2025 Miami sprint (Leclerc crashed on the way to
// the grid; "STARTING PROCEDURE SUSPENDED", then RED FLAG at 16:04 UTC) and the 2025 Belgian GP
// (red flag after the formation laps behind the safety car). Both verified in OpenF1 2026-12-16.
import { gpAliases } from './_helpers.mjs';
export default {
  id: 'f1-red-flag-race',
  group: 'tracks-events',
  series: 'F1',
  difficulty: 'deep',
  params: () => ({}),
  prompt: () => 'Name an F1 Grand Prix (2023 onwards) where the race or sprint was red-flagged',
  explain: () => 'Grand Prix weekends since 2023 with a RED flag in the Race or Sprint session, including red flags before the start (OpenF1 race control).',
  async resolve(p, src) {
    const [flags, sessions, meetings] = await Promise.all([
      src.openf1('race_control', { flag: 'RED' }),
      src.openf1('sessions', { session_type: 'Race' }),
      src.openf1('meetings'),
    ]);
    const flagged = new Set(flags.map((r) => r.session_key));
    const hit = new Set(sessions.filter((s) => ['Race', 'Sprint'].includes(s.session_name) && flagged.has(s.session_key)).map((s) => s.meeting_key));
    const out = [];
    for (const m of meetings) {
      if (!hit.has(m.meeting_key) || !/Grand Prix$/.test(m.meeting_name ?? '')) continue;
      const year = m.year ?? new Date(m.date_start).getUTCFullYear();
      const name = m.meeting_name;
      out.push({
        answer: `${year} ${name}`,
        // Yearless forms only: the matcher accepts "2023 Mexican GP" for a 2023 answer.
        aliases: [name, ...gpAliases(name, { renamed: true })],
        wiki: `${year} ${name}`,
      });
    }
    return out;
  },
};
