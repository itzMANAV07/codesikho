(() => {
  let mode = 'system';
  try { mode = JSON.parse(localStorage.getItem('codesikho.theme.v1') || '"system"'); } catch {}
  const media = window.matchMedia?.('(prefers-color-scheme: dark)');
  const applyTheme = () => {
    const dark = mode === 'dark' || (mode === 'system' && Boolean(media?.matches));
    const color = dark ? '#171b18' : '#f6f5f0';
    document.documentElement.dataset.appTheme = dark ? 'dark' : 'light';
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', color);
    let manifestLink = document.querySelector('link[rel="manifest"]');
    if (!manifestLink) {
      manifestLink = document.createElement('link');
      manifestLink.rel = 'manifest';
      document.head.appendChild(manifestLink);
    }
    manifestLink.href = `/manifest.json?theme=${dark ? 'dark' : 'light'}`;
    try { document.cookie = `codesikho-app-theme=${dark ? 'dark' : 'light'}; Max-Age=31536000; Path=/; SameSite=Lax; Secure`; } catch {}
  };
  if (!['system', 'light', 'dark'].includes(mode)) mode = 'system';
  applyTheme();
  media?.addEventListener?.('change', applyTheme);
  window.addEventListener('storage', event => {
    if (event.key !== 'codesikho.theme.v1') return;
    try { mode = JSON.parse(event.newValue || '"system"'); } catch { mode = 'system'; }
    if (!['system', 'light', 'dark'].includes(mode)) mode = 'system';
    applyTheme();
  });
})();
