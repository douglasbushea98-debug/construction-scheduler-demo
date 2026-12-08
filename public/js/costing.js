// ── Job costing (Expenses) ────────────────────────────────────────
// Money crosses the wire as integer cents and is only turned into dollars
// at render. Nothing here ever does arithmetic on a dollar string.

let costRows = [];
let costCategories = [];
let costProjects = [];
let costFocus = -1;
let costRuleRow = null;
let costSearchTimer = null;

function costMoney(cents) {
  const sign = cents < 0 ? '-' : '';
  const abs = Math.abs(cents | 0);
  return sign + '$' + Math.floor(abs / 100).toLocaleString('en-US') + '.' + String(abs % 100).padStart(2, '0');
}

function costMoneyClass(cents) {
  if (!cents) return '';
  return cents < 0 ? 'cost-out' : 'cost-in';
}

// "HOME DEPOT #4412 SPRINGFIELD" -> "HOME DEPOT". Only a starting point;
// the user edits it before saving.
function costSuggest(description) {
  const tokens = String(description).split(/\s+/).filter(Boolean);
  const kept = [];
  for (const token of tokens) {
    if (kept.length && (/^#/.test(token) || /^\d{3,}$/.test(token))) break;
    kept.push(token);
  }
  return kept.slice(0, 4).join(' ') || String(description).trim();
}

// ── entry point ───────────────────────────────────────────────────

async function openExpenses() {
  try {
    [costCategories, costProjects] = await Promise.all([
      api('GET', '/api/categories'),
      api('GET', '/api/projects'),
    ]);
  } catch (err) {
    toast('Could not load expenses: ' + esc(err.message), 'error');
    return;
  }
  fillCostDropdowns();
  showCostView('review');
}

function fillCostDropdowns() {
  const catOpts = costCategories.map(c => `<option value="${c.id}">${esc(c.name)}</option>`).join('');
  const projOpts = costProjects.map(p => `<option value="${esc(p.id)}">${esc(p.name)}</option>`).join('');

  const set = (id, head, opts) => {
    const el = document.getElementById(id);
    if (el) el.innerHTML = head + opts;
  };
  set('cost-f-category', '<option value="">Any category</option>', catOpts);
  set('cost-f-project', '<option value="">Any project</option>', projOpts);
  set('cost-bulk-category', '<option value="">Set category...</option>', catOpts);
  set('cost-bulk-project', '<option value="">Set project...</option>', projOpts);
  set('cost-rule-category', '', catOpts);
  set('cost-rule-project', '<option value="">&mdash; none &mdash;</option>', projOpts);
}

function showCostView(view) {
  ['review', 'rules', 'import', 'pnl'].forEach(v => {
    const panel = document.getElementById('cost-view-' + v);
    const button = document.getElementById('cost-seg-' + v);
    if (panel) panel.style.display = v === view ? '' : 'none';
    if (button) button.classList.toggle('active', v === view);
  });
  if (view === 'review') renderExpenses();
  if (view === 'rules') renderCostRules();
  if (view === 'pnl') renderCostPnl();
}

// ── review ────────────────────────────────────────────────────────

function costFilters() {
  const val = id => (document.getElementById(id) || {}).value || '';
  return new URLSearchParams({
    status: val('cost-f-status') || 'uncategorized',
    categoryId: val('cost-f-category'),
    projectId: val('cost-f-project'),
    dateFrom: val('cost-f-from'),
    dateTo: val('cost-f-to'),
    q: val('cost-f-q'),
    perPage: val('cost-f-per') || '100',
  }).toString();
}

function costSearchDebounced() {
  clearTimeout(costSearchTimer);
  costSearchTimer = setTimeout(renderExpenses, 250);
}

function resetCostFilters() {
  ['cost-f-category', 'cost-f-project', 'cost-f-from', 'cost-f-to', 'cost-f-q'].forEach(id => {
    const el = document.getElementById(id);
    if (el) el.value = '';
  });
  document.getElementById('cost-f-status').value = 'uncategorized';
  renderExpenses();
}

async function renderExpenses() {
  const list = document.getElementById('cost-list');
  if (!list) return;

  let data;
  try {
    data = await api('GET', '/api/transactions?' + costFilters());
  } catch (err) {
    list.innerHTML = `<div class="cost-empty">Could not load: ${esc(err.message)}</div>`;
    return;
  }

  costRows = data.rows;
  costFocus = -1;

  const pile = document.getElementById('cost-pile');
  if (pile) pile.textContent = `${data.uncategorized} still uncategorized`;

  document.getElementById('cost-summary').innerHTML =
    `<span><strong>${data.total}</strong> result${data.total === 1 ? '' : 's'}</span>` +
    `<span class="sep">|</span>` +
    `<span>net <strong class="${costMoneyClass(data.netCents)}">${costMoney(data.netCents)}</strong></span>` +
    (data.pageCount > 1 ? `<span class="sep">|</span><span>showing first ${data.perPage}</span>` : '');

  if (!costRows.length) {
    list.innerHTML = `<div class="cost-empty">${
      (document.getElementById('cost-f-status').value === 'uncategorized')
        ? 'Nothing left to sort. Every transaction has a category.'
        : 'Nothing matches those filters.'
    }</div>`;
    clearCostSelection();
    return;
  }

  const catOpts = (selected) => costCategories
    .map(c => `<option value="${c.id}"${c.id === selected ? ' selected' : ''}>${esc(c.name)}</option>`).join('');
  const projOpts = (selected) => costProjects
    .map(p => `<option value="${esc(p.id)}"${String(p.id) === String(selected) ? ' selected' : ''}>${esc(p.name)}</option>`).join('');

  list.innerHTML = `
    <table class="cost-table">
      <thead><tr>
        <th class="tick"><input type="checkbox" id="cost-check-all" onchange="toggleCostAll(this)"></th>
        <th>Date</th><th>Description</th><th class="num">Amount</th>
        <th>Category</th><th>Project</th><th>Set by</th><th></th>
      </tr></thead>
      <tbody>${costRows.map((r, i) => `
        <tr data-id="${r.id}" data-i="${i}" onclick="focusCostRow(${i})">
          <td class="tick"><input type="checkbox" class="cost-check" value="${r.id}" onchange="refreshCostBulk()"></td>
          <td>${r.date}</td>
          <td class="desc" title="${esc(r.description)}">${esc(r.description)}</td>
          <td class="num ${costMoneyClass(r.amount)}">${costMoney(r.amount)}</td>
          <td><select class="cost-cat" onchange="saveCostRow(${r.id})">
            <option value="">&mdash; none &mdash;</option>${catOpts(r.category_id)}
          </select></td>
          <td><select class="cost-proj" onchange="saveCostRow(${r.id})">
            <option value="">&mdash; none &mdash;</option>${projOpts(r.project_id)}
          </select></td>
          <td>
            <span class="cost-badge ${r.categorized_by || ''}">${r.categorized_by || 'unset'}</span>
            ${r.rule_match ? `<span class="cost-keys">${esc(r.rule_match)}</span>` : ''}
          </td>
          <td><button class="btn btn-ghost btn-sm" onclick="event.stopPropagation();openCostRuleModal(${r.id})">Rule</button></td>
        </tr>`).join('')}
      </tbody>
    </table>`;

  clearCostSelection();
}

function costRowEl(id) {
  return document.querySelector(`.cost-table tr[data-id="${id}"]`);
}

async function saveCostRow(id) {
  const tr = costRowEl(id);
  if (!tr) return;
  const categoryId = tr.querySelector('.cost-cat').value;
  const projectId = tr.querySelector('.cost-proj').value;

  try {
    const updated = await api('PATCH', '/api/transactions/' + id, {
      categoryId: categoryId === '' ? null : Number(categoryId),
      projectId: projectId === '' ? null : projectId,
    });
    const badge = tr.querySelector('.cost-badge');
    badge.textContent = updated.categorized_by || 'unset';
    badge.className = 'cost-badge ' + (updated.categorized_by || '');
    tr.classList.remove('saved');
    void tr.offsetWidth;
    tr.classList.add('saved');

    const row = costRows.find(r => r.id === id);
    if (row) { row.category_id = updated.category_id; row.project_id = updated.project_id; row.categorized_by = updated.categorized_by; }
  } catch (err) {
    toast('Save failed: ' + esc(err.message), 'error');
  }
}

// ── selection and bulk ────────────────────────────────────────────

function costChecks() { return Array.from(document.querySelectorAll('.cost-check')); }
function costSelectedIds() { return costChecks().filter(c => c.checked).map(c => Number(c.value)); }

function refreshCostBulk() {
  const bar = document.getElementById('cost-bulk');
  const count = costSelectedIds().length;
  if (bar) bar.hidden = count === 0;
  const label = document.getElementById('cost-bulk-count');
  if (label) label.textContent = String(count);
}

function toggleCostAll(box) {
  costChecks().forEach(c => { c.checked = box.checked; });
  refreshCostBulk();
}

function clearCostSelection() {
  costChecks().forEach(c => { c.checked = false; });
  const all = document.getElementById('cost-check-all');
  if (all) all.checked = false;
  refreshCostBulk();
}

async function applyCostBulk() {
  const ids = costSelectedIds();
  if (!ids.length) return;
  const categoryId = document.getElementById('cost-bulk-category').value;
  const projectId = document.getElementById('cost-bulk-project').value;
  if (categoryId === '' && projectId === '') {
    toast('Pick a category or project first', 'error');
    return;
  }
  try {
    const res = await api('POST', '/api/transactions/bulk', {
      ids,
      categoryId: categoryId === '' ? null : Number(categoryId),
      projectId: projectId === '' ? null : projectId,
    });
    toast(`Updated ${res.updated} transaction${res.updated === 1 ? '' : 's'}`);
    renderExpenses();
  } catch (err) {
    toast('Bulk update failed: ' + esc(err.message), 'error');
  }
}

// ── create rule from a transaction ────────────────────────────────

function openCostRuleModal(id) {
  const row = costRows.find(r => r.id === id);
  if (!row) return;
  costRuleRow = row;

  document.getElementById('cost-rule-source').textContent = 'From: ' + row.description;
  document.getElementById('cost-rule-match').value = costSuggest(row.description);
  document.getElementById('cost-rule-type').value = 'substring';
  document.getElementById('cost-rule-priority').value = '100';
  document.getElementById('cost-rule-preview').innerHTML = '';

  // Pre-select whatever the row already has, so "categorize it, then make
  // it stick" is one click.
  if (row.category_id) document.getElementById('cost-rule-category').value = row.category_id;
  document.getElementById('cost-rule-project').value = row.project_id || '';

  document.getElementById('cost-rule-modal').classList.add('open');
  const input = document.getElementById('cost-rule-match');
  input.focus();
  input.select();
}

function closeCostRuleModal() {
  document.getElementById('cost-rule-modal').classList.remove('open');
  costRuleRow = null;
}

function costRuleDraft() {
  return {
    matchValue: document.getElementById('cost-rule-match').value,
    matchType: document.getElementById('cost-rule-type').value,
    field: 'description',
  };
}

async function checkCostRule() {
  const out = document.getElementById('cost-rule-preview');
  const draft = costRuleDraft();
  if (!draft.matchValue.trim()) { toast('Enter some match text first', 'error'); return; }

  out.textContent = 'Checking...';
  try {
    const data = await api('POST', '/api/rules/preview', draft);
    if (!data.count) {
      out.innerHTML = `<strong>No matches</strong> among the ${data.pendingTotal} uncategorized transaction(s). Try shortening the match text.`;
      return;
    }
    const items = data.samples
      .map(s => `<li>${s.date} &mdash; ${esc(s.description)} <em class="${costMoneyClass(s.amount)}">${costMoney(s.amount)}</em></li>`)
      .join('');
    const more = data.count > data.samples.length
      ? `<li>&hellip; and ${data.count - data.samples.length} more</li>` : '';
    out.innerHTML = `<strong>Would categorize ${data.count}</strong> of ${data.pendingTotal} uncategorized transaction(s):<ul>${items}${more}</ul>`;
  } catch (err) {
    out.textContent = 'Preview failed: ' + err.message;
  }
}

async function saveCostRule() {
  const draft = costRuleDraft();
  if (!draft.matchValue.trim()) { toast('Enter some match text first', 'error'); return; }

  try {
    const res = await api('POST', '/api/rules', Object.assign(draft, {
      categoryId: Number(document.getElementById('cost-rule-category').value),
      projectId: document.getElementById('cost-rule-project').value || null,
      priority: Number(document.getElementById('cost-rule-priority').value) || 100,
      applyNow: true,
    }));
    closeCostRuleModal();
    toast(`Rule created &mdash; categorized ${res.categorized} transaction${res.categorized === 1 ? '' : 's'}`);
    renderExpenses();
  } catch (err) {
    toast('Could not create rule: ' + esc(err.message), 'error');
  }
}

// ── rules screen ──────────────────────────────────────────────────

async function renderCostRules() {
  const list = document.getElementById('cost-rules-list');
  if (!list) return;

  let rules;
  try {
    rules = await api('GET', '/api/rules');
  } catch (err) {
    list.innerHTML = `<div class="cost-empty">Could not load: ${esc(err.message)}</div>`;
    return;
  }

  if (!rules.length) {
    list.innerHTML = '<div class="cost-empty">No rules yet. Create one from a transaction on the Review screen.</div>';
    return;
  }

  list.innerHTML = `
    <table class="cost-table">
      <thead><tr>
        <th class="num">Priority</th><th>Match</th><th>Type</th>
        <th>Category</th><th>Project</th><th class="num">Fired</th><th>Active</th><th></th>
      </tr></thead>
      <tbody>${rules.map(r => {
        const project = costProjects.find(p => String(p.id) === String(r.project_id));
        return `
        <tr data-id="${r.id}" style="${r.active ? '' : 'opacity:.55;'}">
          <td class="num"><input type="number" value="${r.priority}" min="0" step="1"
              style="width:64px;" onchange="updateCostRule(${r.id}, { priority: Number(this.value) })"></td>
          <td><code>${esc(r.match_value)}</code></td>
          <td>${esc(r.match_type)}</td>
          <td>${esc(r.category_name || '')}</td>
          <td>${project ? esc(project.name) : '&mdash;'}</td>
          <td class="num">${r.fired}</td>
          <td><input type="checkbox" ${r.active ? 'checked' : ''}
              onchange="updateCostRule(${r.id}, { active: this.checked })"></td>
          <td><button class="btn btn-danger btn-sm" onclick="deleteCostRule(${r.id}, '${esc(r.match_value).replace(/'/g, "\\'")}')">Delete</button></td>
        </tr>`; }).join('')}
      </tbody>
    </table>`;
}

async function updateCostRule(id, patch) {
  try {
    await api('PATCH', '/api/rules/' + id, patch);
    toast('Rule updated');
    renderCostRules();
  } catch (err) {
    toast('Save failed: ' + esc(err.message), 'error');
  }
}

async function deleteCostRule(id, label) {
  if (!confirm(`Delete the rule for ${label}?\n\nTransactions it already categorized keep their category.`)) return;
  try {
    await api('DELETE', '/api/rules/' + id);
    toast('Rule deleted');
    renderCostRules();
  } catch (err) {
    toast('Delete failed: ' + esc(err.message), 'error');
  }
}

// ── import ────────────────────────────────────────────────────────

async function runCostImport() {
  const input = document.getElementById('cost-file');
  const out = document.getElementById('cost-import-result');
  const file = input.files && input.files[0];
  if (!file) { toast('Choose a CSV file first', 'error'); return; }

  const dryRun = document.getElementById('cost-dry').checked;
  out.innerHTML = '<p style="color:var(--muted);">Reading...</p>';

  let text;
  try {
    text = await file.text();
  } catch (err) {
    out.innerHTML = `<p class="cost-out">Could not read the file: ${esc(err.message)}</p>`;
    return;
  }

  try {
    const r = await api('POST', '/api/costing/import', { filename: file.name, text, dryRun });
    const errorList = (r.errors && r.errors.length)
      ? `<h4>Rows that could not be read (${r.errors.length})</h4><ul>${
          r.errors.slice(0, 10).map(e => `<li>line ${e.lineNumber} &mdash; ${esc(e.reason)}</li>`).join('')}</ul>`
      : '';

    out.innerHTML = `
      <h4 style="margin-bottom:6px;">${dryRun ? '[dry run] ' : ''}${esc(file.name)}</h4>
      <div class="cost-stats">
        <div class="cost-stat"><b>${r.imported}</b><span>imported</span></div>
        <div class="cost-stat"><b>${r.skippedExisting + r.skippedDuplicateInFile}</b><span>skipped as duplicates</span></div>
        <div class="cost-stat"><b>${r.categorized}</b><span>auto-categorized</span></div>
        <div class="cost-stat"><b>${r.unmatched}</b><span>need a rule</span></div>
      </div>
      <p style="color:var(--muted);font-size:13px;">
        ${r.parsed} row${r.parsed === 1 ? '' : 's'} parsed &middot; net total imported
        <span class="${costMoneyClass(r.importedCents)}">${costMoney(r.importedCents)}</span>
      </p>
      ${r.ruleHits && r.ruleHits.length
        ? `<h4>Rules that fired</h4><ul>${r.ruleHits.map(h => `<li><strong>${h.count}&times;</strong> ${esc(h.label)}</li>`).join('')}</ul>`
        : ''}
      ${errorList}
      ${dryRun
        ? '<p class="cost-out">Nothing was saved. Untick dry run to import for real.</p>'
        : '<p><button class="btn btn-primary btn-sm" onclick="showCostView(\'review\')">Review the pile &rarr;</button></p>'}`;

    if (!dryRun) {
      const pile = document.getElementById('cost-pile');
      const fresh = await api('GET', '/api/transactions');
      if (pile) pile.textContent = `${fresh.uncategorized} still uncategorized`;
    }
  } catch (err) {
    out.innerHTML = `<p class="cost-out">${esc(err.message)}</p>`;
  }
}

// ── keyboard ──────────────────────────────────────────────────────
// Reviewing a month of bank rows is a keyboard job; the mouse is the slow path.

function focusCostRow(i) {
  const rows = Array.from(document.querySelectorAll('.cost-table tr[data-i]'));
  if (!rows.length) return;
  costFocus = Math.max(0, Math.min(rows.length - 1, i));
  rows.forEach(r => r.classList.remove('focused'));
  const row = rows[costFocus];
  row.classList.add('focused');
  row.scrollIntoView({ block: 'nearest' });
}

document.addEventListener('keydown', function (e) {
  const panel = document.getElementById('panel-expenses');
  if (!panel || !panel.classList.contains('active')) return;
  if (e.ctrlKey || e.altKey || e.metaKey) return;

  const el = document.activeElement;
  const typing = el && ['INPUT', 'SELECT', 'TEXTAREA'].includes(el.tagName);
  const modalOpen = document.getElementById('cost-rule-modal').classList.contains('open');

  if (e.key === 'Escape') {
    if (modalOpen) closeCostRuleModal();
    else if (typing) el.blur();
    else clearCostSelection();
    return;
  }
  if (typing || modalOpen) return;

  if (e.key === '/') {
    const search = document.getElementById('cost-f-q');
    if (search) { e.preventDefault(); search.focus(); search.select(); }
    return;
  }

  const rows = Array.from(document.querySelectorAll('.cost-table tr[data-i]'));
  if (!rows.length) return;
  const current = costFocus >= 0 ? rows[costFocus] : null;

  switch (e.key) {
    case 'j': case 'ArrowDown': e.preventDefault(); focusCostRow(costFocus + 1); break;
    case 'k': case 'ArrowUp':   e.preventDefault(); focusCostRow(costFocus < 0 ? 0 : costFocus - 1); break;
    case 'x': {
      if (!current) { focusCostRow(0); break; }
      e.preventDefault();
      const box = current.querySelector('.cost-check');
      if (box) { box.checked = !box.checked; refreshCostBulk(); }
      break;
    }
    case 'c': {
      if (!current) { focusCostRow(0); break; }
      e.preventDefault();
      current.querySelector('.cost-cat')?.focus();
      break;
    }
    case 'p': {
      if (!current) { focusCostRow(0); break; }
      e.preventDefault();
      current.querySelector('.cost-proj')?.focus();
      break;
    }
    case 'r': {
      if (!current) { focusCostRow(0); break; }
      e.preventDefault();
      openCostRuleModal(Number(current.dataset.id));
      break;
    }
    case 'a': {
      const all = document.getElementById('cost-check-all');
      if (all) { e.preventDefault(); all.checked = !all.checked; toggleCostAll(all); }
      break;
    }
    default: break;
  }
});

// ── profit & loss ─────────────────────────────────────────────────
// Billed and received are never added together: an invoice is what you
// asked for, a deposit is what turned up, and the gap is what is owed.

function costBar(percent, over) {
  const width = Math.min(100, Math.max(0, percent || 0));
  const colour = over ? 'var(--danger)' : 'var(--success)';
  return `<div style="height:6px;border-radius:3px;background:var(--border);overflow:hidden;margin-top:4px;">
            <div style="height:100%;width:${width}%;background:${colour};"></div>
          </div>`;
}

async function renderCostPnl() {
  const body = document.getElementById('cost-pnl-body');
  if (!body) return;

  let data;
  try {
    data = await api('GET', '/api/pnl');
  } catch (err) {
    body.innerHTML = `<div class="cost-empty">Could not load: ${esc(err.message)}</div>`;
    return;
  }

  if (!data.projects.length) {
    body.innerHTML = `<div class="cost-empty">
      No projects yet. Add one on the Projects tab, then tag transactions to it here.
    </div>`;
    return;
  }

  const rows = data.projects.map(p => {
    const budget = p.budgetCents === null
      ? '<span style="color:var(--muted);">&mdash;</span>'
      : `${costMoney(p.budgetCents)}
         <span class="cost-keys">${p.budgetUsedPercent}% used</span>
         ${costBar(p.budgetUsedPercent, p.overBudget)}`;

    const outstanding = p.outstandingCents === null
      ? '<span style="color:var(--muted);">&mdash;</span>'
      : `<span class="${p.outstandingCents > 0 ? 'cost-out' : ''}">${costMoney(p.outstandingCents)}</span>`;

    return `
      <tr data-id="${esc(p.id)}">
        <td>
          <strong>${esc(p.name)}</strong>
          ${p.client ? `<div class="cost-keys">${esc(p.client)}</div>` : ''}
          ${p.overBudget ? '<div class="cost-out cost-keys">over budget</div>' : ''}
        </td>
        <td class="num">${costMoney(p.billedCents)}<div class="cost-keys">${p.billedCount} invoice${p.billedCount === 1 ? '' : 's'}</div></td>
        <td class="num cost-in">${costMoney(p.receivedCents)}</td>
        <td class="num">${outstanding}</td>
        <td class="num cost-out">${costMoney(p.spentCents)}<div class="cost-keys">${p.transactionCount} txn</div></td>
        <td class="num"><strong class="${costMoneyClass(p.netCents)}">${costMoney(p.netCents)}</strong></td>
        <td class="num">${budget}</td>
        <td><button class="btn btn-ghost btn-sm" onclick="showCostPnlDetail('${esc(p.id)}')">Breakdown</button></td>
      </tr>`;
  }).join('');

  const u = data.untagged;
  const untaggedRow = u.transactionCount
    ? `<tr style="border-top:2px solid var(--border);">
         <td><em>Not tagged to a job</em><div class="cost-keys">overhead, or not sorted yet</div></td>
         <td class="num">&mdash;</td>
         <td class="num cost-in">${costMoney(u.receivedCents)}</td>
         <td class="num">&mdash;</td>
         <td class="num cost-out">${costMoney(u.spentCents)}<div class="cost-keys">${u.transactionCount} txn</div></td>
         <td class="num"><strong class="${costMoneyClass(u.netCents)}">${costMoney(u.netCents)}</strong></td>
         <td class="num">&mdash;</td><td></td>
       </tr>` : '';

  body.innerHTML = `
    <div class="cost-scroll">
      <table class="cost-table">
        <thead><tr>
          <th>Job</th><th class="num">Billed</th><th class="num">Received</th>
          <th class="num">Owed</th><th class="num">Spent</th><th class="num">Net</th>
          <th class="num">Budget</th><th></th>
        </tr></thead>
        <tbody>
          ${rows}
          ${untaggedRow}
        </tbody>
        <tfoot><tr style="border-top:2px solid var(--border);font-weight:600;">
          <td>All jobs</td>
          <td class="num">${costMoney(data.totals.billedCents)}</td>
          <td class="num cost-in">${costMoney(data.totals.receivedCents)}</td>
          <td class="num">&mdash;</td>
          <td class="num cost-out">${costMoney(data.totals.spentCents)}</td>
          <td class="num"><strong class="${costMoneyClass(data.totals.netCents)}">${costMoney(data.totals.netCents)}</strong></td>
          <td class="num">&mdash;</td><td></td>
        </tr></tfoot>
      </table>
    </div>
    <div id="cost-pnl-detail"></div>`;
}

async function showCostPnlDetail(projectId) {
  const holder = document.getElementById('cost-pnl-detail');
  if (!holder) return;
  holder.innerHTML = '<p style="color:var(--muted);">Loading...</p>';

  try {
    const d = await api('GET', '/api/pnl/' + encodeURIComponent(projectId));
    if (!d.categories.length) {
      holder.innerHTML = `<div class="cost-preview"><strong>${esc(d.name)}</strong> &mdash; nothing spent on it yet.</div>`;
      return;
    }
    const worst = Math.abs(d.categories[0].cents) || 1;
    holder.innerHTML = `
      <div class="cost-preview">
        <strong>${esc(d.name)}</strong> &mdash; where the money went
        <table class="cost-table" style="margin-top:8px;">
          <tbody>${d.categories.map(c => `
            <tr>
              <td>${esc(c.category)}</td>
              <td class="num cost-out">${costMoney(c.cents)}</td>
              <td class="num cost-keys">${c.rows} txn</td>
              <td style="width:40%;">${costBar(Math.round(Math.abs(c.cents) / worst * 100), false)}</td>
            </tr>`).join('')}
          </tbody>
        </table>
      </div>`;
  } catch (err) {
    holder.innerHTML = `<p class="cost-out">${esc(err.message)}</p>`;
  }
}

/**
 * Wipe the imported bank data.
 *
 * Two confirmations, because there is no undo and the rows behind it are
 * real receipts. Categories and rules are kept so the next import still
 * files itself.
 */
async function clearExpenses() {
  if (!confirm('Delete every imported transaction?\n\nYour categories and rules are kept. This cannot be undone.')) return;
  if (!confirm('Last check — this permanently removes all expense data.')) return;

  try {
    const { deleted } = await api('DELETE', '/api/transactions');
    toast(`Cleared ${deleted} transaction${deleted === 1 ? '' : 's'}.`, 'success');
    await openExpenses();
  } catch (err) {
    toast('Could not clear it: ' + esc(err.message), 'error');
  }
}
