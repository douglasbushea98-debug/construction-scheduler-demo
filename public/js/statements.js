// ── Statements ────────────────────────────────────────────────────
// The running project statement — what Matt calls the invoice. One per job,
// reissued as things get paid, so this is a list of jobs with a live balance
// rather than a pile of documents.

let stmtList = [];

function stmtMoney(cents) {
  if (cents === null || cents === undefined) return '—';
  const n = Math.trunc(cents);
  const neg = n < 0;
  const abs = Math.abs(n);
  return `${neg ? '-' : ''}$${Math.floor(abs / 100).toLocaleString('en-US')}.${String(abs % 100).padStart(2, '0')}`;
}

async function openStatements() {
  try {
    stmtList = await api('GET', '/api/statements');
  } catch (err) {
    toast('Could not load statements: ' + esc(err.message), 'error');
    stmtList = [];
  }
  renderStatements();
}

function renderStatements() {
  const el = document.getElementById('stmt-list');
  if (!el) return;

  if (!stmtList.length) {
    el.innerHTML = `<div class="empty-state">
      <h3>No statements yet</h3>
      <div>Ask the assistant &mdash; "make the invoice for 13850" &mdash; and confirm the draft.
        It will appear here.</div>
    </div>`;
    document.getElementById('stmt-summary').innerHTML = '';
    return;
  }

  const owed = stmtList.reduce((n, s) => n + s.balanceDueCents, 0);
  const billed = stmtList.reduce((n, s) => n + s.totalCents, 0);
  const paid = stmtList.reduce((n, s) => n + s.totalPaidCents, 0);

  // Billed and paid are shown side by side, never subtracted into one number
  // upstream of the balance - each answers a different question.
  document.getElementById('stmt-summary').innerHTML = `
    <div class="co-stat"><span class="n">${stmtMoney(owed)}</span><span class="l">Balance due</span></div>
    <div class="co-stat"><span class="n">${stmtMoney(billed)}</span><span class="l">Total project cost</span></div>
    <div class="co-stat"><span class="n">${stmtMoney(paid)}</span><span class="l">Paid to date</span></div>`;

  el.innerHTML = stmtList
    .slice()
    .sort((a, b) => b.balanceDueCents - a.balanceDueCents)
    .map((s) => `
      <div class="card stmt-card">
        <div class="stmt-head">
          <div>
            <div class="stmt-proj">${esc(s.projectName)}</div>
            <div class="stmt-sub">${esc(s.clientName || '—')} &middot; updated ${esc(String(s.updatedAt || '').slice(0, 10))}</div>
          </div>
          <div class="stmt-balance">
            <span class="v">${stmtMoney(s.balanceDueCents)}</span>
            <span class="l">balance due</span>
          </div>
        </div>
        <div class="stmt-blocks">
          <div><span class="l">Original scope</span><span class="v">${stmtMoney(s.originalScopeCents)}</span></div>
          <div><span class="l">Change orders (${s.changeOrders.length})</span><span class="v">${stmtMoney(s.changeOrdersCents)}</span></div>
          <div><span class="l">Materials (${s.materials.length})</span><span class="v">${stmtMoney(s.materialsCents)}</span></div>
          <div class="tot"><span class="l">Total</span><span class="v">${stmtMoney(s.totalCents)}</span></div>
          <div><span class="l">Paid</span><span class="v">${stmtMoney(-s.totalPaidCents)}</span></div>
        </div>
        <div class="co-actions">
          <button class="btn btn-sm btn-primary" onclick="printStatement('${esc(s.projectId)}')">Print / PDF</button>
          <button class="btn btn-sm" onclick="refreshStatement('${esc(s.projectId)}')">Update figures</button>
          <button class="btn btn-sm btn-danger-ghost" onclick="deleteStatement('${esc(s.projectId)}')">Delete</button>
        </div>
      </div>`).join('');
}

/**
 * Rebuild from current records. A statement is a living document — new
 * receipts and newly approved change orders belong on it, so this re-reads
 * them rather than making a second statement.
 */
async function refreshStatement(projectId) {
  const existing = stmtList.find((s) => String(s.projectId) === String(projectId));
  try {
    await api('POST', '/api/statements', {
      projectId,
      originalScopeCents: existing?.originalScopeCents,
      originalPaidCents: existing?.originalPaidCents,
      originalScope: existing?.originalScope,
    });
    await openStatements();
    toast('Updated from current records.', 'success');
  } catch (err) {
    toast('Could not update: ' + esc(err.message), 'error');
  }
}

async function deleteStatement(projectId) {
  if (!confirm('Delete this statement? The change orders and receipts behind it stay.')) return;
  try {
    await api('DELETE', '/api/statements/' + projectId);
    await openStatements();
  } catch (err) {
    toast('Could not delete: ' + esc(err.message), 'error');
  }
}
