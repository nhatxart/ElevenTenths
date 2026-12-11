// F1 Grand Prix weekends (2023 onward) in which any session (practice, qualifying, sprint or
// race) was red-flagged, from OpenF1 race_control. Two OpenF1 calls. OpenF1 covers 2023 onward
// and may be incomplete for some sessions; new seasons are picked up automatically.
export default {
  id: 'f1-red-flag-race',
  group: 'tracks-events',
  series: 'F1',
  difficulty: 'deep',
  params: () => ({}),
  prompt: () => 'Name an F1 Grand Prix weekend with a red flag in any session, from 2023 onwards',
  explain: () => 'Grand Prix weekends with at least one RED flag in any session in OpenF1 race control messages, 2023 onward.',
  async resolve(p, src) {
    const [flags, meetings] = await Promise.all([
      src.openf1('race_control', { flag: 'RED' }),
      src.openf1('meetings'),
    ]);
    const flagged = new Set(flags.map((r) => r.meeting_key));
    const out = [];
    for (const m of meetings) {
      if (!flagged.has(m.meeting_key) || !/Grand Prix$/.test(m.meeting_name ?? '')) continue;
      const year = m.year ?? new Date(m.date_start).getUTCFullYear();
      out.push({ answer: `${year} ${m.meeting_name}`, aliases: [`${m.meeting_name} ${year}`], wiki: `${year} ${m.meeting_name}` });
    }
    return out;
  },
};
