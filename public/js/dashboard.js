// ── Dashboard ─────────────────────────────────────────────────────
// What am I owed, what is waiting on me, and which jobs are in trouble.
// Everything on this screen is a link to the place you fix it.

let dashData = null;

function dashMoney(cents, { sign = false } = {}) {
  if (cents === null || cents === undefined) return '—';
  const n = Math.trunc(cents);
  const neg = n < 0;
  const abs = Math.abs(n);
  const body = `$${Math.floor(abs / 100).toLocaleString('en-US')}.${String(abs % 100).padStart(2, '0')}`;
  if (neg) return `-${body}`;
  return sign ? `+${body}` : body;
}

async function openDashboard() {
  const el = document.getElementById('dash-content');
  if (el && !dashData) el.innerHTML = '<div class="dash-loading">Loading…</div>';
  try {
    dashData = await api('GET', '/api/dashboard');
  } catch (err) {
    if (el) el.innerHTML = `<div class="dash-loading">Could not load: ${esc(err.message)}</div>`;
    return;
  }
  renderDashboard();
}

function renderDashboard() {
  const el = document.getElementById('dash-content');
  if (!el || !dashData) return;
  const d = dashData;
  const h = d.headline;

  el.innerHTML = `
    ${dashHeadline(h)}
    ${dashTodo(d)}
    ${dashProjects(d.projects)}`;
}

/** The four figures worth knowing. Owed and received stay apart: one is what
 *  clients have not paid, the other is what actually landed in the bank. */
function dashHeadline(h) {
  const owedNote = h.projectsWithoutStatement
    ? `${h.owedFromProjects} of ${h.owedFromProjects + h.projectsWithoutStatement} active jobs billed`
    : `across ${h.owedFromProjects} job${h.owedFromProjects === 1 ? '' : 's'}`;

  return `<div class="dash-headline">
    <div class="dash-kpi primary">
      <div class="k">Owed to you</div>
      <div class="v">${dashMoney(h.owedCents)}</div>
      <div class="s">${esc(owedNote)}</div>
    </div>
    <div class="dash-kpi">
      <div class="k">Awaiting approval</div>
      <div class="v">${dashMoney(h.pendingChangeOrderCents)}</div>
      <div class="s">${h.pendingChangeOrderCount} change order${h.pendingChangeOrderCount === 1 ? '' : 's'}</div>
    </div>
    <div class="dash-kpi">
      <div class="k">Approved extras</div>
      <div class="v">${dashMoney(h.approvedChangeOrderCents)}</div>
      <div class="s">added to contract value</div>
    </div>
    <div class="dash-kpi">
      <div class="k">Active jobs</div>
      <div class="v">${h.activeProjects}</div>
      <div class="s">${h.totalProjects} in total</div>
    </div>
  </div>`;
}

/** Only what actually needs a decision. An empty column is a good sign and
 *  says so, rather than sitting there blank. */
function dashTodo(d) {
  const pending = d.pendingChangeOrders.length
    ? d.pendingChangeOrders.map((c) => `
        <button class="dash-item" onclick="showTab('changeorders')">
          <span class="t">Change Order ${esc(c.number)}${c.scope ? ` &middot; ${esc(c.scope)}` : ''}</span>
          <span class="sub">${esc(c.projectName)}</span>
          <span class="amt">${dashMoney(c.totalCents)}</span>
        </button>`).join('')
    : '<div class="dash-clear">Nothing waiting on a signature.</div>';

  const over = d.overBudget.length
    ? d.overBudget.map((p) => `
        <button class="dash-item warn" onclick="showTab('projects')">
          <span class="t">${esc(p.name)}</span>
          <span class="sub">${dashMoney(p.spentCents)} spent against ${dashMoney(p.budgetCents)}</span>
          <span class="amt">${dashMoney(p.overByCents)} over</span>
        </button>`).join('')
    : '<div class="dash-clear">Every job is inside its budget.</div>';

  const a = d.attention;
  const books = a.uncategorisedCount
    ? `<button class="dash-item" onclick="showTab('expenses')">
         <span class="t">${a.uncategorisedCount} transaction${a.uncategorisedCount === 1 ? '' : 's'} to categorise</span>
         <span class="sub">${dashMoney(a.uncategorisedSpendCents)} of spend not yet filed</span>
         <span class="amt">Review</span>
       </button>`
    : '<div class="dash-clear">Every bank line is categorised.</div>';

  const untagged = a.untaggedCount
    ? `<button class="dash-item" onclick="showTab('expenses')">
         <span class="t">${a.untaggedCount} not tagged to a job</span>
         <span class="sub">Untagged spend never reaches a statement</span>
         <span class="amt">Tag</span>
       </button>`
    : '';

  return `<div class="dash-cols">
    <div class="dash-col">
      <h3>Waiting on a client</h3>
      ${pending}
    </div>
    <div class="dash-col">
      <h3>Waiting on you</h3>
      ${books}${untagged}
    </div>
    <div class="dash-col">
      <h3>Over budget</h3>
      ${over}
    </div>
  </div>`;
}

function dashProjects(projects) {
  if (!projects.length) {
    return `<div class="dash-panel">
      <h3>Jobs</h3>
      <div class="dash-clear">No projects yet. Ask the assistant to start one.</div>
    </div>`;
  }

  const rows = projects.map((p) => {
    const budget = p.budgetCents
      ? `<div class="dash-bar"><span style="width:${Math.min(100, p.budgetUsedPercent || 0)}%" class="${p.overBudget ? 'over' : ''}"></span></div>
         <div class="dash-bar-note">${p.budgetUsedPercent ?? 0}% of ${dashMoney(p.budgetCents)}</div>`
      : '<div class="dash-bar-note">No budget set</div>';

    return `<tr>
      <td>
        <div class="dash-proj">${esc(p.name)}</div>
        <div class="dash-sub">${esc(p.client || '—')}${p.status !== 'active' ? ` &middot; ${esc(p.status)}` : ''}</div>
      </td>
      <td class="num">${dashMoney(p.receivedCents)}</td>
      <td class="num">${dashMoney(Math.abs(p.spentCents))}</td>
      <td class="num">${p.approvedChangeOrderCents ? dashMoney(p.approvedChangeOrderCents) : '—'}${
        p.pendingChangeOrders ? `<span class="dash-flag">${p.pendingChangeOrders} pending</span>` : ''}</td>
      <td class="num strong">${p.hasStatement ? dashMoney(p.balanceDueCents) : '<span class="dash-none">not billed</span>'}</td>
      <td class="bar">${budget}</td>
      <td class="act">
        <button class="btn btn-sm" onclick="printStatement('${esc(p.id)}')">Statement</button>
      </td>
    </tr>`;
  }).join('');

  return `<div class="dash-panel">
    <h3>Jobs</h3>
    <div class="dash-table-wrap">
      <table class="dash-table">
        <thead><tr>
          <th>Project</th>
          <th class="num">Received</th>
          <th class="num">Spent</th>
          <th class="num">Change orders</th>
          <th class="num">Balance due</th>
          <th>Budget</th>
          <th></th>
        </tr></thead>
        <tbody>${rows}</tbody>
      </table>
    </div>
    <div class="dash-foot">
      Received and spent come straight from the bank. Balance due comes from the
      project statement, which counts approved change orders and receipts.
    </div>
  </div>`;
}
