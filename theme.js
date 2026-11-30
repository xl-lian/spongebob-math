(() => {
  const key = 'bikini-math-theme';
  const root = document.documentElement;
  const browserColor = document.querySelector('meta[name="theme-color"]');
  let toggle;

  function display(ocean) {
    root.dataset.theme = ocean ? 'ocean' : 'warm';
    browserColor.content = ocean ? '#0c263b' : '#f5eddc';
    if (toggle) {
      toggle.setAttribute('aria-pressed', String(ocean));
      toggle.title = ocean ? '切回暖色主题' : '切换到海底夜色';
    }
  }

  let ocean = false;
  try { ocean = localStorage.getItem(key) === 'ocean'; } catch {}
  display(ocean);

  document.addEventListener('DOMContentLoaded', () => {
    toggle = document.getElementById('oceanTheme');
    display(root.dataset.theme === 'ocean');
    toggle.addEventListener('click', () => {
      display(root.dataset.theme !== 'ocean');
      try { localStorage.setItem(key, root.dataset.theme); } catch {}
    });
  });
  window.addEventListener('storage', event => {
    if (event.key === key || event.key === null) display(event.newValue === 'ocean');
  });
})();
