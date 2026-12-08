// ── Theme toggle (light / dark) ───────────────────────────────────
// The initial data-theme attribute is set inline in <head> (see index.html)
// so the page doesn't flash light before this script loads.

function toggleTheme() {
  const current = document.documentElement.getAttribute('data-theme') || 'light';
  const next = current === 'dark' ? 'light' : 'dark';
  document.documentElement.setAttribute('data-theme', next);
  try { localStorage.setItem('theme', next); } catch (e) {}
}
