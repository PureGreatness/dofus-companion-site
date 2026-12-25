(() => {
  'use strict';
  const root = document.documentElement;
  const key = 'dc-theme';
  const valid = value => ['light', 'dark', 'auto'].includes(value);
  const fallback = root.dataset.themeDefault === 'dark' ? 'dark' : 'auto';
  const system = matchMedia('(prefers-color-scheme: dark)');
  const labels = { light: 'Claro', dark: 'Escuro', auto: 'Automático' };
  let mode = fallback;
  const read = () => { try { const saved = localStorage.getItem(key); return valid(saved) ? saved : fallback; } catch { return mode; } };
  mode = read();
  function apply() {
    const theme = mode === 'auto' ? (system.matches ? 'dark' : 'light') : mode;
    root.dataset.theme = theme;
    root.dataset.themeMode = mode;
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.content = theme === 'dark' ? '#121512' : '#f7f9f6';
    document.querySelectorAll('[data-theme-picker]').forEach(picker => {
      picker.querySelector('[data-theme-label]').textContent = labels[mode];
      picker.querySelector('summary').setAttribute('aria-label', `Tema: ${labels[mode]}. Escolher tema`);
      picker.querySelectorAll('[data-theme-value]').forEach(button => button.setAttribute('aria-pressed', String(button.dataset.themeValue === mode)));
    });
  }
  // Resolve the theme in the head, before styles paint the page.
  apply();
  system.addEventListener('change', () => { if (mode === 'auto') apply(); });
  window.addEventListener('storage', event => { if (event.key === key || event.key === null) { mode = read(); apply(); } });
  window.addEventListener('pageshow', () => { mode = read(); apply(); });
  function init() {
    document.querySelectorAll('[data-theme-picker]').forEach(picker => {
      const summary = picker.querySelector('summary');
      picker.hidden = false;
      picker.querySelectorAll('[data-theme-value]').forEach(button => button.addEventListener('click', () => {
        mode = button.dataset.themeValue;
        try { localStorage.setItem(key, mode); } catch {}
        apply(); picker.open = false; summary.focus();
      }));
      picker.addEventListener('keydown', event => {
        if (event.key === 'Escape' && picker.open) { event.preventDefault(); picker.open = false; summary.focus(); }
      });
      document.addEventListener('click', event => { if (!picker.contains(event.target)) picker.open = false; });
    });
    apply();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init, { once: true });
  else init();
})();
