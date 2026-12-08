// ── Subs ──────────────────────────────────────────────────────────
async function loadSubsData() {
  try { subs = await api('GET', '/api/subs'); } catch (_) {}
}

function openSubModal() {
  cancelSubEdit();
  document.getElementById('sub-modal').classList.add('open');
  document.getElementById('s-name').focus();
}
function closeSubModal() {
  document.getElementById('sub-modal').classList.remove('open');
  cancelSubEdit();
}
function cancelSubEdit() {
  document.getElementById('sub-form').reset();
  document.getElementById('s-edit-id').value = '';
  document.getElementById('sub-form-title').textContent = 'Add Subcontractor';
  document.getElementById('sub-submit-btn').textContent = 'Save Sub';
}
document.getElementById('sub-modal')?.addEventListener('click', function(e) {
  if (e.target === this) closeSubModal();
});

async function saveSub(e) {
  e.preventDefault();
  const editId = document.getElementById('s-edit-id').value;
  const payload = {
    name:    document.getElementById('s-name').value.trim(),
    company: document.getElementById('s-company').value.trim(),
    trade:   document.getElementById('s-trade').value.trim(),
    phone:   document.getElementById('s-phone').value.trim(),
    email:   document.getElementById('s-email').value.trim(),
    notes:   document.getElementById('s-notes').value.trim(),
  };
  try {
    let result;
    if (editId) {
      result = await api('PUT', `/api/subs/${editId}`, payload);
      subs = subs.map(s => s.id === editId ? result : s);
    } else {
      result = await api('POST', '/api/subs', payload);
      subs.push(result);
    }
    closeSubModal();
    renderSubs();
    toast(editId ? 'Sub updated' : 'Sub added');
  } catch (err) { toast('Error: ' + err.message, 'error'); }
}

function editSub(id) {
  const s = subs.find(x => x.id === id);
  if (!s) return;
  document.getElementById('s-edit-id').value = s.id;
  document.getElementById('s-name').value    = s.name || '';
  document.getElementById('s-company').value = s.company || '';
  document.getElementById('s-trade').value   = s.trade || '';
  document.getElementById('s-phone').value   = s.phone || '';
  document.getElementById('s-email').value   = s.email || '';
  document.getElementById('s-notes').value   = s.notes || '';
  document.getElementById('sub-form-title').textContent = 'Edit Subcontractor';
  document.getElementById('sub-submit-btn').textContent = 'Update Sub';
  document.getElementById('sub-modal').classList.add('open');
}

async function deleteSub(id) {
  if (!confirm('Delete this subcontractor?')) return;
  await api('DELETE', `/api/subs/${id}`);
  subs = subs.filter(x => x.id !== id);
  renderSubs();
  toast('Sub deleted');
}

function renderSubs() {
  const search = (document.getElementById('sub-search')?.value || '').toLowerCase();
  const sort   = document.getElementById('sub-sort')?.value || 'alpha';

  let list = subs.filter(s => {
    if (!search) return true;
    return s.name.toLowerCase().includes(search) ||
           (s.company||'').toLowerCase().includes(search) ||
           (s.trade||'').toLowerCase().includes(search);
  });

  // Count jobs and quotes per sub
  list = list.map(s => ({
    ...s,
    jobCount:   jobs.filter(j => (j.subIds || []).includes(s.id)).length,
    quoteCount: quotes.filter(q => q.subId === s.id).length,
  }));

  if (sort === 'alpha')     list.sort((a,b) => a.name.localeCompare(b.name));
  if (sort === 'trade')     list.sort((a,b) => (a.trade||'').localeCompare(b.trade||''));
  if (sort === 'jobs-desc') list.sort((a,b) => b.jobCount - a.jobCount);

  const el = document.getElementById('sub-list');
  if (!list.length) {
    el.innerHTML = `<div class="empty-state"><div class="icon" style="font-size:1.2rem;color:var(--muted);">&#8212;</div><p>No subs yet — click + Add Sub above.</p></div>`;
    return;
  }

  el.innerHTML = list.map(s => `
    <div class="sub-card">
      <div class="sub-card-info">
        <div class="sub-card-name">${esc(s.name)} ${s.company ? `<span style="font-weight:400;color:var(--muted);font-size:0.85rem;">— ${esc(s.company)}</span>` : ''}</div>
        <div class="sub-card-trade">${esc(s.trade || 'General')}</div>
        <div class="sub-card-meta">
          ${s.phone ? `<span>Ph: ${esc(s.phone)}</span>` : ''}
          ${s.email ? `<span>Email: ${esc(s.email)}</span>` : ''}
          <span>${s.jobCount} job${s.jobCount !== 1 ? 's' : ''}</span>
          <span>${s.quoteCount} quote${s.quoteCount !== 1 ? 's' : ''}</span>
          ${s.notes ? `<span style="color:var(--muted);font-style:italic;">${esc(s.notes)}</span>` : ''}
        </div>
      </div>
      <div style="display:flex;gap:5px;flex-wrap:wrap;justify-content:flex-end;">
        <button class="btn btn-ghost btn-sm" onclick="openQuoteForSub('${s.id}')">+ Quote</button>
        <button class="btn btn-ghost btn-sm" onclick="editSub('${s.id}')">Edit</button>
        <button class="btn btn-danger btn-sm" onclick="deleteSub('${s.id}')">Del</button>
      </div>
    </div>`).join('');

  renderSubRanking();
}

// ── Open quote modal pre-filled for a specific sub ────────────────
function openQuoteForSub(subId) {
  showTab('quotes');
  openQuoteModal();
  // Wait one tick for the modal to render, then set the sub
  setTimeout(() => {
    const sel = document.getElementById('q-sub');
    if (sel) sel.value = subId;
  }, 50);
}

// ── Sub Recommendation Ranking ────────────────────────────────────
function renderSubRanking() {
  const section = document.getElementById('sub-ranking-section');
  const listEl  = document.getElementById('sub-ranking-list');
  const jobSel  = document.getElementById('rank-job-select');
  const jobId   = jobSel?.value || '';

  if (!subs.length) { section.style.display = 'none'; return; }
  section.style.display = '';

  // Populate job selector
  const currentOptions = jobSel ? [...jobSel.options].map(o => o.value) : [];
  if (!currentOptions.includes('')) {
    jobSel.innerHTML = `<option value="">— All Jobs —</option>` +
      jobs.map(j => `<option value="${j.id}">${esc(j.name)} — ${esc(j.client)}</option>`).join('');
  }

  const ranked = subs.map(s => {
    const subQuotes      = quotes.filter(q => q.subId === s.id && (!jobId || q.jobId === jobId));
    const allSubQuotes   = quotes.filter(q => q.subId === s.id);
    const acceptedQuotes = subQuotes.filter(q => q.status === 'accepted').length;
    const quoteCount     = subQuotes.length;
    const jobCount       = jobs.filter(j => (j.subIds || []).includes(s.id)).length;
    const completedCount = jobs.filter(j => (j.subIds || []).includes(s.id) && j.jobStatus === 'completed').length;
    const avgAmount      = allSubQuotes.length
      ? allSubQuotes.reduce((sum, q) => sum + (q.amount || 0), 0) / allSubQuotes.length
      : null;
    // Score: completed jobs weight most, then accepted quotes, then general activity
    const score = (completedCount * 3) + (acceptedQuotes * 2) + (quoteCount * 0.5) + (jobCount * 0.5);
    return { ...s, quoteCount, acceptedQuotes, jobCount, completedCount, avgAmount, score };
  });

  // Only show subs with at least one quote or job (if filtering by job, show subs with quotes for that job)
  const visible = jobId
    ? ranked.filter(s => s.quoteCount > 0)
    : ranked.filter(s => s.quoteCount > 0 || s.jobCount > 0);

  if (!visible.length) {
    listEl.innerHTML = `<p style="color:var(--muted);text-align:center;padding:12px;">No sub quote data yet — add quotes using the + Quote button on each sub.</p>`;
    return;
  }

  visible.sort((a, b) => b.score - a.score);

  const medals = ['🥇', '🥈', '🥉'];
  listEl.innerHTML = visible.map((s, i) => {
    const rank       = i + 1;
    const medal      = medals[i] || `#${rank}`;
    const scoreBar   = Math.min(100, Math.round((s.score / (visible[0].score || 1)) * 100));
    const quoteNotes = quotes.filter(q => q.subId === s.id && (!jobId || q.jobId === jobId) && q.notes)
      .map(q => q.notes).join(' · ');
    return `
    <div style="display:flex;align-items:flex-start;gap:14px;padding:12px 0;border-bottom:1px solid var(--border);">
      <div style="font-size:1.6rem;line-height:1;min-width:32px;text-align:center;">${medal}</div>
      <div style="flex:1;">
        <div style="display:flex;align-items:center;gap:10px;flex-wrap:wrap;">
          <span style="font-weight:700;font-size:0.97rem;">${esc(s.name)}</span>
          ${s.company ? `<span style="color:var(--muted);font-size:0.82rem;">— ${esc(s.company)}</span>` : ''}
          <span class="badge badge-upcoming" style="font-size:0.75rem;">${esc(s.trade || 'General')}</span>
        </div>
        <div style="display:flex;gap:16px;margin-top:5px;flex-wrap:wrap;font-size:0.83rem;color:var(--muted);">
          <span>Jobs completed: <strong style="color:var(--text);">${s.completedCount}/${s.jobCount}</strong></span>
          <span>Quotes: <strong style="color:var(--text);">${s.quoteCount}</strong> (${s.acceptedQuotes} accepted)</span>
          ${s.avgAmount !== null ? `<span>Avg quote: <strong style="color:var(--text);">$${s.avgAmount.toFixed(0)}</strong></span>` : ''}
          ${s.phone ? `<span>Ph: ${esc(s.phone)}</span>` : ''}
        </div>
        <div style="margin-top:7px;background:var(--border);border-radius:99px;height:5px;overflow:hidden;">
          <div style="height:5px;border-radius:99px;background:var(--primary);width:${scoreBar}%;transition:width .3s;"></div>
        </div>
        ${quoteNotes ? `<div style="margin-top:5px;font-size:0.8rem;color:var(--muted);font-style:italic;">Notes: ${esc(quoteNotes)}</div>` : ''}
      </div>
      <button class="btn btn-ghost btn-sm" onclick="openQuoteForSub('${s.id}')" style="white-space:nowrap;">+ Quote</button>
    </div>`;
  }).join('');
}

// Sub assignment dropdown on job form
function toggleSubDropdown() {
  const wrap = document.getElementById('f-subs-wrap');
  wrap.classList.toggle('open');
}

// Close sub dropdown when clicking outside
document.addEventListener('click', function(e) {
  const wrap = document.getElementById('f-subs-wrap');
  if (wrap && !wrap.contains(e.target)) wrap.classList.remove('open');
});

function renderSubCheckboxes(preselected) {
  const listEl = document.getElementById('f-subs-list');
  const tagsEl = document.getElementById('f-subs-tags');

  if (!subs.length) {
    listEl.innerHTML = `<div class="sub-assign-empty">No subs added yet — add them in the Subs tab.</div>`;
    tagsEl.innerHTML = '';
    updateSubTriggerLabel();
    return;
  }

  // Determine pre-selected set (from edit or passed-in array)
  const editId  = document.getElementById('edit-id').value;
  const job     = editId ? jobs.find(j => j.id === editId) : null;
  const selected = new Set(preselected || job?.subIds || []);

  const buildRows = () => {
    listEl.innerHTML = subs.map(s => {
      const checked = selected.has(s.id);
      return `
      <div class="sub-assign-row ${checked ? 'selected' : ''}" onclick="toggleSubAssign('${s.id}')">
        <input type="checkbox" value="${s.id}" ${checked ? 'checked' : ''} onclick="event.stopPropagation(); toggleSubAssign('${s.id}')" />
        <div class="sub-assign-info">
          <div class="sub-assign-name">${esc(s.name)}${s.company ? ` <span style="font-weight:400;color:var(--muted);">— ${esc(s.company)}</span>` : ''}</div>
          <div class="sub-assign-meta">${esc(s.trade || 'General')}${s.phone ? ` · ${esc(s.phone)}` : ''}${s.email ? ` · ${esc(s.email)}` : ''}</div>
        </div>
      </div>`;
    }).join('');
  };

  const buildTags = () => {
    tagsEl.innerHTML = [...selected].map(sid => {
      const s = subs.find(x => x.id === sid);
      if (!s) return '';
      return `<span class="sub-assign-tag">${esc(s.name)}<button type="button" onclick="toggleSubAssign('${s.id}')">&times;</button></span>`;
    }).join('');
  };

  window._subAssignSelected = selected;
  buildRows();
  buildTags();
  updateSubTriggerLabel();
}

function toggleSubAssign(subId) {
  const selected = window._subAssignSelected;
  if (!selected) return;
  if (selected.has(subId)) selected.delete(subId);
  else selected.add(subId);
  renderSubCheckboxes([...selected]);
}

function updateSubTriggerLabel() {
  const label = document.getElementById('f-subs-label');
  const selected = window._subAssignSelected;
  if (!selected || selected.size === 0) {
    label.textContent = 'Select subcontractors…';
    label.style.color = 'var(--muted)';
  } else {
    label.textContent = `${selected.size} sub${selected.size !== 1 ? 's' : ''} assigned`;
    label.style.color = 'var(--text)';
  }
}

function getSelectedSubIds() {
  return window._subAssignSelected ? [...window._subAssignSelected] : [];
}

