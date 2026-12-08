// ── Notification System (localStorage) ───────────────────────────
const NOTIF_KEY = 'irb_notifications';

function loadNotifications() {
  try { return JSON.parse(localStorage.getItem(NOTIF_KEY)) || []; } catch { return []; }
}
function saveNotifications(list) {
  localStorage.setItem(NOTIF_KEY, JSON.stringify(list));
}

function addNotification(type, message, data = {}) {
  const list = loadNotifications();
  // Avoid duplicate notifications for same job/invoice
  const dupKey = data.jobId || data.invoiceId || '';
  if (dupKey && list.some(n => n.type === type && n.data?.jobId === dupKey)) return;
  if (dupKey && list.some(n => n.type === type && n.data?.invoiceId === dupKey)) return;
  list.unshift({ id: Date.now().toString(), type, message, data, read: false, timestamp: new Date().toISOString() });
  saveNotifications(list.slice(0, 50)); // cap at 50
  renderNotifications();
}

function renderNotifications() {
  const list   = loadNotifications();
  const unread = list.filter(n => !n.read).length;
  const badge  = document.getElementById('bell-badge');
  const listEl = document.getElementById('notif-list');
  if (!badge || !listEl) return;

  badge.textContent = unread > 9 ? '9+' : unread;
  badge.style.display = unread > 0 ? 'flex' : 'none';

  const icons = { 'auto-complete': '✅', 'overdue': '⚠️', 'invoice-sent': '📨', 'generic': 'ℹ️' };

  if (!list.length) {
    listEl.innerHTML = '<div class="notif-empty">No notifications</div>';
    return;
  }

  listEl.innerHTML = list.map(n => {
    const ago = (() => {
      const diff = Date.now() - new Date(n.timestamp).getTime();
      const m = Math.floor(diff / 60000);
      if (m < 1) return 'Just now';
      if (m < 60) return `${m}m ago`;
      const h = Math.floor(m / 60);
      if (h < 24) return `${h}h ago`;
      return `${Math.floor(h / 24)}d ago`;
    })();
    return `<div class="notif-item ${n.read ? '' : 'unread'}" onclick="markNotificationRead('${n.id}', event, ${JSON.stringify(n.data).replace(/"/g,'&quot;')})">
      <div class="notif-icon">${icons[n.type] || icons.generic}</div>
      <div class="notif-body">
        <div class="notif-msg">${esc(n.message)}</div>
        <div class="notif-time">${ago}</div>
      </div>
    </div>`;
  }).join('');
}

function markNotificationRead(id, e, data) {
  e?.stopPropagation();
  const list = loadNotifications();
  const n = list.find(x => x.id === id);
  if (n) {
    n.read = true;
    saveNotifications(list);
    renderNotifications();
    // Navigate to relevant tab
    if (data?.invoiceId) showTab('invoices');
    else if (data?.jobId) showTab('jobs');
  }
}

function clearAllNotifications() {
  saveNotifications([]);
  renderNotifications();
}

function toggleNotifDropdown() {
  const dd = document.getElementById('notif-dropdown');
  dd.classList.toggle('open');
}

// Close dropdown when clicking outside
document.addEventListener('click', function(e) {
  const dd  = document.getElementById('notif-dropdown');
  const btn = document.getElementById('bell-btn');
  if (dd && btn && !dd.contains(e.target) && !btn.contains(e.target)) {
    dd.classList.remove('open');
  }
});

// ── Auto-complete Past Jobs ────────────────────────────────────────
async function checkAutoComplete() {
  const today = todayStr();
  const pastNoStatus = jobs.filter(j => !j.jobStatus && j.date && j.date < today);
  for (const job of pastNoStatus) {
    try {
      const result = await api('PUT', `/api/jobs/${job.id}`, { jobStatus: 'completed' });
      jobs = jobs.map(j => j.id === job.id ? { ...j, jobStatus: 'completed', _synced: result.sync?.synced } : j);
      addNotification('auto-complete',
        `"${job.name}" (${job.client}) was auto-completed — generate invoice when ready`,
        { jobId: job.id });
    } catch (_) {}
  }
  if (pastNoStatus.length) renderOverview();
}

// ── Overdue Invoice Detection ─────────────────────────────────────
async function checkOverdueInvoices() {
  const today   = new Date(); today.setHours(0,0,0,0);
  const changed = [];
  for (const inv of invoices) {
    if (inv.status === 'paid' || inv.status === 'collected' || inv.status === 'overdue') continue;
    if (!inv.downloadedDate) continue;
    const dl = new Date(inv.downloadedDate); dl.setHours(0,0,0,0);
    const daysDiff = Math.floor((today - dl) / 86400000);
    if (daysDiff >= 7) {
      try {
        await api('PUT', `/api/invoices/${inv.id}`, { status: 'overdue' });
        inv.status = 'overdue';
        changed.push(inv);
        addNotification('overdue',
          `Invoice ${inv.invoiceNumber} for ${inv.recipientName} is overdue (downloaded ${daysDiff} days ago)`,
          { invoiceId: inv.id });
      } catch (_) {}
    }
  }
  if (changed.length) renderInvoices();
}

