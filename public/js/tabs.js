// ── Tabs ──────────────────────────────────────────────────────────
// Clients, subs and projects share one Directory tab. Their old names are
// still used from other screens, so they redirect here rather than every
// call site being rewritten.
const DIR_SECTIONS = { log: 'clients', subs: 'subs', projects: 'projects' };
let dirSection = 'clients';

function showTab(name) {
  let section = null;
  if (DIR_SECTIONS[name]) { section = DIR_SECTIONS[name]; name = 'directory'; }

  document.querySelectorAll('.tab-panel').forEach(p => p.classList.remove('active'));
  document.querySelectorAll('.tab-btn').forEach(b => b.classList.remove('active'));
  document.getElementById('panel-' + name).classList.add('active');
  const tabBtn = document.getElementById('tab-' + name);
  if (tabBtn) tabBtn.classList.add('active');

  // Finance tab grouping — highlight parent tab when a Finance child is active
  const financeTab = document.getElementById('tab-finance');
  document.querySelectorAll('.finance-dropdown-item').forEach(i => i.classList.remove('active'));
  if (['quotes', 'invoices', 'expenses', 'changeorders', 'statements'].includes(name)) {
    financeTab?.classList.add('active');
    document.getElementById('fin-item-' + name)?.classList.add('active');
  }
  document.getElementById('finance-dropdown')?.classList.remove('open');
  // Highlight account icon when on settings
  const acctBtn = document.getElementById('account-btn');
  if (acctBtn) acctBtn.style.borderColor = name === 'settings' ? 'var(--primary)' : '';
  if (name === 'cal')      renderCalView();
  if (name === 'jobs')     { renderOverview(); }
  renderCalView(); // Calendar always visible
  if (name === 'directory') showDirectory(section || dirSection);
  if (name === 'invoices') renderInvoices();
  if (name === 'quotes')    renderQuotes();
  if (name === 'tasks')     renderTasks();
  if (name === 'expenses') openExpenses();
  if (name === 'changeorders') openChangeOrders();
  if (name === 'dashboard') openDashboard();
  if (name === 'statements') openStatements();
  if (name === 'assistant') openAssistant();
  // The chat and the document screens want the whole width, so the calendar
  // column collapses for them.
  document.body.classList.toggle('assistant-open', ['assistant', 'changeorders', 'dashboard', 'settings', 'directory', 'statements'].includes(name));
  if (name === 'add')      renderSubCheckboxes();
  if (name === 'settings') { renderSettings(); openCompany(); }
}

// ── Finance dropdown ──────────────────────────────────────────────
function positionFinanceDropdown() {
  const dd  = document.getElementById('finance-dropdown');
  const btn = document.getElementById('tab-finance');
  if (!dd || !btn) return;
  const r = btn.getBoundingClientRect();
  // Clamp horizontally so it doesn't go off-screen on small viewports
  const ddWidth = Math.max(180, dd.offsetWidth || 180);
  let left = r.left;
  if (left + ddWidth > window.innerWidth - 8) left = window.innerWidth - ddWidth - 8;
  if (left < 8) left = 8;
  dd.style.top  = (r.bottom + 2) + 'px';
  dd.style.left = left + 'px';
}

function toggleFinanceDropdown(e) {
  e?.stopPropagation();
  const dd = document.getElementById('finance-dropdown');
  if (!dd) return;
  const willOpen = !dd.classList.contains('open');
  dd.classList.toggle('open');
  if (willOpen) positionFinanceDropdown();
}

// Reposition on scroll/resize while open
window.addEventListener('resize', positionFinanceDropdown);
window.addEventListener('scroll', positionFinanceDropdown, true);

document.addEventListener('click', function(e) {
  const dd = document.getElementById('finance-dropdown');
  const wrap = e.target.closest('.tab-finance-wrap');
  if (dd && !wrap) dd.classList.remove('open');
});

// ── Sync pill ─────────────────────────────────────────────────────
function updateSyncPill() {
  const pill  = document.getElementById('sync-pill');
  const label = document.getElementById('sync-label');
  const banner = document.getElementById('setup-banner');
  if (connected) {
    pill.className  = 'sync-pill connected';
    label.textContent = calName ? '' + calName : 'Synced';
    label.innerHTML   = '' + (calName || 'Synced');
    banner.style.display = 'none';
  } else {
    pill.className  = 'sync-pill disconnected';
    label.textContent = 'Demo mode';
    banner.style.display = 'none';
  }
}

// ── Directory ─────────────────────────────────────────────────────
// One tab, three lists. The switcher names the section, so the sections
// themselves no longer repeat it in a heading.

const DIR_ADD = {
  clients:  { label: '+ Add Client',  open: () => openClientModal() },
  subs:     { label: '+ Add Sub',     open: () => openSubModal() },
  projects: { label: '+ New Project', open: () => openProjectModal() },
};

function showDirectory(section) {
  if (!DIR_ADD[section]) section = 'clients';
  dirSection = section;

  document.querySelectorAll('.dir-section').forEach(el => el.classList.remove('active'));
  document.querySelectorAll('.dir-btn').forEach(el => el.classList.remove('active'));
  document.getElementById('dir-' + section)?.classList.add('active');
  document.getElementById('dir-btn-' + section)?.classList.add('active');

  const add = document.getElementById('dir-add');
  if (add) add.textContent = DIR_ADD[section].label;

  if (section === 'clients')  renderLog();
  if (section === 'subs')     renderSubs();
  if (section === 'projects') renderProjects();
}

/** The one add button, pointed at whichever list is showing. */
function dirAdd() {
  DIR_ADD[dirSection]?.open();
}
