function renderProjectDropdown() {
  const sel = document.getElementById('f-project');
  if (!sel) return;
  const currentVal = sel.value;
  sel.innerHTML = '<option value="">— No Project —</option>' +
    (typeof projects !== 'undefined' ? projects : []).map(p => `<option value="${esc(p.id)}">${esc(p.name)}${p.clientName ? ' (' + esc(p.clientName) + ')' : ''}</option>`).join('');
  sel.value = currentVal;
}

// ── Form ──────────────────────────────────────────────────────────
async function saveJob(e) {
  e.preventDefault();
  const btn = document.getElementById('form-submit-btn');
  btn.disabled = true;
  btn.textContent = 'Saving…';

  const editId = document.getElementById('edit-id').value;
  const payload = {
    name:     document.getElementById('f-name').value.trim(),
    client:   document.getElementById('f-client').value.trim(),
    address:  document.getElementById('f-address').value.trim(),
    desc:     document.getElementById('f-desc').value.trim(),
    date:     document.getElementById('f-date').value,
    time:     document.getElementById('f-time').value,
    duration: parseInt(document.getElementById('f-duration').value),
    notes:      document.getElementById('f-notes').value.trim(),
    estimate:   parseFloat(document.getElementById('f-estimate').value) || 0,
    finalCost:  parseFloat(document.getElementById('f-final-cost').value) || 0,
    subIds:     getSelectedSubIds(),
  };

  try {
    let result;
    if (editId) {
      result = await api('PUT', `/api/jobs/${editId}`, payload);
    } else {
      result = await api('POST', '/api/jobs', payload);
    }

    // Update local cache
    if (editId) {
      jobs = jobs.map(j => j.id === editId ? result.job : j);
    } else {
      jobs.push(result.job);
    }

    // Update sync status on the job
    if (result.job) {
      result.job._synced = result.sync?.synced;
      result.job._syncErr = result.sync?.error;
    }

    resetForm();
    showTab('jobs');

    if (result.sync?.synced) {
      toast('Job saved &amp; synced to your iPhone calendar!', 'success');
    } else if (connected) {
      toast('Job saved — calendar sync failed: ' + (result.sync?.error || 'unknown error'), 'error');
    } else {
      toast('Job saved');
    }
  } catch (err) {
    toast('Error saving job: ' + err.message, 'error');
  } finally {
    btn.disabled = false;
    btn.textContent = editId ? 'Update Job' : 'Save Job';
  }
}

function editJob(id) {
  const job = jobs.find(j => j.id === id);
  if (!job) return;
  document.getElementById('edit-id').value    = job.id;
  document.getElementById('f-name').value     = job.name;
  document.getElementById('f-client').value   = job.client;
  document.getElementById('f-address').value  = job.address || '';
  document.getElementById('f-desc').value     = job.desc    || '';
  document.getElementById('f-date').value     = job.date;
  document.getElementById('f-time').value     = job.time;
  document.getElementById('f-duration').value = job.duration;
  document.getElementById('f-notes').value      = job.notes   || '';
  document.getElementById('f-estimate').value   = job.estimate || '';
  document.getElementById('f-final-cost').value = job.finalCost || '';
  document.getElementById('form-title').textContent       = 'Edit Job';
  document.getElementById('form-submit-btn').textContent  = 'Update Job';
  document.getElementById('form-submit-btn').disabled     = false;
  renderSubCheckboxes(job.subIds || []);
  showTab('add');
}

async function setJobStatus(id, status) {
  // If completing, show the final cost modal first
  if (status === 'completed') { openCompleteModal(id); return; }
  // If rescheduling, show the reschedule modal
  if (status === 'rescheduled') { openRescheduleModal(id); return; }

  try {
    const result = await api('PUT', `/api/jobs/${id}`, { jobStatus: status });
    jobs = jobs.map(j => j.id === id ? { ...j, jobStatus: status, _synced: result.sync?.synced } : j);
    renderOverview();
    const labels = { completed:'Completed', declined:'Declined', 'on-hold':'On Hold', rescheduled:'Rescheduled', '':'Cleared' };
    toast('Status set to: ' + (labels[status] || status));
  } catch (e) {
    toast('Error updating status', 'error');
  }
}

function openCompleteModal(jobId) {
  const job = jobs.find(j => j.id === jobId);
  if (!job) return;
  document.getElementById('cm-job-id').value     = jobId;
  document.getElementById('cm-job-name').textContent  = job.name;
  document.getElementById('cm-job-client').textContent = `${job.client}${job.address ? ' — ' + job.address : ''}`;
  document.getElementById('cm-estimate').textContent  = job.estimate ? `$${job.estimate.toFixed(2)}` : '—';
  document.getElementById('cm-final-cost').value       = job.finalCost || job.estimate || '';
  document.getElementById('cm-scheduled-dur').textContent = formatDur(job.duration || 0);
  document.getElementById('cm-actual-hours').value = job.duration || 120;

  document.getElementById('complete-modal').classList.add('open');
  document.getElementById('cm-final-cost').focus();
  document.getElementById('cm-final-cost').select();
}

function closeCompleteModal() {
  document.getElementById('complete-modal').classList.remove('open');
}

document.getElementById('complete-modal')?.addEventListener('click', function(e) {
  if (e.target === this) closeCompleteModal();
});

async function confirmComplete() {
  const jobId       = document.getElementById('cm-job-id').value;
  const finalCost   = parseFloat(document.getElementById('cm-final-cost').value) || 0;
  const actualMins  = parseInt(document.getElementById('cm-actual-hours').value) || 0;

  closeCompleteModal();

  try {
    // Save final cost, actual duration, and mark completed
    const result = await api('PUT', `/api/jobs/${jobId}`, { jobStatus: 'completed', finalCost, actualDuration: actualMins });
    const job = { ...jobs.find(j => j.id === jobId), jobStatus: 'completed', finalCost, actualDuration: actualMins, _synced: result.sync?.synced };
    jobs = jobs.map(j => j.id === jobId ? job : j);
    renderOverview();
    toast('Job completed');

    // ── Generate client invoice ────────────────────────
    const cost    = finalCost;
    const client  = clients.find(c => c.name.toLowerCase() === (job.client || '').toLowerCase());
    const dueDate = (() => { const d = new Date(); d.setDate(d.getDate() + 30); return localDateStr(d); })();

    if (cost > 0) {
      const lineItems = [{ description: `${job.name}${job.desc ? ' — ' + job.desc : ''}`, qty: 1, unitPrice: cost, amount: cost }];
      const subtotal  = cost;
      try {
        const inv = await api('POST', '/api/invoices', {
          type: 'client', recipientId: client?.id || '', recipientName: job.client,
          jobId: job.id, jobName: job.name, date: todayStr(), dueDate, lineItems,
          subtotal, tax: 6, total: +(subtotal * 1.06).toFixed(2), status: 'draft',
          notes: job.address ? `Job address: ${job.address}` : '',
        });
        invoices.push(inv);
        toast(`Invoice ${inv.invoiceNumber} — $${subtotal.toFixed(2)}`, 'success');
      } catch (_) {}
    } else {
      toast('No cost entered — no invoice generated');
    }
  } catch (e) {
    toast('Error completing job', 'error');
  }
}

