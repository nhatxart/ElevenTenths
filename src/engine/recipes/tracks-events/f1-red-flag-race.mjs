// F1 Grand Prix races (2023-2025 seasons) whose race session had a red flag, from OpenF1
// race_control. Verified live 2026-12-11: 8 races (OpenF1 only covers 2023 onward). The
// set can only grow as new seasons are added. Sprints and qualifying are excluded.
const YEARS = [2023, 2024, 2025];
export default {
  id: 'f1-red-flag-race',
  group: 'tracks-events',
  series: 'F1',
  difficulty: 'deep',
  params: () => ({}),
  prompt: () => 'Name an F1 Grand Prix whose race was red-flagged in the 2023, 2024 or 2025 seasons',
  explain: () => 'Race sessions with a RED flag in OpenF1 race control messages, 2023-2025.',
  async resolve(p, src) {
    const flags = await src.openf1('race_control', { flag: 'RED' });
    const flagged = new Set(flags.map((r) => r.session_key));
    const out = [];
    for (const year of YEARS) {
      const sessions = await src.openf1('sessions', { year, session_name: 'Race' });
      const hit = sessions.filter((s) => flagged.has(s.session_key));
      if (!hit.length) continue;
      const meetings = await src.openf1('meetings', { year });
      const names = new Map(meetings.map((m) => [m.meeting_key, m.meeting_name]));
      for (const s of hit) {
        const name = names.get(s.meeting_key);
        if (!name) continue;
        out.push({ answer: `${year} ${name}`, aliases: [`${name} ${year}`, name], wiki: `${year} ${name}` });
      }
    }
    return out;
  },
};
