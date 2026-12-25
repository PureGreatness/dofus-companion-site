(() => {
  'use strict';
  document.body.classList.add('js-ready');
  const groups = new Map();
  document.querySelectorAll('[data-tabs]').forEach(nav => {
    const group = nav.dataset.tabs;
    const tabs = [...nav.querySelectorAll('[data-tab]')];
    nav.setAttribute('role', 'tablist');
    const select = (name, focus = false) => {
      tabs.forEach(tab => {
        const active = tab.dataset.tab === name;
        tab.setAttribute('aria-selected', String(active));
        tab.tabIndex = active ? 0 : -1;
        document.getElementById(tab.getAttribute('aria-controls')).hidden = !active;
        if (active && focus) tab.focus();
      });
    };
    tabs.forEach((tab, index) => {
      const panel = document.querySelector(`[data-panel-group="${group}"][data-panel="${tab.dataset.tab}"]`);
      tab.id = `tab-${group}-${tab.dataset.tab}`;
      tab.setAttribute('role', 'tab');
      tab.setAttribute('aria-controls', panel.id);
      panel.setAttribute('role', 'tabpanel');
      panel.setAttribute('aria-labelledby', tab.id);
      tab.addEventListener('click', event => { event.preventDefault(); select(tab.dataset.tab); });
      tab.addEventListener('keydown', event => {
        if (event.key === ' ') { event.preventDefault(); select(tab.dataset.tab, true); return; }
        let next;
        if (event.key === 'ArrowRight') next = (index + 1) % tabs.length;
        if (event.key === 'ArrowLeft') next = (index + tabs.length - 1) % tabs.length;
        if (event.key === 'Home') next = 0;
        if (event.key === 'End') next = tabs.length - 1;
        if (next !== undefined) { event.preventDefault(); select(tabs[next].dataset.tab, true); }
      });
    });
    groups.set(group, select);
    const hashTab = tabs.find(tab => tab.hash === location.hash);
    select(hashTab ? hashTab.dataset.tab : tabs[0].dataset.tab);
  });
  document.addEventListener('dc:select-tab', event => {
    groups.get(event.detail.group)?.(event.detail.tab, Boolean(event.detail.focus));
  });
  document.querySelectorAll('[data-open-access]').forEach(button => {
    button.addEventListener('click', () => {
      groups.get('access')?.(button.dataset.openAccess, true);
      document.getElementById('descarregar').scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth' });
    });
  });
  const menu = document.getElementById('mobile-nav');
  const toggle = document.querySelector('.menu-toggle');
  const closeMenu = () => { menu.hidden = true; toggle.setAttribute('aria-expanded', 'false'); toggle.setAttribute('aria-label', 'Abrir menu'); };
  toggle.addEventListener('click', () => {
    const open = toggle.getAttribute('aria-expanded') !== 'true';
    toggle.setAttribute('aria-expanded', String(open)); toggle.setAttribute('aria-label', open ? 'Fechar menu' : 'Abrir menu'); menu.hidden = !open;
  });
  menu.querySelectorAll('a').forEach(link => link.addEventListener('click', closeMenu));
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && !menu.hidden) { closeMenu(); toggle.focus(); }
  });
  matchMedia('(min-width: 801px)').addEventListener('change', event => { if (event.matches) closeMenu(); });
  const dialog = document.getElementById('image-dialog');
  let trigger;
  if (typeof dialog.showModal === 'function') {
    document.querySelectorAll('[data-zoom]').forEach(link => link.addEventListener('click', event => {
      event.preventDefault(); trigger = link;
      document.getElementById('image-dialog-img').src = link.href;
      document.getElementById('image-dialog-img').alt = link.querySelector('img')?.alt || '';
      document.getElementById('image-dialog-caption').textContent = link.dataset.caption || '';
      dialog.showModal(); document.body.classList.add('dialog-open');
    }));
    dialog.querySelector('.dialog-close').addEventListener('click', () => dialog.close());
    dialog.addEventListener('click', event => {
      const box = dialog.getBoundingClientRect();
      if (event.target === dialog && (event.clientX < box.left || event.clientX > box.right || event.clientY < box.top || event.clientY > box.bottom)) dialog.close();
    });
    dialog.addEventListener('close', () => { document.body.classList.remove('dialog-open'); trigger?.focus(); });
  }
})();
