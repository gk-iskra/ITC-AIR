(() => {
  const header = document.querySelector('.header');
  const contacts = header.querySelector('address');
  const mobile = matchMedia('(max-width: 900px)');
  const request = document.getElementById('request') ? '#request' : 'index.html#request';

  header.insertAdjacentHTML('beforeend', `
    <button class="menu-toggle" type="button" aria-controls="mobile-menu"
            aria-expanded="false" aria-label="Открыть меню"><span></span></button>
    <div class="menu-panel" id="mobile-menu">
      <nav aria-label="Основное меню">
        <a href="index.html">Главная</a>
        <a href="precision.html">Прецизионные СКВ</a>
        <a href="multizone.html">Мультизональные СКВ</a>
        <a href="commercial.html">Полупромышленные СКВ</a>
        <a href="split.html">Бытовые сплит-системы</a>
        <a class="menu-request" href="${request}">Оставить заявку</a>
      </nav>
    </div>
  `);

  const toggle = header.querySelector('.menu-toggle');
  const panel = header.querySelector('.menu-panel');
  panel.append(contacts);
  const current = location.pathname === '/' ? 'index.html' : location.pathname.split('/').pop();
  for (const link of panel.querySelectorAll('nav a')) {
    if (link.getAttribute('href') === current) link.setAttribute('aria-current', 'page');
  }

  function setOpen(open) {
    toggle.setAttribute('aria-expanded', String(open));
    toggle.setAttribute('aria-label', open ? 'Закрыть меню' : 'Открыть меню');
    for (const element of document.querySelectorAll('main, footer, .cookies')) {
      element.inert = open;
    }
    if (open) panel.scrollTop = 0;
  }

  const isOpen = () => toggle.getAttribute('aria-expanded') === 'true';
  toggle.addEventListener('click', () => setOpen(!isOpen()));
  header.addEventListener('click', event => {
    if (!isOpen()) return;
    if (event.target.closest('a') || event.target === header) setOpen(false);
  }, true);
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && isOpen()) {
      setOpen(false);
      toggle.focus({ preventScroll: true });
    }
  });
  mobile.addEventListener('change', () => setOpen(false));
  window.addEventListener('pagehide', () => setOpen(false));
})();
