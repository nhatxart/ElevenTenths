// Garage: personal stats from local history (streak, best laps, tier counts,
// strongest and weakest category), recent laps, and history export/import.
import { TIERS, TRACKS, formatLap } from '../../engine/index.mjs';
import { h, linkBtn, tierChip, SYMBOL, copyText } from '../kit.mjs';

const GROUP_NAME = {
  'open-wheel': 'Open wheel', endurance: 'Endurance', 'gt-touring': 'GT & touring', 'two-wheels': 'Two wheels',
  rally: 'Rally', technical: 'Technical', 'sim-racing': 'Sim racing', 'tracks-events': 'Tracks & events',
};

export function show(ctx) {
  ctx.show((root) => {
    const st = ctx.store.history.stats();
    const laps = ctx.store.history.list();
    const totalSectors = st.tierCounts.reduce((a, b) => a + b, 0);
    const maxCount = Math.max(1, ...st.tierCounts);
    const groups = Object.entries(st.byGroup).filter(([, g]) => g.sectors >= 1).sort((a, b) => b[1].avg - a[1].avg);

    const tiles = h('div.tiles',
      h('div.tile', h('span.big', String(st.streak)), h('span', 'day streak')),
      h('div.tile', h('span.big', String(st.laps)), h('span', 'laps')),
      h('div.tile', h('span.big', String(st.tierCounts[6])), h('span', '✨ gems')),
    );

    const bars = h('div.bars', [...TIERS].reverse().map((t) => {
      const n = st.tierCounts[TIERS.indexOf(t)];
      return h('div.bar-row', { style: { '--c': t.color } },
        h('span.bar-label', `${t.emoji} ${SYMBOL[t.id]} ${t.name}`),
        h('span.bar', h('span.bar-fill', { style: { width: `${(n / maxCount) * 100}%` } })),
        h('span.bar-n', String(n)),
      );
    }));

    const best = TRACKS.filter((t) => st.best[t.id]).map((t) => h('tr',
      h('td', t.name), h('td.num', formatLap(st.best[t.id].lapMs)), h('td', st.best[t.id].date)));

    const recent = laps.slice(-15).reverse().map((e) => h('tr',
      h('td', e.date),
      h('td', e.challenge.startsWith('d.') ? 'Daily' : h('a', { href: `#c=${e.challenge}` }, 'Custom')),
      h('td', TRACKS.find((t) => t.id === e.track)?.name ?? e.track),
      h('td.num', formatLap(e.lapMs)),
      h('td.sectors', e.tiers.map((t) => tierChip(t))),
    ));

    const exportBox = h('textarea.paste#export-code', { rows: 2, readOnly: true, 'aria-label': 'Export code' });
    const importBox = h('textarea.paste#import-code', { rows: 2, placeholder: 'Paste an export code', 'aria-label': 'Import code' });
    const status = h('p.feedback', { role: 'status', 'aria-live': 'polite' });

    root.append(h('section.screen.garage', { 'data-screen': 'garage' },
      h('div.panel', h('h1', 'Garage'), tiles,
        totalSectors ? null : h('p.dim', 'No laps yet. Your first daily lap starts the streak.')),
      totalSectors ? h('div.panel', h('h2', 'Sectors by tier'), bars) : null,
      groups.length ? h('div.panel',
        h('h2', 'Categories'),
        h('p', 'Strongest: ', h('strong', GROUP_NAME[groups[0][0]] ?? groups[0][0]), ` (${groups[0][1].avg} pts a sector)`),
        groups.length > 1 ? h('p', 'Weakest: ', h('strong', GROUP_NAME[groups.at(-1)[0]] ?? groups.at(-1)[0]), ` (${groups.at(-1)[1].avg} pts a sector)`) : null,
      ) : null,
      best.length ? h('div.panel', h('h2', 'Best laps'), h('table.plain', h('tbody', best))) : null,
      recent.length ? h('div.panel', h('h2', 'Recent laps'), h('div.scroll-x', h('table.plain', h('tbody', recent)))) : null,
      h('div.panel',
        h('h2', 'Move your history'),
        h('p.dim', 'History lives only in this browser. Export a code here and import it on another device. No answers are stored.'),
        h('div.row', h('button.btn', { type: 'button', on: { click: async () => {
          exportBox.value = ctx.store.exportCode();
          status.textContent = (await copyText(exportBox.value)) ? 'Export code copied.' : 'Select the code to copy it.';
        } } }, 'Export')),
        exportBox,
        importBox,
        h('div.row', h('button.btn', { type: 'button', on: { click: () => {
          const n = ctx.store.importCode(importBox.value);
          if (n === null) status.textContent = 'That code looks damaged. Copy it again from the other device.';
          else { status.textContent = `Imported ${n} lap${n === 1 ? '' : 's'}.`; if (n) setTimeout(() => show(ctx), 900); }
        } } }, 'Import')),
        status,
      ),
      h('div.row', linkBtn('#', 'Back to the grid')),
    ));
  });
}
