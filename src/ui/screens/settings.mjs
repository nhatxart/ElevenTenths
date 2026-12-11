// Settings: name, sound, reduced motion, answers in share links, clear data.
import { h, linkBtn } from '../kit.mjs';

export function show(ctx) {
  ctx.show((root) => {
    const s = ctx.settings;
    const name = h('input#set-name', { type: 'text', maxlength: '12', value: s.name, placeholder: 'Driver', autocomplete: 'nickname' });
    const box = (id, key, label, hint) => {
      const input = h(`input#${id}`, { type: 'checkbox', checked: !!s[key] });
      input.addEventListener('change', () => {
        if (key === 'mute') ctx.audio.unlock();
        ctx.saveSettings({ [key]: input.checked });
      });
      return h('label.check', input, h('span', h('strong', label), hint ? h('span.dim', ` — ${hint}`) : ''));
    };
    name.addEventListener('change', () => { ctx.saveSettings({ name: name.value }); name.value = ctx.settings.name; });
    const status = h('p.feedback', { role: 'status', 'aria-live': 'polite' });
    const clear = h('button.btn.danger', { type: 'button', on: { click: () => {
      if (!confirm('Clear your lap history and saved friends\' results from this browser?')) return;
      ctx.store.history.clear();
      ctx.store.friends.clear();
      status.textContent = 'History cleared.';
    } } }, 'Clear history');

    root.append(h('section.screen.settings', { 'data-screen': 'settings' },
      h('div.panel',
        h('h1', 'Settings'),
        h('label.field', h('span', 'Driver name (max 12)'), name),
        box('set-mute', 'mute', 'Mute sound'),
        box('set-motion', 'reducedMotion', 'Reduced motion', 'no shake, slides or flashing'),
        box('set-answers', 'showAnswersInShare', 'Include my answers in share links by default', 'they spoil the prompts for friends'),
      ),
      h('div.panel', h('h2', 'Data'), h('p.dim', 'Everything stays in this browser.'), clear, status),
      h('div.row', linkBtn('#', 'Back to the grid')),
    ));
  });
}
