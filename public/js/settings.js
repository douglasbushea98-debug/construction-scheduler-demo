// ── Settings ──────────────────────────────────────────────────────
function renderSettings() {
  // Security section
  const username = sessionStorage.getItem('irb_user') || '';
  const role     = sessionStorage.getItem('irb_role') || '';
  document.getElementById('settings-username').textContent = username;
  document.getElementById('settings-role').textContent     = role === 'admin' ? 'Administrator' : 'User';

  // Show user management for admins
  if (role === 'admin') {
    document.getElementById('user-mgmt-section').style.display = 'block';
    loadUserList();
  }
}

async function loadUserList() {
  try {
    const users = await api('GET', '/api/users');
    const el = document.getElementById('user-list');
    const me = sessionStorage.getItem('irb_user');
    el.innerHTML = users.map(u => {
      const isMe = u.username === me;
      return `
      <div style="display:flex;align-items:center;justify-content:space-between;padding:10px 14px;border:1px solid var(--border);border-radius:4px;margin-bottom:6px;flex-wrap:wrap;gap:8px;">
        <div style="flex:1;min-width:150px;">
          <strong>${esc(u.username)}</strong>${isMe ? ' <span style="font-size:0.75rem;color:var(--muted);">(you)</span>' : ''}
        </div>
        <div style="display:flex;align-items:center;gap:6px;">
          ${!isMe ? `
            <select style="padding:4px 6px;font-size:0.78rem;border:1px solid var(--border);border-radius:3px;" onchange="changeUserRole('${u.id}', this.value)">
              <option value="admin" ${u.role === 'admin' ? 'selected' : ''}>Admin</option>
              <option value="manager" ${u.role === 'manager' ? 'selected' : ''}>Manager</option>
              <option value="user" ${u.role === 'user' ? 'selected' : ''}>User</option>
              <option value="viewer" ${u.role === 'viewer' ? 'selected' : ''}>View Only</option>
            </select>
            <button class="btn btn-danger btn-sm" onclick="deleteUser('${u.id}', '${esc(u.username)}')">Remove</button>
          ` : `<span class="badge badge-paid">Admin (Owner)</span>`}
        </div>
      </div>`;
    }).join('');
  } catch (_) {}
}

async function changeUserRole(userId, newRole) {
  try {
    await api('PUT', `/api/users/${userId}`, { role: newRole });
    toast('Role updated');
    loadUserList();
  } catch (e) { toast(e.message, 'error'); }
}

async function addUser() {
  const username = document.getElementById('new-user-name').value.trim();
  const password = document.getElementById('new-user-pass').value;
  const role     = document.getElementById('new-user-role').value;
  if (!username || !password) { toast('Enter username and password', 'error'); return; }
  if (password.length < 6) { toast('Password must be at least 6 characters', 'error'); return; }
  try {
    await api('POST', '/api/users', { username, password, role });
    document.getElementById('new-user-name').value = '';
    document.getElementById('new-user-pass').value = '';
    loadUserList();
    toast('User added');
  } catch (e) { toast(e.message, 'error'); }
}

async function deleteUser(id, name) {
  if (!confirm(`Remove user "${name}"? They will no longer be able to log in.`)) return;
  try {
    await api('DELETE', `/api/users/${id}`);
    loadUserList();
    toast('User removed');
  } catch (e) { toast(e.message, 'error'); }
}

async function changeMyPassword() {
  toast('Password management is disabled in this demo.', 'error');
}

// Calendar sync stubs (disabled in demo)
async function connectCalendar() { toast('Calendar sync is disabled in this demo.'); }
async function selectCalendar() { toast('Calendar sync is disabled in this demo.'); }
async function disconnectCalendar() { toast('Calendar sync is disabled in this demo.'); }

// Reset demo data
function resetDemoData() {
  if (!confirm('Reset all demo data to defaults? This will clear any changes you have made.')) return;
  // Clear all irb_demo_ localStorage keys
  const keys = [];
  for (let i = 0; i < localStorage.length; i++) {
    const k = localStorage.key(i);
    if (k && k.startsWith('irb_demo_')) keys.push(k);
  }
  keys.forEach(k => localStorage.removeItem(k));
  sessionStorage.clear();
  location.reload();
}
