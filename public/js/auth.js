// ── Splash ────────────────────────────────────────────────────────
function showPasswordStep() {
  const enterBtn  = document.getElementById('splash-enter-btn');
  const passWrap  = document.getElementById('splash-pass-wrap');

  enterBtn.style.transition = 'opacity 0.3s, transform 0.3s';
  enterBtn.style.opacity    = '0';
  enterBtn.style.transform  = 'translateY(-10px)';
  setTimeout(() => {
    enterBtn.style.display  = 'none';
    passWrap.style.display  = 'flex';
    document.getElementById('splash-user-input').focus();
  }, 300);
}

async function submitPassword() {
  const userInput = document.getElementById('splash-user-input');
  const passInput = document.getElementById('splash-pass-input');
  const errEl     = document.getElementById('splash-pass-err');

  passInput.classList.remove('shake');
  errEl.classList.remove('show');

  try {
    const result = await api('POST', '/api/auth', { username: userInput.value, password: passInput.value });
    // Store session token
    sessionStorage.setItem('irb_token', result.token);
    sessionStorage.setItem('irb_user', result.username);
    sessionStorage.setItem('irb_role', result.role);
    sessionStorage.setItem('irb_auth', '1');
    // Load data immediately, then swoosh away
    console.log('[AUTH] about to boot');
    await boot();
    console.log('[AUTH] boot done, removing splash');
    const splash = document.getElementById('splash');
    splash.classList.add('leaving');
    splash.addEventListener('animationend', () => {
      splash.remove();
      showTab('assistant');
    }, { once: true });
  } catch (e) {
    passInput.value = '';
    void passInput.offsetWidth;
    passInput.classList.add('shake');
    errEl.textContent = e.message || 'Invalid username or password';
    errEl.classList.add('show');
    passInput.focus();
  }
}

function enterApp() {
  const splash = document.getElementById('splash');
  splash.classList.add('leaving');
  splash.addEventListener('animationend', () => splash.remove(), { once: true });
}

async function logout() {
  try { await api('POST', '/api/auth/logout'); } catch (_) {}
  sessionStorage.clear();
  location.reload();
}

