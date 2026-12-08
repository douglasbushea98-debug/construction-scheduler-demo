// ── Auto-sync (poll every 5s for changes from other devices) ──────
let _syncInterval;
function startAutoSync() {
  if (_syncInterval) clearInterval(_syncInterval);
  _syncInterval = setInterval(async () => {
    if (document.hidden) return;
    // Don't refresh while user is editing (modal open)
    if (document.querySelector('.modal-bg.open')) return;
    try {
      const [j, t, c, s, q, inv, p] = await Promise.all([
        api('GET', '/api/jobs'), api('GET', '/api/tasks'),
        api('GET', '/api/clients'), api('GET', '/api/subs'),
        api('GET', '/api/quotes'), api('GET', '/api/invoices'),
        api('GET', '/api/projects'),
      ]);
      jobs = j; tasks = t; clients = c; subs = s; quotes = q; invoices = inv; projects = p;
      // Re-render current view
      const panel = document.querySelector('.tab-panel.active');
      if (panel) {
        const id = panel.id.replace('panel-', '');
        if (id === 'jobs') renderOverview();
        if (id === 'log') renderLog();
        if (id === 'subs') renderSubs();
        if (id === 'invoices') renderInvoices();
        if (id === 'quotes') renderQuotes();
        if (id === 'tasks') renderTasks();
        if (id === 'projects') renderProjects();
      }
      renderCalView();
    } catch (_) {}
  }, 5000);
}

// ── Boot ──────────────────────────────────────────────────────────
async function boot() {
  console.log('[BOOT] starting');
  document.getElementById('f-date').value = todayStr();
  try {
    await Promise.all([loadConfig(), loadJobs(), loadClientsData(), loadSubsData(), loadInvoicesData(), loadQuotesData(), loadTasksData(), loadProjectsData()]);
    console.log('[BOOT] data loaded — jobs:', jobs.length, 'tasks:', tasks.length, 'clients:', clients.length);
  } catch (e) {
    console.error('[BOOT] data load error:', e);
  }
  await checkAutoComplete();
  await checkOverdueInvoices();
  renderNotifications();
  // The assistant is the front door now - it is how he does the work.
  showTab('assistant');
  startAutoSync();
  console.log('[BOOT] done');
}

async function loadProjectsData() {
  try { projects = await api('GET', '/api/projects'); } catch (_) {}
}

async function loadConfig() {
  try {
    const cfg = await api('GET', '/api/config');
    connected = cfg.connected;
    calName   = cfg.calendarName || '';
    updateSyncPill();
  } catch (_) {}
}

async function loadJobs() {
  try {
    jobs = await api('GET', '/api/jobs');
  } catch (_) {}
}

async function loadClientsData() {
  try {
    clients = await api('GET', '/api/clients');
    updateClientDatalist();
  } catch (_) {}
}

function updateClientDatalist() { /* replaced by dropdown */ }

function showClientDropdown() {
  filterClientDropdown();
  document.getElementById('client-dropdown').classList.add('open');
}

function hideClientDropdown() {
  // Small delay so click events on items fire first
  setTimeout(() => document.getElementById('client-dropdown').classList.remove('open'), 150);
}

function filterClientDropdown() {
  const input = document.getElementById('f-client');
  const dd    = document.getElementById('client-dropdown');
  const q     = input.value.toLowerCase().trim();

  const matches = clients.filter(c =>
    c.name.toLowerCase().includes(q) || (c.company || '').toLowerCase().includes(q)
  );

  if (!matches.length && !q) {
    dd.innerHTML = `<div class="client-dropdown-empty">No saved clients yet — add one in Client Log tab</div>`;
    return;
  }
  if (!matches.length) {
    dd.innerHTML = `<div class="client-dropdown-empty">No match — this will be added as a new client name</div>`;
    return;
  }

  dd.innerHTML = matches.map(c => `
    <div class="client-dropdown-item" onmousedown="pickClient('${esc(c.id)}')">
      <span class="cd-name">${esc(c.name)}</span>
      ${c.company || c.phone ? `<span class="cd-sub">${[c.company, c.phone].filter(Boolean).join(' &middot; ')}</span>` : ''}
    </div>
  `).join('');
}

function pickClient(clientId) {
  const c = clients.find(x => x.id === clientId);
  if (!c) return;
  document.getElementById('f-client').value = c.name;
  if (c.address) {
    const af = document.getElementById('f-address');
    if (!af.value) af.value = c.address;
  }
  document.getElementById('client-dropdown').classList.remove('open');
}

// Close dropdown when clicking outside
document.addEventListener('click', function(e) {
  if (!e.target.closest('#f-client') && !e.target.closest('#client-dropdown')) {
    document.getElementById('client-dropdown')?.classList.remove('open');
  }
});

// Close client modal when clicking backdrop
document.getElementById('client-modal')?.addEventListener('click', function(e) {
  if (e.target === this) closeClientModal();
});

// ── Client CRUD ───────────────────────────────────────────────────
async function saveClient(e) {
  e.preventDefault();
  const btn    = document.getElementById('client-submit-btn');
  const editId = document.getElementById('c-edit-id').value;
  btn.disabled = true;
  btn.textContent = 'Saving…';

  const payload = {
    name:    document.getElementById('c-name').value.trim(),
    company: document.getElementById('c-company').value.trim(),
    phone:   document.getElementById('c-phone').value.trim(),
    email:   document.getElementById('c-email').value.trim(),
    address: document.getElementById('c-address').value.trim(),
    notes:   document.getElementById('c-notes').value.trim(),
  };

  try {
    let result;
    if (editId) {
      result = await api('PUT', `/api/clients/${editId}`, payload);
      clients = clients.map(c => c.id === editId ? result : c);
    } else {
      result = await api('POST', '/api/clients', payload);
      clients.push(result);
    }
    closeClientModal();
    renderLog();
    toast(editId ? 'Client updated' : '✓ Client added');
  } catch (err) {
    toast('Error saving client: ' + err.message, 'error');
  } finally {
    btn.disabled = false;
    btn.textContent = editId ? 'Update Client' : 'Save Client';
  }
}

function openClientModal() {
  cancelClientEdit();
  document.getElementById('client-modal').classList.add('open');
  document.getElementById('c-name').focus();
}

function closeClientModal() {
  document.getElementById('client-modal').classList.remove('open');
  cancelClientEdit();
}

function editClient(id) {
  const c = clients.find(x => x.id === id);
  if (!c) return;
  document.getElementById('c-edit-id').value = c.id;
  document.getElementById('c-name').value    = c.name || '';
  document.getElementById('c-company').value = c.company || '';
  document.getElementById('c-phone').value   = c.phone || '';
  document.getElementById('c-email').value   = c.email || '';
  document.getElementById('c-address').value = c.address || '';
  document.getElementById('c-notes').value   = c.notes || '';
  document.getElementById('client-form-title').textContent = 'Edit Client';
  document.getElementById('client-submit-btn').textContent = 'Update Client';
  document.getElementById('client-modal').classList.add('open');
}

async function deleteClient(id) {
  const c = clients.find(x => x.id === id);
  if (!confirm(`Delete client "${c?.name || ''}"? This won't delete their jobs.`)) return;
  try {
    await api('DELETE', `/api/clients/${id}`);
    clients = clients.filter(x => x.id !== id);
    updateClientDatalist();
    renderLog();
    toast('Client deleted');
  } catch (e) {
    toast('Error deleting client', 'error');
  }
}

function cancelClientEdit() {
  document.getElementById('client-form').reset();
  document.getElementById('c-edit-id').value = '';
  document.getElementById('client-form-title').textContent    = 'Add New Client';
  document.getElementById('client-submit-btn').textContent    = 'Save Client';
  document.getElementById('client-submit-btn').disabled       = false;
}


