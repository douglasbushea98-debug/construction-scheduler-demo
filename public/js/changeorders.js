// ── Change orders ─────────────────────────────────────────────────
// Extra work, authorised. The assistant drafts most of these; this screen
// is for reading them back, approving them, and printing one to send.

let coList = [];
let coProjects = [];

function coMoney(cents) {
  const n = Math.trunc(Number(cents) || 0);
  const sign = n < 0 ? '-' : '';
  const abs = Math.abs(n);
  return `${sign}$${Math.floor(abs / 100).toLocaleString('en-US')}.${String(abs % 100).padStart(2, '0')}`;
}

async function openChangeOrders() {
  try {
    [coList, coProjects] = await Promise.all([
      api('GET', '/api/changeorders'),
      api('GET', '/api/projects'),
    ]);
  } catch (err) {
    toast('Could not load change orders: ' + esc(err.message), 'error');
    coList = [];
  }
  renderChangeOrders();
}

function renderChangeOrders() {
  const el = document.getElementById('co-list');
  if (!el) return;

  const filter = document.getElementById('co-project-filter');
  if (filter && filter.options.length <= 1) {
    filter.innerHTML = '<option value="all">All projects</option>'
      + coProjects.map((p) => `<option value="${esc(p.id)}">${esc(p.name)}</option>`).join('');
  }

  const want = filter?.value || 'all';
  const status = document.getElementById('co-status-filter')?.value || 'all';
  const rows = coList
    .filter((c) => want === 'all' || String(c.projectId) === want)
    .filter((c) => status === 'all' || c.status === status);

  document.getElementById('co-summary').innerHTML = coSummary(rows);

  if (!rows.length) {
    el.innerHTML = `<div class="empty-state">
      <h3>No change orders</h3>
      <div>Ask the assistant to draft one &mdash; "add a change order to 6130 for the extra wiring, $2,000".</div>
    </div>`;
    return;
  }

  el.innerHTML = rows.map((c) => {
    const items = (c.lineItems || []).map((i) => `
      <div class="co-line">
        <span>${esc(i.title)}${i.details?.length ? `<em>${esc(i.details.join(' · '))}</em>` : ''}</span>
        <span class="amt">${coMoney(i.amountCents)}</span>
      </div>`).join('');

    return `<div class="card co-card">
      <div class="co-head">
        <div>
          <div class="co-no">Change Order ${esc(c.number)}</div>
          <div class="co-proj">${esc(c.projectName || projectNameFor(c.projectId))}</div>
        </div>
        <div class="co-right">
          <span class="pill ${esc(c.status)}">${esc(c.status)}</span>
          ${c.paid ? '<span class="pill paid">paid</span>' : ''}
          <span class="co-total">${coMoney(c.totalCents)}</span>
        </div>
      </div>
      ${c.scope ? `<div class="co-scope">${esc(c.scope)}</div>` : ''}
      <div class="co-lines">${items}</div>
      <div class="co-actions">
        ${c.status === 'pending' ? `
          <button class="btn btn-sm btn-primary" onclick="setCoStatus('${esc(c.id)}','approved')">Approve</button>
          <button class="btn btn-sm" onclick="setCoStatus('${esc(c.id)}','rejected')">Reject</button>` : ''}
        ${c.status === 'approved' && !c.paid
          ? `<button class="btn btn-sm" onclick="setCoPaid('${esc(c.id)}',true)">Mark paid</button>` : ''}
        ${c.status === 'rejected'
          ? `<button class="btn btn-sm" onclick="setCoStatus('${esc(c.id)}','pending')">Reopen</button>` : ''}
        <button class="btn btn-sm" onclick="printChangeOrder('${esc(c.id)}')">Print / PDF</button>
        <button class="btn btn-sm btn-danger-ghost" onclick="deleteChangeOrder('${esc(c.id)}')">Delete</button>
      </div>
    </div>`;
  }).join('');
}

function coSummary(rows) {
  const approved = rows.filter((c) => c.status === 'approved');
  const pending = rows.filter((c) => c.status === 'pending');
  const sum = (list) => list.reduce((n, c) => n + (c.totalCents || 0), 0);

  // Approved is contract value; pending is not yet anything. Kept apart on
  // purpose - adding them would overstate what the jobs are worth.
  return `
    <div class="co-stat"><span class="n">${coMoney(sum(approved))}</span><span class="l">Approved</span></div>
    <div class="co-stat"><span class="n">${coMoney(sum(pending))}</span><span class="l">Awaiting approval</span></div>
    <div class="co-stat"><span class="n">${coMoney(sum(approved.filter((c) => !c.paid)))}</span><span class="l">Approved, unpaid</span></div>`;
}

function projectNameFor(id) {
  return coProjects.find((p) => String(p.id) === String(id))?.name || 'Unknown project';
}

async function setCoStatus(id, status) {
  try {
    await api('PATCH', '/api/changeorders/' + id, { status });
    await openChangeOrders();
  } catch (err) {
    toast('Could not update: ' + esc(err.message), 'error');
  }
}

async function setCoPaid(id, paid) {
  try {
    await api('PATCH', '/api/changeorders/' + id, { paid });
    await openChangeOrders();
  } catch (err) {
    toast('Could not update: ' + esc(err.message), 'error');
  }
}

async function deleteChangeOrder(id) {
  if (!confirm('Delete this change order? The project statement will stop counting it.')) return;
  try {
    await api('DELETE', '/api/changeorders/' + id);
    await openChangeOrders();
  } catch (err) {
    toast('Could not delete: ' + esc(err.message), 'error');
  }
}

/**
 * Open the printable document in a tab.
 *
 * Fetched rather than linked so the session token stays in a header - a
 * token in a URL ends up in history and in any log along the way.
 */
async function openPrintable(path, fallbackTitle) {
  const win = window.open('', '_blank');
  if (!win) { toast('Allow pop-ups to print.', 'error'); return; }
  win.document.write(`<p style="font-family:sans-serif;padding:24px;">Preparing ${fallbackTitle}…</p>`);

  try {
    const res = await fetch(path, { headers: { 'X-Session-Token': sessionStorage.getItem('irb_token') || '' } });
    if (!res.ok) throw new Error(await res.text() || `HTTP ${res.status}`);
    const html = await res.text();
    win.document.open();
    win.document.write(html);
    win.document.close();
  } catch (err) {
    win.close();
    toast('Could not open that document: ' + esc(err.message), 'error');
  }
}

function printChangeOrder(id) {
  openPrintable(`/api/changeorders/${id}/print`, 'the change order');
}

function printStatement(projectId) {
  openPrintable(`/api/statements/${projectId}/print`, 'the statement');
}
