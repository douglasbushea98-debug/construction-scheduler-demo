// ── Quotes ────────────────────────────────────────────────────────
async function loadQuotesData() {
  try { quotes = await api('GET', '/api/quotes'); } catch (_) {}
}

function openQuoteModal() {
  cancelQuoteEdit();
  // Populate job and sub dropdowns
  document.getElementById('q-job').innerHTML = `<option value="">— Select Job —</option>` +
    jobs.map(j => `<option value="${j.id}">${esc(j.name)} — ${esc(j.client)}</option>`).join('');
  document.getElementById('q-sub').innerHTML = `<option value="">— Select Sub —</option>` +
    subs.map(s => `<option value="${s.id}">${esc(s.name)}${s.trade ? ' (' + esc(s.trade) + ')' : ''}</option>`).join('');
  document.getElementById('quote-modal').classList.add('open');
}

function closeQuoteModal() {
  document.getElementById('quote-modal').classList.remove('open');
  cancelQuoteEdit();
  window._pendingQuoteFile = null;
}

function cancelQuoteEdit() {
  document.getElementById('quote-form').reset();
  document.getElementById('q-edit-id').value = '';
  document.getElementById('quote-form-title').textContent = 'New Quote';
  document.getElementById('quote-submit-btn').textContent = 'Save Quote';
}

document.getElementById('quote-modal')?.addEventListener('click', function(e) {
  if (e.target === this) closeQuoteModal();
});

// Auto-fill trade when sub is selected
document.getElementById('q-sub')?.addEventListener('change', function() {
  const sub = subs.find(s => s.id === this.value);
  if (sub?.trade) document.getElementById('q-trade').value = sub.trade;
});

async function saveQuote(e) {
  e.preventDefault();
  const editId = document.getElementById('q-edit-id').value;
  const subId  = document.getElementById('q-sub').value;
  const sub    = subs.find(s => s.id === subId);
  const jobId  = document.getElementById('q-job').value;
  const job    = jobs.find(j => j.id === jobId);

  const payload = {
    jobId,
    jobName:  job?.name || '',
    subId,
    subName:  sub?.name || '',
    trade:    document.getElementById('q-trade').value.trim(),
    amount:   parseFloat(document.getElementById('q-amount').value) || 0,
    scope:    document.getElementById('q-scope').value.trim(),
    validUntil: document.getElementById('q-valid').value,
    status:   document.getElementById('q-status').value,
    notes:    document.getElementById('q-notes').value.trim(),
  };

  try {
    let result;
    if (editId) {
      result = await api('PUT', `/api/quotes/${editId}`, payload);
      quotes = quotes.map(q => q.id === editId ? result : q);
    } else {
      result = await api('POST', '/api/quotes', payload);
      quotes.push(result);
    }
    closeQuoteModal();
    renderQuotes();
    toast(editId ? 'Quote updated' : 'Quote added');
  } catch (err) { toast('Error: ' + err.message, 'error'); }
}

function editQuote(id) {
  const q = quotes.find(x => x.id === id);
  if (!q) return;
  openQuoteModal();
  document.getElementById('q-edit-id').value = q.id;
  document.getElementById('q-job').value     = q.jobId || '';
  document.getElementById('q-sub').value     = q.subId || '';
  document.getElementById('q-trade').value   = q.trade || '';
  document.getElementById('q-amount').value  = q.amount || '';
  document.getElementById('q-scope').value   = q.scope || '';
  document.getElementById('q-valid').value   = q.validUntil || '';
  document.getElementById('q-status').value  = q.status || 'pending';
  document.getElementById('q-notes').value   = q.notes || '';
  document.getElementById('quote-form-title').textContent = 'Edit Quote';
  document.getElementById('quote-submit-btn').textContent = 'Update Quote';
  const fileInfo = document.getElementById('q-file-info');
  if (q.attachment) {
    fileInfo.innerHTML = `Current: <a class="file-link" href="/api/uploads/${esc(q.attachment.fileId)}" target="_blank">${esc(q.attachment.filename)}</a> — upload new to replace`;
  } else {
    fileInfo.innerHTML = '';
  }
}

async function deleteQuote(id) {
  if (!confirm('Delete this quote?')) return;
  await api('DELETE', `/api/quotes/${id}`);
  quotes = quotes.filter(q => q.id !== id);
  renderQuotes();
  toast('Quote deleted');
}

async function acceptQuote(id) {
  const q = quotes.find(x => x.id === id);
  if (!q) return;
  // Reject other quotes for the same job+trade
  const trade = q.trade;
  for (const other of quotes.filter(x => x.jobId === q.jobId && x.trade === trade && x.id !== id && x.status !== 'rejected')) {
    await api('PUT', `/api/quotes/${other.id}`, { status: 'rejected' });
    other.status = 'rejected';
  }
  await api('PUT', `/api/quotes/${id}`, { status: 'accepted' });
  q.status = 'accepted';
  renderQuotes();
  toast('Quote accepted — others for this trade rejected');
}

function populateCompareDropdowns() {
  const opts = `<option value="">-- Select --</option>` +
    quotes.map(q => {
      const label = `${q.subName || 'Unnamed'}${q.amount ? ' — $' + q.amount.toLocaleString() : ''}${q.jobName ? ' (' + q.jobName + ')' : ''}`;
      return `<option value="${q.id}">${esc(label)}</option>`;
    }).join('');
  const a = document.getElementById('compare-a');
  const b = document.getElementById('compare-b');
  if (a) { const cv = a.value; a.innerHTML = opts; a.value = cv; }
  if (b) { const cv = b.value; b.innerHTML = opts; b.value = cv; }
}

function renderManualCompare() {
  const aId = document.getElementById('compare-a')?.value;
  const bId = document.getElementById('compare-b')?.value;
  const el  = document.getElementById('manual-compare');

  if (!aId || !bId) { el.innerHTML = ''; return; }
  if (aId === bId) { el.innerHTML = `<div style="color:var(--muted);text-align:center;padding:12px;">Select two different quotes.</div>`; return; }

  const a = quotes.find(q => q.id === aId);
  const b = quotes.find(q => q.id === bId);
  if (!a || !b) { el.innerHTML = ''; return; }

  const aFile = a.attachment ? `/api/uploads/${a.attachment.fileId}` : '';
  const bFile = b.attachment ? `/api/uploads/${b.attachment.fileId}` : '';
  const diff  = (a.amount || 0) - (b.amount || 0);
  const aWins = a.amount && b.amount && a.amount <= b.amount;
  const bWins = a.amount && b.amount && b.amount < a.amount;

  el.innerHTML = `
    <table class="rate-table" style="table-layout:fixed;">
      <tr><th style="width:30%;"></th><th style="width:35%;">Quote A</th><th style="width:35%;">Quote B</th></tr>
      <tr>
        <td style="font-weight:600;">Sub / Vendor</td>
        <td><strong>${esc(a.subName || 'Unnamed')}</strong>${a.trade ? `<div style="font-size:0.75rem;color:var(--primary);">${esc(a.trade)}</div>` : ''}</td>
        <td><strong>${esc(b.subName || 'Unnamed')}</strong>${b.trade ? `<div style="font-size:0.75rem;color:var(--primary);">${esc(b.trade)}</div>` : ''}</td>
      </tr>
      <tr>
        <td style="font-weight:600;">Amount</td>
        <td style="font-weight:800;font-size:1.05rem;${aWins ? 'color:var(--success);' : ''}">
          ${a.amount ? '$' + a.amount.toLocaleString(undefined,{minimumFractionDigits:2}) : '—'}
          ${aWins ? '<div style="font-size:0.65rem;font-weight:700;color:var(--success);text-transform:uppercase;">Lower</div>' : ''}
        </td>
        <td style="font-weight:800;font-size:1.05rem;${bWins ? 'color:var(--success);' : ''}">
          ${b.amount ? '$' + b.amount.toLocaleString(undefined,{minimumFractionDigits:2}) : '—'}
          ${bWins ? '<div style="font-size:0.65rem;font-weight:700;color:var(--success);text-transform:uppercase;">Lower</div>' : ''}
        </td>
      </tr>
      ${a.amount && b.amount ? `<tr>
        <td style="font-weight:600;">Difference</td>
        <td colspan="2" style="text-align:center;font-weight:700;color:${diff === 0 ? 'var(--muted)' : 'var(--success)'};">
          ${diff === 0 ? 'Same price' : 'You save $' + Math.abs(diff).toLocaleString(undefined,{minimumFractionDigits:2}) + ' with Quote ' + (diff <= 0 ? 'A' : 'B')}
        </td>
      </tr>` : ''}
      <tr>
        <td style="font-weight:600;">Job</td>
        <td>${a.jobName ? esc(a.jobName) : '—'}</td>
        <td>${b.jobName ? esc(b.jobName) : '—'}</td>
      </tr>
      <tr>
        <td style="font-weight:600;">Labor</td>
        <td>${a.laborCost ? '$' + a.laborCost.toLocaleString(undefined,{minimumFractionDigits:2}) : '—'}</td>
        <td>${b.laborCost ? '$' + b.laborCost.toLocaleString(undefined,{minimumFractionDigits:2}) : '—'}</td>
      </tr>
      <tr>
        <td style="font-weight:600;">Materials</td>
        <td>${a.materialCost ? '$' + a.materialCost.toLocaleString(undefined,{minimumFractionDigits:2}) : '—'}</td>
        <td>${b.materialCost ? '$' + b.materialCost.toLocaleString(undefined,{minimumFractionDigits:2}) : '—'}</td>
      </tr>
      ${(a.lineItems?.length || b.lineItems?.length) ? `<tr>
        <td style="font-weight:600;">Line Items</td>
        <td style="font-size:0.78rem;">${(a.lineItems||[]).map(li => `${esc(li.description)}: $${li.amount}`).join('<br>') || '—'}</td>
        <td style="font-size:0.78rem;">${(b.lineItems||[]).map(li => `${esc(li.description)}: $${li.amount}`).join('<br>') || '—'}</td>
      </tr>` : ''}
      <tr>
        <td style="font-weight:600;">Scope</td>
        <td style="font-size:0.82rem;">${a.scope ? esc(a.scope) : '—'}</td>
        <td style="font-size:0.82rem;">${b.scope ? esc(b.scope) : '—'}</td>
      </tr>
      <tr>
        <td style="font-weight:600;">Notes</td>
        <td style="font-size:0.82rem;">${a.notes ? esc(a.notes) : '—'}</td>
        <td style="font-size:0.82rem;">${b.notes ? esc(b.notes) : '—'}</td>
      </tr>
      <tr>
        <td style="font-weight:600;">Document</td>
        <td>${aFile ? `<a class="file-link" href="${aFile}" target="_blank">View Document</a>` : '—'}</td>
        <td>${bFile ? `<a class="file-link" href="${bFile}" target="_blank">View Document</a>` : '—'}</td>
      </tr>
      <tr>
        <td style="font-weight:600;">Status</td>
        <td><span class="badge ${a.status === 'accepted' ? 'badge-paid' : a.status === 'rejected' ? 'badge-declined' : 'badge-draft'}">${a.status || 'pending'}</span></td>
        <td><span class="badge ${b.status === 'accepted' ? 'badge-paid' : b.status === 'rejected' ? 'badge-declined' : 'badge-draft'}">${b.status || 'pending'}</span></td>
      </tr>
    </table>`;

  // Auto-trigger AI comparison if both quotes have amounts
  const recEl = document.getElementById('ai-recommendation');
  if (a.amount && b.amount) {
    recEl.innerHTML = `<div style="text-align:center;padding:8px;"><button class="btn btn-primary" onclick="aiCompareQuotes('${a.id}','${b.id}')">Analyze — Which is the Better Quote?</button></div>`;
  } else {
    recEl.innerHTML = `<div style="color:var(--muted);text-align:center;padding:8px;font-size:0.85rem;">Click "Read" on quotes without amounts to extract data, then compare.</div>`;
  }
}

async function rereadQuote(id) {
  const q = quotes.find(x => x.id === id);
  if (!q || !q.attachment) { toast('No document to read', 'error'); return; }

  toast('Reading quote with AI...');
  try {
    const extracted = await api('POST', '/api/quotes/read-document', { fileId: q.attachment.fileId, filename: q.attachment.filename });
    const update = {
      subName: extracted.vendorName || q.subName,
      amount: extracted.total || 0,
      laborCost: extracted.laborCost || 0,
      materialCost: extracted.materialCost || 0,
      lineItems: extracted.lineItems || [],
      scope: extracted.scope || '',
      notes: extracted.notes || '',
      validUntil: extracted.validUntil || '',
    };
    const updated = await api('PUT', `/api/quotes/${id}`, update);
    quotes = quotes.map(x => x.id === id ? updated : x);
    renderQuotes();
    renderManualCompare();
    toast(`Read: ${extracted.vendorName || 'Unknown'} — $${(extracted.total || 0).toLocaleString()}`, 'success');
  } catch (err) {
    toast('Failed to read: ' + err.message, 'error');
  }
}

async function readAllUnreadQuotes() {
  const unread = quotes.filter(q => q.attachment && !q.amount);
  if (!unread.length) { toast('No unread quotes to process'); return; }
  toast(`Reading ${unread.length} quote(s)...`);
  for (const q of unread) {
    await rereadQuote(q.id);
  }
  toast('All quotes read', 'success');
}

async function aiCompareQuotes(idA, idB) {
  const el = document.getElementById('ai-recommendation');
  el.innerHTML = `<div class="analysis-card" style="text-align:center;padding:20px;color:var(--muted);">Analyzing quotes...</div>`;
  try {
    const result = await api('POST', '/api/quotes/compare', { quoteIds: [idA, idB] });
    el.innerHTML = `<div class="analysis-card">
      <div class="analysis-trade-title">AI Recommendation</div>
      <div style="font-size:0.9rem;line-height:1.7;white-space:pre-wrap;">${esc(result.analysis)}</div>
    </div>`;
  } catch (err) {
    el.innerHTML = `<div class="analysis-card" style="color:var(--danger);">Analysis failed: ${esc(err.message)}</div>`;
  }
}

async function renderQuotes() {
  // Populate job filter
  const jobSel = document.getElementById('quote-job-select');
  if (jobSel) {
    const cur = jobSel.value;
    jobSel.innerHTML = `<option value="">All Jobs</option>` +
      jobs.map(j => `<option value="${j.id}">${esc(j.name)} — ${esc(j.client)}</option>`).join('');
    jobSel.value = cur;
  }

  const selectedJob = document.getElementById('quote-job-select')?.value || '';
  const search = (document.getElementById('quote-search')?.value || '').toLowerCase();
  let filtered = [...quotes];
  if (selectedJob) filtered = filtered.filter(q => q.jobId === selectedJob);
  if (search) filtered = filtered.filter(q =>
    (q.subName || '').toLowerCase().includes(search) ||
    (q.jobName || '').toLowerCase().includes(search) ||
    (q.trade || '').toLowerCase().includes(search) ||
    (q.notes || '').toLowerCase().includes(search)
  );
  filtered.sort((a, b) => (b.created || '').localeCompare(a.created || ''));

  const statusCls = { pending: 'badge-draft', accepted: 'badge-paid', rejected: 'badge-declined' };
  const statusLbl = { pending: 'Pending', accepted: 'Accepted', rejected: 'Rejected' };

  // Side-by-side comparison (quotes with amounts)
  const compareEl = document.getElementById('quote-compare');
  const withAmounts = filtered.filter(q => q.amount > 0);

  if (withAmounts.length >= 2) {
    const sorted = [...withAmounts].sort((a, b) => a.amount - b.amount);
    const lowest = sorted[0].amount;
    const highest = sorted[sorted.length - 1].amount;

    compareEl.innerHTML = `
      <table class="rate-table" style="margin-bottom:0;">
        <tr>
          <th>Sub / Vendor</th>
          <th>Amount</th>
          <th>Difference</th>
          <th>Job</th>
          <th>Document</th>
          <th>Status</th>
          <th></th>
        </tr>
        ${sorted.map((q, i) => {
          const diff = q.amount - lowest;
          const isLowest = i === 0;
          const fileUrl = q.attachment ? `/api/uploads/${q.attachment.fileId}` : '';
          return `
          <tr style="${isLowest ? 'background:rgba(26,107,69,0.06);' : ''}">
            <td>
              <strong>${esc(q.subName || 'Unnamed')}</strong>
              ${q.trade ? `<div style="font-size:0.75rem;color:var(--primary);">${esc(q.trade)}</div>` : ''}
            </td>
            <td style="font-weight:800;font-size:1rem;${isLowest ? 'color:var(--success);' : ''}">
              $${q.amount.toLocaleString(undefined, {minimumFractionDigits:2})}
              ${isLowest ? '<div style="font-size:0.65rem;font-weight:700;color:var(--success);text-transform:uppercase;">Best Price</div>' : ''}
            </td>
            <td style="color:${diff > 0 ? 'var(--danger)' : 'var(--success)'};">
              ${diff > 0 ? '+$' + diff.toLocaleString(undefined, {minimumFractionDigits:2}) : '—'}
            </td>
            <td style="font-size:0.82rem;">${q.jobName ? esc(q.jobName) : '—'}</td>
            <td>${q.attachment ? `<a class="file-link" href="${fileUrl}" target="_blank">View</a>` : '—'}</td>
            <td><span class="badge ${statusCls[q.status] || 'badge-draft'}">${statusLbl[q.status] || q.status}</span></td>
            <td>
              ${q.status === 'pending' ? `<button class="btn btn-success btn-sm" onclick="acceptQuote('${q.id}')">Accept</button>` : ''}
            </td>
          </tr>`;
        }).join('')}
      </table>
      <div style="padding:8px 12px;font-size:0.82rem;color:var(--muted);border-top:1px solid var(--border);">
        Savings if you go with the lowest: <strong style="color:var(--success);">$${(highest - lowest).toLocaleString(undefined, {minimumFractionDigits:2})}</strong>
      </div>`;
  } else {
    compareEl.innerHTML = withAmounts.length === 1
      ? `<div style="color:var(--muted);text-align:center;padding:16px;font-size:0.88rem;">Add amounts to at least 2 quotes to compare them side by side.</div>`
      : '';
  }

  // Quote history list
  const el = document.getElementById('quote-list');
  if (!filtered.length) {
    el.innerHTML = `<div class="empty-state"><p>No quotes yet. Upload a quote or click + Add Quote.</p></div>`;
  } else {
    el.innerHTML = `<table class="rate-table">
      <tr><th>Sub / Vendor</th><th>Total</th><th>Labor</th><th>Materials</th><th>Scope</th><th>Doc</th><th>Status</th><th></th></tr>
      ${filtered.map(q => {
        const fileUrl = q.attachment ? `/api/uploads/${q.attachment.fileId}` : '';
        return `<tr>
          <td><strong>${esc(q.subName || 'Unnamed')}</strong>${q.trade ? `<div style="font-size:0.72rem;color:var(--primary);">${esc(q.trade)}</div>` : ''}</td>
          <td style="font-weight:800;font-size:0.95rem;">${q.amount ? '$' + q.amount.toLocaleString(undefined,{minimumFractionDigits:2}) : '—'}</td>
          <td style="font-size:0.82rem;">${q.laborCost ? '$' + q.laborCost.toLocaleString(undefined,{minimumFractionDigits:2}) : '—'}</td>
          <td style="font-size:0.82rem;">${q.materialCost ? '$' + q.materialCost.toLocaleString(undefined,{minimumFractionDigits:2}) : '—'}</td>
          <td style="font-size:0.78rem;max-width:150px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;" title="${esc(q.scope || '')}">${q.scope ? esc(q.scope) : '—'}</td>
          <td>${q.attachment ? `<a class="file-link" href="${fileUrl}" target="_blank">View</a>` : '—'}</td>
          <td><span class="badge ${statusCls[q.status] || 'badge-draft'}">${statusLbl[q.status] || q.status}</span></td>
          <td style="white-space:nowrap;">
            ${q.attachment && !q.amount ? `<button class="btn btn-primary btn-sm" onclick="rereadQuote('${q.id}')">Read</button>` : ''}
            <button class="btn btn-ghost btn-sm" onclick="editQuote('${q.id}')">Edit</button>
            <button class="btn btn-danger btn-sm" onclick="deleteQuote('${q.id}')">Del</button>
          </td>
        </tr>`;
      }).join('')}
    </table>`;
  }

  populateCompareDropdowns();
}

// ── File Upload ───────────────────────────────────────────────────
async function uploadFile(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = async () => {
      const base64 = reader.result.split(',')[1];
      try {
        const result = await api('POST', '/api/upload', {
          filename: file.name,
          data: base64,
          mimeType: file.type,
        });
        resolve(result);
      } catch (e) { reject(e); }
    };
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}

// ── CSV Import ────────────────────────────────────────────────────
let csvParsedRows = [];

async function handleFileImport(e) {
  const file = e.target.files[0];
  if (!file) return;
  e.target.value = '';

  toast('Uploading ' + file.name + '...');
  try {
    const fileInfo = await uploadFile(file);

    // Create quote entry first
    const payload = {
      jobId: '', jobName: '', subId: '',
      subName: file.name.replace(/\.[^.]+$/, '').replace(/[_-]/g, ' '),
      trade: '', amount: 0, scope: '', status: 'pending', notes: '',
      attachment: fileInfo,
    };
    const result = await api('POST', '/api/quotes', payload);
    quotes.push(result);
    renderQuotes();

    // Now read the document with AI
    if (/\.(png|jpg|jpeg|webp|pdf|csv|txt|xls|xlsx|doc|docx)$/i.test(file.name)) {
      toast('Reading quote with AI...');
      try {
        const extracted = await api('POST', '/api/quotes/read-document', { fileId: fileInfo.fileId, filename: fileInfo.filename });
        // Update the quote with extracted data
        const update = {
          subName: extracted.vendorName || result.subName,
          amount: extracted.total || 0,
          laborCost: extracted.laborCost || 0,
          materialCost: extracted.materialCost || 0,
          lineItems: extracted.lineItems || [],
          scope: extracted.scope || '',
          notes: extracted.notes || '',
          validUntil: extracted.validUntil || '',
        };
        const updated = await api('PUT', `/api/quotes/${result.id}`, update);
        quotes = quotes.map(q => q.id === result.id ? updated : q);
        renderQuotes();
        toast(`Quote read: ${extracted.vendorName || 'Unknown'} — $${(extracted.total || 0).toLocaleString()}`, 'success');
      } catch (err) {
        toast('Could not read document — edit manually', 'error');
      }
    } else {
      toast('Quote uploaded — edit to add details');
    }
  } catch (err) {
    toast('Upload failed: ' + err.message, 'error');
  }
}

async function handleCSVImport(e) {
  const file = e.target.files[0];
  if (!file) return;
  e.target.value = '';

  const text = await file.text();
  try {
    const { rows, headers } = await api('POST', '/api/quotes/parse-csv', { csvText: text });
    if (!rows.length) { toast('No data rows found in CSV', 'error'); return; }
    csvParsedRows = rows;

    // Populate job selector
    document.getElementById('csv-job-select').innerHTML = `<option value="">— Select Job —</option>` +
      jobs.map(j => `<option value="${j.id}">${esc(j.name)} — ${esc(j.client)}</option>`).join('');

    // Show preview table
    const preview = document.getElementById('csv-preview');
    preview.innerHTML = `
      <table class="csv-preview-table">
        <tr>
          <th style="width:30px;"><input type="checkbox" checked onchange="toggleAllCSV(this)" /></th>
          <th>Sub / Vendor</th>
          <th>Trade</th>
          <th>Amount</th>
          <th>Scope</th>
        </tr>
        ${rows.map((r, i) => `
          <tr>
            <td><input type="checkbox" checked class="csv-row-check" data-idx="${i}" /></td>
            <td><input type="text" value="${esc(r.subName)}" data-idx="${i}" data-field="subName" /></td>
            <td><input type="text" value="${esc(r.trade)}" data-idx="${i}" data-field="trade" /></td>
            <td><input type="number" value="${r.amount}" data-idx="${i}" data-field="amount" step="0.01" /></td>
            <td><input type="text" value="${esc(r.scope)}" data-idx="${i}" data-field="scope" /></td>
          </tr>`).join('')}
      </table>
      <div style="font-size:0.82rem;color:var(--muted);margin-top:8px;">${rows.length} row(s) found. Edit values above if needed, then click Import.</div>`;

    document.getElementById('csv-modal').classList.add('open');
  } catch (err) {
    toast('Error parsing CSV: ' + err.message, 'error');
  }
}

function toggleAllCSV(master) {
  document.querySelectorAll('.csv-row-check').forEach(cb => cb.checked = master.checked);
}

function closeCSVModal() {
  document.getElementById('csv-modal').classList.remove('open');
  csvParsedRows = [];
}

document.getElementById('csv-modal')?.addEventListener('click', function(e) {
  if (e.target === this) closeCSVModal();
});

async function importCSVQuotes() {
  const jobId = document.getElementById('csv-job-select').value;
  if (!jobId) { toast('Select a job first', 'error'); return; }
  const job = jobs.find(j => j.id === jobId);

  const checks = document.querySelectorAll('.csv-row-check:checked');
  if (!checks.length) { toast('No rows selected', 'error'); return; }

  let imported = 0;
  for (const cb of checks) {
    const idx = parseInt(cb.dataset.idx);
    const row = document.querySelectorAll(`[data-idx="${idx}"]`);
    const vals = {};
    row.forEach(el => { if (el.dataset.field) vals[el.dataset.field] = el.value; });

    // Try to match sub by name
    const matchedSub = subs.find(s => s.name.toLowerCase() === (vals.subName || '').toLowerCase());

    const payload = {
      jobId,
      jobName: job?.name || '',
      subId: matchedSub?.id || '',
      subName: vals.subName || '',
      trade: vals.trade || matchedSub?.trade || '',
      amount: parseFloat(vals.amount) || 0,
      scope: vals.scope || '',
      status: 'pending',
      notes: 'Imported from CSV',
    };

    try {
      const result = await api('POST', '/api/quotes', payload);
      quotes.push(result);
      imported++;
    } catch (_) {}
  }

  closeCSVModal();
  renderQuotes();
  toast(`Imported ${imported} quote(s)`, 'success');
}

// Update saveQuote to handle file attachment
const _origSaveQuote = saveQuote;
saveQuote = async function(e) {
  e.preventDefault();
  const fileInput = document.getElementById('q-file');
  let fileInfo = null;

  if (fileInput.files.length) {
    try {
      toast('Uploading file...');
      fileInfo = await uploadFile(fileInput.files[0]);
    } catch (err) {
      toast('File upload failed: ' + err.message, 'error');
    }
  }

  const editId = document.getElementById('q-edit-id').value;
  const subId  = document.getElementById('q-sub').value;
  const sub    = subs.find(s => s.id === subId);
  const jobId  = document.getElementById('q-job').value;
  const job    = jobs.find(j => j.id === jobId);

  const payload = {
    jobId,
    jobName:  job?.name || '',
    subId,
    subName:  sub?.name || '',
    trade:    document.getElementById('q-trade').value.trim(),
    amount:   parseFloat(document.getElementById('q-amount').value) || 0,
    scope:    document.getElementById('q-scope').value.trim(),
    validUntil: document.getElementById('q-valid').value,
    status:   document.getElementById('q-status').value,
    notes:    document.getElementById('q-notes').value.trim(),
  };

  if (fileInfo) {
    payload.attachment = fileInfo;
  } else if (window._pendingQuoteFile) {
    payload.attachment = window._pendingQuoteFile;
    window._pendingQuoteFile = null;
  }

  try {
    let result;
    if (editId) {
      result = await api('PUT', `/api/quotes/${editId}`, payload);
      quotes = quotes.map(q => q.id === editId ? result : q);
    } else {
      result = await api('POST', '/api/quotes', payload);
      quotes.push(result);
    }
    closeQuoteModal();
    renderQuotes();
    toast(editId ? 'Quote updated' : 'Quote added');
  } catch (err) { toast('Error: ' + err.message, 'error'); }
};

