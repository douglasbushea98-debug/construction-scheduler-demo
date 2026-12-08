// ── Go! ───────────────────────────────────────────────────────────
// Skip splash if we have a token — verify it quietly
(async function initAuth() {
  const token = sessionStorage.getItem('irb_token');
  if (token) {
    try {
      await api('GET', '/api/auth/me');
      document.getElementById('splash')?.remove();
      await boot();
    } catch (_) {
      sessionStorage.clear();
      // Don't boot — user must log in first
    }
  } else {
    sessionStorage.removeItem('irb_auth');
    // Don't boot — user must log in first
  }
})();
