// ── Invoices ──────────────────────────────────────────────────────
async function loadInvoicesData() {
  try { invoices = await api('GET', '/api/invoices'); } catch (_) {}
}

function openInvoiceModal() {
  cancelInvEdit();
  document.getElementById('invoice-modal').classList.add('open');
  document.getElementById('inv-date').value = todayStr();
  const due = new Date(); due.setDate(due.getDate() + 30);
  document.getElementById('inv-due').value = localDateStr(due);
  invTypeChanged();
  addLineItem();
}
function closeInvoiceModal() {
  document.getElementById('invoice-modal').classList.remove('open');
  cancelInvEdit();
}
function cancelInvEdit() {
  document.getElementById('inv-form').reset();
  document.getElementById('inv-edit-id').value = '';
  document.getElementById('line-items').innerHTML = '';
  document.getElementById('inv-subtotal').textContent = '$0.00';
  document.getElementById('inv-total').textContent = '$0.00';
  document.getElementById('inv-tax').value = '6';
  document.getElementById('inv-form-title').textContent = 'New Invoice';
  document.getElementById('inv-submit-btn').textContent = 'Save Invoice';
}
document.getElementById('invoice-modal')?.addEventListener('click', function(e) {
  if (e.target === this) closeInvoiceModal();
});

function invTypeChanged() {
  const type = document.getElementById('inv-type').value;
  const label = document.getElementById('inv-recip-label');
  const sel   = document.getElementById('inv-recipient');
  label.textContent = type === 'sub' ? 'Subcontractor *' : 'Client *';
  const items = type === 'sub' ? subs : clients;
  sel.innerHTML = `<option value="">— Select —</option>` +
    items.map(i => `<option value="${i.id}">${esc(i.name)}${i.company ? ' — ' + esc(i.company) : ''}</option>`).join('');
  populateInvJobs();
}

function populateInvJobs() {
  const recipId = document.getElementById('inv-recipient').value;
  const type    = document.getElementById('inv-type').value;
  const sel     = document.getElementById('inv-job');
  let filtered  = jobs;
  if (recipId && type === 'client') {
    const cl = clients.find(c => c.id === recipId);
    if (cl) filtered = jobs.filter(j => j.client.toLowerCase() === cl.name.toLowerCase());
  } else if (recipId && type === 'sub') {
    filtered = jobs.filter(j => (j.subIds || []).includes(recipId));
  }
  sel.innerHTML = `<option value="">— None —</option>` +
    filtered.map(j => `<option value="${j.id}">${esc(j.name)} — ${formatDate(j.date)}</option>`).join('');
}

// Line items
let lineItemCounter = 0;
function addLineItem(desc = '', qty = 1, price = 0) {
  const id = lineItemCounter++;
  const row = document.createElement('div');
  row.className = 'li-row';
  row.id = `li-${id}`;
  row.innerHTML = `
    <input type="text" placeholder="Description" value="${esc(desc)}" data-field="desc" />
    <input type="number" min="0" step="1" value="${qty}" data-field="qty" oninput="calcInvTotal()" style="text-align:center;" />
    <input type="number" min="0" step="0.01" value="${price}" data-field="price" oninput="calcInvTotal()" />
    <div class="li-amt-val" data-field="amt">$${(qty * price).toFixed(2)}</div>
    <button type="button" class="li-del-btn" onclick="removeLI('li-${id}')">&times;</button>
  `;
  document.getElementById('line-items').appendChild(row);
  calcInvTotal();
}

function removeLI(id) {
  document.getElementById(id)?.remove();
  calcInvTotal();
}

function getLineItems() {
  const rows = document.querySelectorAll('#line-items .li-row');
  return Array.from(rows).map(r => {
    const desc  = r.querySelector('[data-field="desc"]').value.trim();
    const qty   = parseFloat(r.querySelector('[data-field="qty"]').value) || 0;
    const price = parseFloat(r.querySelector('[data-field="price"]').value) || 0;
    return { description: desc, qty, unitPrice: price, amount: qty * price };
  }).filter(li => li.description || li.amount > 0);
}

function calcInvTotal() {
  const rows = document.querySelectorAll('#line-items .li-row');
  let subtotal = 0;
  rows.forEach(r => {
    const qty   = parseFloat(r.querySelector('[data-field="qty"]').value) || 0;
    const price = parseFloat(r.querySelector('[data-field="price"]').value) || 0;
    const amt   = qty * price;
    r.querySelector('[data-field="amt"]').textContent = '$' + amt.toFixed(2);
    subtotal += amt;
  });
  const taxPct = parseFloat(document.getElementById('inv-tax').value) || 0;
  const total  = subtotal * (1 + taxPct / 100);
  document.getElementById('inv-subtotal').textContent = '$' + subtotal.toFixed(2);
  document.getElementById('inv-total').textContent    = '$' + total.toFixed(2);
}

async function saveInvoice(e) {
  e.preventDefault();
  const editId = document.getElementById('inv-edit-id').value;
  const type   = document.getElementById('inv-type').value;
  const recipId = document.getElementById('inv-recipient').value;
  const items  = type === 'sub' ? subs : clients;
  const recip  = items.find(i => i.id === recipId);
  const jobId  = document.getElementById('inv-job').value;
  const job    = jobId ? jobs.find(j => j.id === jobId) : null;
  const lineItems = getLineItems();
  const subtotal  = lineItems.reduce((s, li) => s + li.amount, 0);
  const taxPct    = parseFloat(document.getElementById('inv-tax').value) || 0;

  const payload = {
    type,
    recipientId: recipId,
    recipientName: recip ? recip.name : '',
    jobId: jobId || null,
    jobName: job ? job.name : '',
    date: document.getElementById('inv-date').value,
    dueDate: document.getElementById('inv-due').value,
    lineItems,
    subtotal,
    tax: taxPct,
    total: subtotal * (1 + taxPct / 100),
    status: document.getElementById('inv-status').value,
    notes: document.getElementById('inv-notes').value.trim(),
  };

  try {
    let result;
    if (editId) {
      result = await api('PUT', `/api/invoices/${editId}`, payload);
      invoices = invoices.map(i => i.id === editId ? result : i);
    } else {
      result = await api('POST', '/api/invoices', payload);
      invoices.push(result);
    }
    closeInvoiceModal();
    renderInvoices();
    toast(editId ? 'Invoice updated' : `${result.invoiceNumber} created`);
  } catch (err) { toast('Error: ' + err.message, 'error'); }
}

function editInvoice(id) {
  const inv = invoices.find(i => i.id === id);
  if (!inv) return;
  document.getElementById('inv-edit-id').value = inv.id;
  document.getElementById('inv-type').value    = inv.type || 'client';
  invTypeChanged();
  document.getElementById('inv-recipient').value = inv.recipientId || '';
  populateInvJobs();
  document.getElementById('inv-job').value     = inv.jobId || '';
  document.getElementById('inv-status').value  = inv.status || 'draft';
  document.getElementById('inv-date').value    = inv.date || '';
  document.getElementById('inv-due').value     = inv.dueDate || '';
  document.getElementById('inv-tax').value     = inv.tax || 0;
  document.getElementById('inv-notes').value   = inv.notes || '';
  document.getElementById('line-items').innerHTML = '';
  (inv.lineItems || []).forEach(li => addLineItem(li.description, li.qty, li.unitPrice));
  if (!inv.lineItems?.length) addLineItem();
  calcInvTotal();
  document.getElementById('inv-form-title').textContent = `Edit ${inv.invoiceNumber || 'Invoice'}`;
  document.getElementById('inv-submit-btn').textContent = 'Update Invoice';
  document.getElementById('invoice-modal').classList.add('open');
}

async function deleteInvoice(id) {
  if (!confirm('Delete this invoice?')) return;
  await api('DELETE', `/api/invoices/${id}`);
  invoices = invoices.filter(i => i.id !== id);
  renderInvoices();
  toast('Invoice deleted');
}

async function markSubInvoicePaid(id) {
  try {
    await api('PUT', `/api/invoices/${id}`, { status: 'paid' });
    const inv = invoices.find(i => i.id === id);
    if (inv) inv.status = 'paid';
    renderInvoices();
    toast('Sub invoice marked as paid', 'success');
  } catch (_) { toast('Error saving', 'error'); }
}

function renderInvoices() {
  const typeF   = document.getElementById('inv-type-filter')?.value || 'all';
  const statusF = document.getElementById('inv-status-filter')?.value || 'all';

  let list = [...invoices];
  if (typeF !== 'all')   list = list.filter(i => i.type === typeF);
  if (statusF !== 'all') list = list.filter(i => i.status === statusF);
  list.sort((a, b) => (b.date || '').localeCompare(a.date || ''));

  // Summary
  const totalOwed   = invoices.filter(i => i.type === 'client' && (i.status === 'sent' || i.status === 'overdue')).reduce((s, i) => s + (i.total || 0), 0);
  const totalPaid   = invoices.filter(i => i.type === 'client' && (i.status === 'paid' || i.status === 'collected')).reduce((s, i) => s + (i.total || 0), 0);
  const totalSubOwed= invoices.filter(i => i.type === 'sub' && i.status !== 'paid').reduce((s, i) => s + (i.total || 0), 0);
  const totalSubPaid= invoices.filter(i => i.type === 'sub' && i.status === 'paid').reduce((s, i) => s + (i.total || 0), 0);

  document.getElementById('inv-summary').innerHTML = `
    <div class="inv-sum-wrap"><div class="inv-sum-lbl">Unrealized Revenue</div><div class="inv-sum-card"><div class="num">$${totalOwed.toFixed(0)}</div></div></div>
    <div class="inv-sum-wrap"><div class="inv-sum-lbl">Collected</div><div class="inv-sum-card"><div class="num" style="color:var(--success)">$${totalPaid.toFixed(0)}</div></div></div>
    <div class="inv-sum-wrap"><div class="inv-sum-lbl">Sub Costs</div><div class="inv-sum-card"><div class="num" style="color:var(--primary)">$${totalSubOwed.toFixed(0)}</div></div></div>
    <div class="inv-sum-wrap"><div class="inv-sum-lbl">Paid to Subs</div><div class="inv-sum-card"><div class="num" style="color:var(--muted)">$${totalSubPaid.toFixed(0)}</div></div></div>
  `;

  const el = document.getElementById('invoice-list');
  if (!list.length) {
    el.innerHTML = `<div class="empty-state"><div class="icon" style="font-size:1.2rem;color:var(--muted);">&#8212;</div><p>No invoices yet — click + New Invoice above.</p></div>`;
    return;
  }

  const badgeCls = { draft:'badge-draft', sent:'badge-sent', paid:'badge-paid', overdue:'badge-overdue', collected:'badge-collected' };
  const badgeLbl = { draft:'Draft', sent:'Sent', paid:'Paid', overdue:'⚠ Overdue', collected:'Collected' };

  el.innerHTML = list.map(inv => {
    // Grace period countdown — client invoices use downloadedDate, sub invoices use sentDate
    let graceHtml = '';
    const today2 = new Date(); today2.setHours(0,0,0,0);
    if (inv.type === 'sub' && inv.status === 'sent' && inv.sentDate) {
      const sd = new Date(inv.sentDate); sd.setHours(0,0,0,0);
      const daysUsed = Math.floor((today2 - sd) / 86400000);
      const daysLeft = 7 - daysUsed;
      if (daysLeft > 0) {
        graceHtml = `<span style="font-size:0.72rem;color:#d97706;font-weight:600;">⏱ Pay within ${daysLeft}d</span>`;
      } else {
        graceHtml = `<span style="font-size:0.72rem;color:#b91c1c;font-weight:600;">⚠ Payment overdue by ${Math.abs(daysLeft)}d</span>`;
      }
    } else if (inv.downloadedDate && inv.status !== 'paid' && inv.status !== 'collected' && inv.status !== 'overdue') {
      const dl = new Date(inv.downloadedDate); dl.setHours(0,0,0,0);
      const daysUsed = Math.floor((today2 - dl) / 86400000);
      const daysLeft = 7 - daysUsed;
      if (daysLeft > 0) {
        graceHtml = `<span style="font-size:0.72rem;color:#d97706;font-weight:600;">⏱ ${daysLeft}d grace remaining</span>`;
      }
    }
    const dlDate = inv.downloadedDate ? ` &middot; Downloaded ${formatDate(inv.downloadedDate)}` : '';
    const markPaidBtn = (inv.type === 'sub' && inv.status === 'sent')
      ? `<button class="btn btn-ghost btn-sm" style="color:#15803d;border-color:#15803d;" onclick="markSubInvoicePaid('${inv.id}')">Mark Paid</button>`
      : '';
    return `
    <div class="inv-card ${inv.type === 'sub' ? 'sub-inv' : ''} ${inv.status === 'overdue' ? 'overdue-card' : ''}">
      <div class="inv-card-info">
        <div class="inv-card-num">${esc(inv.invoiceNumber || '')} <span class="badge ${badgeCls[inv.status] || 'badge-draft'}">${badgeLbl[inv.status] || inv.status}</span> ${graceHtml}</div>
        <div class="inv-card-recip">${inv.type === 'sub' ? 'Sub: ' : 'Client: '}${esc(inv.recipientName || 'Unknown')}</div>
        <div class="inv-card-meta">
          ${inv.date ? formatDate(inv.date) : ''}
          ${inv.jobName ? ` &middot; ${esc(inv.jobName)}` : ''}
          ${inv.dueDate ? ` &middot; Due ${formatDate(inv.dueDate)}` : ''}
          ${dlDate}
        </div>
      </div>
      <div style="display:flex;align-items:center;gap:8px;">
        <span class="inv-card-total">$${(inv.total || 0).toFixed(2)}</span>
        ${markPaidBtn}
        <button class="btn btn-ghost btn-sm" onclick="editInvoice('${inv.id}')">Edit</button>
        <button class="btn btn-danger btn-sm" onclick="deleteInvoice('${inv.id}')">Del</button>
      </div>
    </div>`;
  }).join('');
}

