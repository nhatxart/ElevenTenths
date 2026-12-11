// About & sources: how to play, the tier table, sharing, and attribution.
import { TIERS } from '../../engine/index.mjs';
import { h, linkBtn, SYMBOL } from '../kit.mjs';

export function show(ctx) {
  ctx.show((root) => {
    root.append(h('section.screen.about', { 'data-screen': 'about' },
      h('div.panel',
        h('h1', 'How to play'),
        h('p', 'Every day there is one qualifying lap. Each of its 7 sectors is an open prompt: type any correct answer. Answers come live from public racing data, and the rarer your correct answer, the more it scores.'),
        h('p', 'You get 3 seconds to read the prompt, then 25 seconds to answer. A wrong answer can be retried while the clock runs. Your points set your lap time: a perfect lap equals the track reference; zero points is 25% slower.'),
        h('table.plain.tiers',
          h('thead', h('tr', h('th', 'Tier'), h('th.num', 'Pts'), h('th', ''))),
          h('tbody', TIERS.map((t) => h('tr', { style: { '--c': t.color } },
            h('td.tier-cell', `${t.emoji} ${SYMBOL[t.id]} ${t.name}`),
            h('td.num', String(t.points)),
            h('td.dim', t.blurb),
          ))),
        ),
      ),
      h('div.panel',
        h('h2', 'Playing with friends'),
        h('ul',
          h('li', h('strong', 'Share links'), ': your result link shows your lap to friends and lets them race the same prompts. Their results land in your timing tower when you open their links.'),
          h('li', h('strong', 'Race night'), ': 2–8 drivers on one device, passing it round each sector.'),
          h('li', h('strong', 'Build a challenge'), ': pick categories, sectors and timer, and send the link.'),
        ),
      ),
      h('div.panel',
        h('h2', 'Sources & credits'),
        h('ul',
          h('li', 'Text and pageviews from ', h('a', { href: 'https://en.wikipedia.org/', rel: 'noopener' }, 'Wikipedia'), ', CC BY-SA 4.0.'),
          h('li', 'Structured data from ', h('a', { href: 'https://www.wikidata.org/', rel: 'noopener' }, 'Wikidata'), ', CC0.'),
          h('li', 'F1 results from the ', h('a', { href: 'https://github.com/jolpica/jolpica-f1', rel: 'noopener' }, 'Jolpica F1 API'), '.'),
          h('li', 'Race control data from ', h('a', { href: 'https://openf1.org/', rel: 'noopener' }, 'OpenF1'), '.'),
          h('li', 'Fonts: Press Start 2P and VT323, SIL Open Font License 1.1 (', h('a', { href: 'assets/fonts/PressStart2P-OFL.txt' }, 'licence'), ', ', h('a', { href: 'assets/fonts/VT323-OFL.txt' }, 'licence'), ').'),
          h('li', 'Pixel art, sound and code are original. ElevenTenths is free software under the GPL-3.0.'),
        ),
        h('p.dim', 'Not affiliated with any series, team or rights holder.'),
      ),
      h('div.row', linkBtn('#', 'Back to the grid')),
    ));
  });
}
