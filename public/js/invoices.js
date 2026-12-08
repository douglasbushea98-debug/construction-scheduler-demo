// ── Generate Invoice PDF ──────────────────────────────────────────
// Holds state for the pending invoice so the download button can access it
let _pendingInvoice = null;

async function generateInvoicePDF(jobId) {
  const job = jobs.find(j => j.id === jobId);
  if (!job) return;

  if (!job.finalCost || job.finalCost <= 0) {
    toast('No final cost set — edit the job first', 'error');
    return;
  }

  // Match client record for phone/address
  const clientRec     = clients.find(c => c.name.toLowerCase() === (job.client || '').toLowerCase());
  const clientName    = job.client || '';
  const clientAddress = clientRec?.address || job.address || '';
  const clientPhone   = clientRec?.phone   || '';

  // Create invoice record to get auto-incremented number
  let invoiceNumber = 'INV-????';
  try {
    const dueDate = (() => { const d = new Date(); d.setDate(d.getDate() + 30); return localDateStr(d); })();
    const inv = await api('POST', '/api/invoices', {
      type: 'client',
      recipientId: clientRec?.id || '',
      recipientName: clientName,
      jobId: job.id,
      jobName: job.name,
      date: todayStr(),
      dueDate,
      lineItems: [{ description: job.name, qty: 1, unitPrice: job.finalCost, amount: job.finalCost }],
      subtotal: job.finalCost,
      tax: 0,
      total: job.finalCost,
      status: 'draft',
      notes: '',
    });
    invoices.push(inv);
    invoiceNumber = inv.invoiceNumber;
  } catch (_) {}

  // Issue date formatted M/D/YYYY
  const now = new Date();
  const issueDate = `Issue Date: ${now.getMonth() + 1}/${now.getDate()}/${now.getFullYear()}`;

  // ── Populate preview modal ────────────────────────────────────────
  document.getElementById('inv-preview-date').textContent    = issueDate;
  document.getElementById('inv-preview-number').textContent  = invoiceNumber;
  document.getElementById('inv-preview-client-name').textContent    = clientName;
  document.getElementById('inv-preview-client-address').textContent = clientAddress;
  document.getElementById('inv-preview-client-phone').textContent   = clientPhone;

  // Line items
  const itemsEl = document.getElementById('inv-preview-items');
  itemsEl.innerHTML = `
    <div style="display:flex;justify-content:space-between;padding:4px 0;">
      <span>${esc(job.name)}</span>
      <span>$${job.finalCost.toFixed(2)}</span>
    </div>`;

  document.getElementById('inv-preview-total').textContent = `$${job.finalCost.toFixed(2)}`;

  // Store pending data for download
  _pendingInvoice = { job, clientName, clientAddress, clientPhone, invoiceNumber, issueDate };

  // Wire download button
  const dlBtn = document.getElementById('inv-download-btn');
  dlBtn.onclick = () => downloadInvoicePDF();

  // Show modal
  document.getElementById('invoice-preview-modal').classList.add('open');
}

function closeInvoicePreview() {
  document.getElementById('invoice-preview-modal').classList.remove('open');
}

document.getElementById('invoice-preview-modal')?.addEventListener('click', function(e) {
  if (e.target === this) closeInvoicePreview();
});

async function downloadInvoicePDF() {
  if (!_pendingInvoice) return;
  const { job, clientName, clientAddress, clientPhone, invoiceNumber, issueDate } = _pendingInvoice;

  // Generate SVG logo as base64 data URL
  let logoDataUrl = null;
  try {
    const svgLogo = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 160 60"><polygon points="10,50 22,18 30,32 40,8 50,32 58,18 70,50" fill="none" stroke="#1b3d2b" stroke-width="2" stroke-linejoin="round"/><text x="78" y="32" font-family="Georgia,serif" font-size="20" font-weight="700" fill="#1b3d2b">Ironridge</text><text x="78" y="48" font-family="Arial,sans-serif" font-size="9" font-weight="600" fill="#666" letter-spacing="3">BUILDERS</text></svg>';
    logoDataUrl = 'data:image/svg+xml;base64,' + btoa(svgLogo);
  } catch (_) {}

  // ── Build PDF ─────────────────────────────────────────────────────
  const { jsPDF } = window.jspdf;
  const doc = new jsPDF({ unit: 'pt', format: 'letter' });

  const W     = 612;
  const H     = 792;
  const L     = 48;
  const R     = W - 48;
  const GREEN = '#1b3d2b';
  const BLACK = '#111111';

  // ── Top bar ───────────────────────────────────────────────────────
  doc.setFillColor(GREEN);
  doc.rect(0, 0, W, 18, 'F');

  // ── "INVOICE" heading ─────────────────────────────────────────────
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(52);
  doc.setTextColor(GREEN);
  doc.text('INVOICE', L, 95);

  // ── Logo ──────────────────────────────────────────────────────────
  if (logoDataUrl) {
    doc.addImage(logoDataUrl, 'PNG', W - 185, 24, 136, 88);
  }

  // ── Issue Date & Invoice # ────────────────────────────────────────
  doc.setFontSize(11);
  doc.setTextColor(BLACK);
  doc.setFont('helvetica', 'bold');
  doc.text(issueDate, L, 148);
  doc.text(invoiceNumber, R, 148, { align: 'right' });

  // ── Invoice to ────────────────────────────────────────────────────
  doc.text('Invoice to:', L, 173);
  doc.setFont('helvetica', 'normal');
  let cy = 191;
  if (clientName)    { doc.text(clientName,    L, cy); cy += 16; }
  if (clientAddress) { doc.text(clientAddress, L, cy); cy += 16; }
  if (clientPhone)   { doc.text(clientPhone,   L, cy); cy += 16; }

  // ── Description / Price headers ───────────────────────────────────
  const tableTop = cy + 22;
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(12);
  doc.text('DESCRIPTION', L, tableTop);
  doc.text('PRICE', R, tableTop, { align: 'right' });
  doc.setDrawColor(BLACK);
  doc.setLineWidth(1.2);
  doc.line(L, tableTop + 7, R, tableTop + 7);

  // ── Line item ─────────────────────────────────────────────────────
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(11);
  const itemY = tableTop + 28;
  doc.text(job.name, L, itemY);
  doc.text(`$${job.finalCost.toFixed(2)}`, R, itemY, { align: 'right' });

  // ── Total section ─────────────────────────────────────────────────
  const totalLineY = itemY + 130;
  doc.setDrawColor(BLACK);
  doc.setLineWidth(0.8);
  doc.line(L, totalLineY, R, totalLineY);

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(13);
  doc.text('TOTAL', R - 110, totalLineY + 22);
  doc.text(`$${job.finalCost.toFixed(2)}`, R, totalLineY + 22, { align: 'right' });

  // ── Payment info ──────────────────────────────────────────────────
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(10);
  doc.setTextColor(BLACK);
  const payY = totalLineY + 68;
  doc.text('Pay to: Ironridge Builders',          L, payY);
  doc.text('Account Name: Ironridge Builders LLC', L, payY + 16);
  doc.text('Routing Number: 267084131',                L, payY + 32);
  doc.text('Account Number: 713715723',                L, payY + 48);

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.text('Thank you for your business!', R, payY + 32, { align: 'right' });

  // ── Downloaded date stamp ─────────────────────────────────────────
  const dlNow = new Date();
  const dlLabel = `Downloaded: ${dlNow.getMonth()+1}/${dlNow.getDate()}/${dlNow.getFullYear()}`;
  doc.setFont('helvetica', 'bold'); doc.setFontSize(9); doc.setTextColor('#555555');
  doc.text(dlLabel, R, payY + 52, { align: 'right' });

  // ── Bottom bar ────────────────────────────────────────────────────
  doc.setFillColor(GREEN);
  doc.rect(0, H - 18, W, 18, 'F');

  // ── Save ──────────────────────────────────────────────────────────
  const safeName = (job.name || 'Invoice').replace(/[^a-z0-9]/gi, '_');
  doc.save(`${invoiceNumber}_${safeName}.pdf`);

  // Record downloadedDate on the invoice in the DB
  const downloadedDate = todayStr();
  const matchedInv = invoices.find(i => i.invoiceNumber === invoiceNumber);
  if (matchedInv) {
    try {
      await api('PUT', `/api/invoices/${matchedInv.id}`, { downloadedDate });
      matchedInv.downloadedDate = downloadedDate;
    } catch (_) {}
  }

  closeInvoicePreview();
  toast(`${invoiceNumber} downloaded`, 'success');
}

// ── Invoice Sent Checkboxes ───────────────────────────────────────
async function toggleClientInvoiceSent(jobId, checked) {
  try {
    const result = await api('PUT', `/api/jobs/${jobId}`, { clientInvoiceSent: checked });
    jobs = jobs.map(j => j.id === jobId ? { ...j, clientInvoiceSent: checked } : j);
    // Update matching client invoices to 'sent'
    const jobInvoices = invoices.filter(i => i.jobId === jobId && i.type === 'client');
    for (const inv of jobInvoices) {
      if (checked && inv.status === 'draft') {
        await api('PUT', `/api/invoices/${inv.id}`, { status: 'sent' });
        inv.status = 'sent';
      }
    }
    renderJobs();
    if (checked) {
      const job = jobs.find(j => j.id === jobId);
      addNotification('invoice-sent', `Client invoice sent for "${job?.name || jobId}"`, { jobId });
      toast('Client invoice marked as sent', 'success');
    }
  } catch (_) { toast('Error saving', 'error'); }
}

async function toggleSubInvoiceSent(jobId, checked) {
  try {
    await api('PUT', `/api/jobs/${jobId}`, { subInvoiceSent: checked });
    jobs = jobs.map(j => j.id === jobId ? { ...j, subInvoiceSent: checked } : j);
    // Update matching sub invoices to 'sent'
    const jobInvoices = invoices.filter(i => i.jobId === jobId && i.type === 'sub');
    const sentDate = checked ? new Date().toISOString().split('T')[0] : undefined;
    for (const inv of jobInvoices) {
      if (checked && inv.status === 'draft') {
        await api('PUT', `/api/invoices/${inv.id}`, { status: 'sent', sentDate });
        inv.status = 'sent';
        inv.sentDate = sentDate;
      }
    }
    renderJobs();
    if (checked) {
      const job = jobs.find(j => j.id === jobId);
      addNotification('invoice-sent', `Sub invoice sent for "${job?.name || jobId}"`, { jobId });
      toast('Sub invoice marked as sent', 'success');
    }
  } catch (_) { toast('Error saving', 'error'); }
}

// ── Sub Invoice PDF ───────────────────────────────────────────────
let _pendingSubInvoices = [];

async function generateSubInvoicePDF(jobId) {
  const job = jobs.find(j => j.id === jobId);
  if (!job) return;

  const assignedSubs = (job.subIds || []).map(sid => subs.find(s => s.id === sid)).filter(Boolean);
  if (!assignedSubs.length) {
    toast('No subs assigned to this job', 'error');
    return;
  }

  // Build sub data with amounts from quotes
  const subData = assignedSubs.map(sub => {
    const subQuote = quotes.find(q => q.subId === sub.id && q.jobId === jobId && q.status === 'accepted')
                  || quotes.find(q => q.subId === sub.id && q.jobId === jobId);
    const amount = subQuote?.amount || 0;
    return { sub, amount, scope: subQuote?.scope || job.name };
  });

  const now = new Date();
  const issueDate = `Issue Date: ${now.getMonth() + 1}/${now.getDate()}/${now.getFullYear()}`;

  // Populate preview list
  const listEl = document.getElementById('sub-inv-preview-list');
  listEl.innerHTML = subData.map((sd, i) => `
    <div style="background:#fff;margin-bottom:20px;border-radius:4px;box-shadow:0 2px 12px rgba(0,0,0,0.10);overflow:hidden;font-family:'Inter',Arial,sans-serif;">
      <div style="background:#1b3d2b;height:12px;"></div>
      <div style="padding:20px 28px;">
        <div style="display:flex;justify-content:space-between;align-items:flex-start;margin-bottom:14px;">
          <div style="font-size:2rem;font-weight:900;color:#1b3d2b;letter-spacing:-1px;">SUB INVOICE</div>
          <svg viewBox="0 0 160 60" xmlns="http://www.w3.org/2000/svg" style="height:56px;"><polygon points="10,50 22,18 30,32 40,8 50,32 58,18 70,50" fill="none" stroke="#1b3d2b" stroke-width="2" stroke-linejoin="round"/><text x="78" y="32" font-family="Georgia,serif" font-size="20" font-weight="700" fill="#1b3d2b">Ironridge</text><text x="78" y="48" font-family="Arial,sans-serif" font-size="9" font-weight="600" fill="#666" letter-spacing="3">BUILDERS</text></svg>
        </div>
        <div style="display:flex;justify-content:space-between;margin-bottom:8px;font-size:0.85rem;">
          <strong>${issueDate}</strong>
          <strong>Sub-${String(i + 1).padStart(3,'0')}</strong>
        </div>
        <div style="font-weight:700;margin-bottom:4px;font-size:0.85rem;">Pay to:</div>
        <div style="font-size:0.85rem;">${esc(sd.sub.name)}${sd.sub.company ? ` — ${esc(sd.sub.company)}` : ''}</div>
        ${sd.sub.phone ? `<div style="font-size:0.82rem;color:#444;">${esc(sd.sub.phone)}</div>` : ''}
        ${sd.sub.email ? `<div style="font-size:0.82rem;color:#444;">${esc(sd.sub.email)}</div>` : ''}
        <div style="display:flex;justify-content:space-between;font-weight:800;font-size:0.85rem;margin:14px 0 4px;padding-bottom:4px;border-bottom:2px solid #111;">
          <span>DESCRIPTION</span><span>PRICE</span>
        </div>
        <div style="display:flex;justify-content:space-between;padding:8px 0;font-size:0.85rem;border-bottom:1px solid #ddd;">
          <span>${esc(sd.scope)}</span>
          <span>${sd.amount > 0 ? `$${sd.amount.toFixed(2)}` : '— (no quote)'}</span>
        </div>
        <div style="display:flex;justify-content:flex-end;gap:24px;font-weight:800;font-size:0.9rem;margin-top:10px;">
          <span>TOTAL</span><span>${sd.amount > 0 ? `$${sd.amount.toFixed(2)}` : '$0.00'}</span>
        </div>
        <div style="font-size:0.78rem;color:#444;margin-top:14px;line-height:1.7;">
          <div>Issued by: Ironridge Builders</div>
          <div>Account Name: Ironridge Builders LLC</div>
          <div>Routing Number: 267084131 &nbsp;|&nbsp; Account Number: 713715723</div>
        </div>
      </div>
      <div style="background:#1b3d2b;height:12px;"></div>
    </div>`).join('');

  // Store for download
  _pendingSubInvoices = { job, subData, issueDate };
  document.getElementById('sub-inv-download-btn').onclick = () => downloadAllSubInvoicePDFs();
  document.getElementById('sub-invoice-preview-modal').classList.add('open');
}

function closeSubInvoicePreview() {
  document.getElementById('sub-invoice-preview-modal').classList.remove('open');
}

document.getElementById('sub-invoice-preview-modal')?.addEventListener('click', function(e) {
  if (e.target === this) closeSubInvoicePreview();
});

async function downloadAllSubInvoicePDFs() {
  if (!_pendingSubInvoices) return;
  const { job, subData, issueDate } = _pendingSubInvoices;

  let logoDataUrl = null;
  try {
    const svgLogo = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 160 60"><polygon points="10,50 22,18 30,32 40,8 50,32 58,18 70,50" fill="none" stroke="#1b3d2b" stroke-width="2" stroke-linejoin="round"/><text x="78" y="32" font-family="Georgia,serif" font-size="20" font-weight="700" fill="#1b3d2b">Ironridge</text><text x="78" y="48" font-family="Arial,sans-serif" font-size="9" font-weight="600" fill="#666" letter-spacing="3">BUILDERS</text></svg>';
    logoDataUrl = 'data:image/svg+xml;base64,' + btoa(svgLogo);
  } catch (_) {}

  const { jsPDF } = window.jspdf;
  const downloadedDate = todayStr();

  for (let i = 0; i < subData.length; i++) {
    const { sub, amount, scope } = subData[i];

    // Create invoice record in DB
    let invoiceNumber = `SUB-${String(i+1).padStart(4,'0')}`;
    try {
      const dueDate = (() => { const d = new Date(); d.setDate(d.getDate() + 30); return localDateStr(d); })();
      const inv = await api('POST', '/api/invoices', {
        type: 'sub', recipientId: sub.id, recipientName: sub.name,
        jobId: job.id, jobName: job.name, date: todayStr(), dueDate,
        lineItems: [{ description: scope, qty: 1, unitPrice: amount, amount }],
        subtotal: amount, tax: 0, total: amount, status: 'draft',
        downloadedDate,
      });
      invoices.push(inv);
      invoiceNumber = inv.invoiceNumber;
    } catch (_) {}

    const doc = new jsPDF({ unit: 'pt', format: 'letter' });
    const W = 612, H = 792, L = 48, R = W - 48;
    const GREEN = '#1b3d2b', BLACK = '#111111';

    doc.setFillColor(GREEN); doc.rect(0, 0, W, 18, 'F');

    doc.setFont('helvetica', 'bold'); doc.setFontSize(40);
    doc.setTextColor(GREEN); doc.text('SUB INVOICE', L, 85);

    if (logoDataUrl) doc.addImage(logoDataUrl, 'PNG', W - 185, 24, 136, 80);

    doc.setFontSize(10); doc.setTextColor(BLACK); doc.setFont('helvetica', 'bold');
    doc.text(issueDate, L, 138); doc.text(invoiceNumber, R, 138, { align: 'right' });

    doc.text('Pay to:', L, 160);
    doc.setFont('helvetica', 'normal');
    let cy = 176;
    doc.text(`${sub.name}${sub.company ? ' — ' + sub.company : ''}`, L, cy); cy += 15;
    if (sub.phone) { doc.text(sub.phone, L, cy); cy += 15; }
    if (sub.email) { doc.text(sub.email, L, cy); cy += 15; }

    const tTop = cy + 18;
    doc.setFont('helvetica', 'bold'); doc.setFontSize(11);
    doc.text('DESCRIPTION', L, tTop); doc.text('PRICE', R, tTop, { align: 'right' });
    doc.setDrawColor(BLACK); doc.setLineWidth(1.2); doc.line(L, tTop + 6, R, tTop + 6);

    doc.setFont('helvetica', 'normal'); doc.setFontSize(10);
    const iY = tTop + 24;
    doc.text(scope, L, iY);
    doc.text(amount > 0 ? `$${amount.toFixed(2)}` : '$0.00', R, iY, { align: 'right' });

    const tlY = iY + 110;
    doc.setLineWidth(0.8); doc.line(L, tlY, R, tlY);
    doc.setFont('helvetica', 'bold'); doc.setFontSize(12);
    doc.text('TOTAL', R - 100, tlY + 18); doc.text(amount > 0 ? `$${amount.toFixed(2)}` : '$0.00', R, tlY + 18, { align: 'right' });

    doc.setFont('helvetica', 'normal'); doc.setFontSize(9);
    const pY = tlY + 58;
    doc.text('Issued by: Ironridge Builders', L, pY);
    doc.text('Account Name: Ironridge Builders LLC', L, pY + 14);
    doc.text('Routing Number: 267084131   |   Account Number: 713715723', L, pY + 28);

    const dlLabel = (() => { const d = new Date(); return `Downloaded: ${d.getMonth()+1}/${d.getDate()}/${d.getFullYear()}`; })();
    doc.setFont('helvetica', 'bold'); doc.setFontSize(9);
    doc.text(dlLabel, R, pY + 28, { align: 'right' });

    doc.setFillColor(GREEN); doc.rect(0, H - 18, W, 18, 'F');

    const safeSub = sub.name.replace(/[^a-z0-9]/gi, '_');
    const safeJob = (job.name || 'Job').replace(/[^a-z0-9]/gi, '_');
    doc.save(`${invoiceNumber}_${safeJob}_${safeSub}.pdf`);

    // Small delay between multiple PDFs
    if (i < subData.length - 1) await new Promise(r => setTimeout(r, 300));
  }

  closeSubInvoicePreview();
  toast(`${subData.length} sub invoice${subData.length > 1 ? 's' : ''} downloaded`, 'success');
}

