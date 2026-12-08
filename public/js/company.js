// ── Company ───────────────────────────────────────────────────────
// What the assistant knows without being told. Editing this changes how it
// writes every document, so the screen shows the prompt it produces rather
// than hiding it.

let companyProfile = null;
let companyTemplates = [];

const TEMPLATE_KINDS = [
  ['invoice', 'Invoice / statement'],
  ['change_order', 'Change order'],
  ['estimate', 'Estimate / quote'],
  ['contract', 'Contract'],
  ['other', 'Other'],
];

async function openCompany() {
  try {
    const data = await api('GET', '/api/company');
    companyProfile = data.company;
    companyTemplates = data.templates || [];
    renderCompany(data);
  } catch (err) {
    toast('Could not load company settings: ' + esc(err.message), 'error');
  }
}

function renderCompany(data) {
  const p = companyProfile || {};
  document.getElementById('co-name').value = p.name || '';
  document.getElementById('co-address').value = p.address || '';
  document.getElementById('co-phone').value = p.phone || '';
  document.getElementById('co-email').value = p.email || '';
  document.getElementById('co-license').value = p.license || '';
  document.getElementById('co-footer').value = p.footer || '';

  const bank = p.bank || {};
  document.getElementById('co-payto').value = bank.payTo || '';
  document.getElementById('co-acctname').value = bank.accountName || '';
  document.getElementById('co-routing').value = bank.routingNumber || '';
  document.getElementById('co-acctno').value = bank.accountNumber || '';

  const ai = document.getElementById('co-ai-state');
  if (ai) {
    ai.innerHTML = '<span class="pill approved" style="background:var(--green);color:var(--primary);">AI: Demo mode (scripted responses)</span>';
  }

  renderCompanyWording();
  renderTemplates();
}

/** The legal paragraphs, shown read-only. They came off signed documents;
 *  retyping one by hand is how a change order stops being an authorisation. */
function renderCompanyWording() {
  const w = companyProfile?.wording || {};
  document.getElementById('co-wording').innerHTML = `
    <div class="co-wording-item">
      <div class="lbl">Change order — authorisation</div>
      <div class="txt">${esc(w.changeOrderAuthorisation || '')}</div>
    </div>
    <div class="co-wording-item">
      <div class="lbl">Change order — acceptance</div>
      <div class="txt">${esc(w.changeOrderAcceptance || '')}</div>
    </div>`;
}

async function saveCompany() {
  const patch = {
    name: document.getElementById('co-name').value.trim(),
    address: document.getElementById('co-address').value.trim(),
    phone: document.getElementById('co-phone').value.trim(),
    email: document.getElementById('co-email').value.trim(),
    license: document.getElementById('co-license').value.trim(),
    footer: document.getElementById('co-footer').value.trim(),
    bank: {
      payTo: document.getElementById('co-payto').value.trim(),
      accountName: document.getElementById('co-acctname').value.trim(),
      routingNumber: document.getElementById('co-routing').value.trim(),
      accountNumber: document.getElementById('co-acctno').value.trim(),
    },
  };
  try {
    companyProfile = await api('PUT', '/api/company', patch);
    toast('Saved. New documents will use these details.', 'success');
  } catch (err) {
    toast('Could not save: ' + esc(err.message), 'error');
  }
}

// ── Templates ─────────────────────────────────────────────────────

function renderTemplates() {
  const el = document.getElementById('tpl-list');
  if (!el) return;

  if (!companyTemplates.length) {
    el.innerHTML = `<div class="tpl-empty">
      No templates yet. Upload a real invoice or change order and the assistant
      will read its layout and follow it.
    </div>`;
    return;
  }

  el.innerHTML = companyTemplates.map((t) => {
    const kind = TEMPLATE_KINDS.find(([k]) => k === t.kind)?.[1] || t.kind;
    return `<div class="tpl-row">
      <div class="tpl-main">
        <div class="tpl-name">${esc(t.label || t.filename)}</div>
        <div class="tpl-meta">${esc(kind)} &middot; ${esc(t.filename)}${t.shape ? ' &middot; layout read' : ''}</div>
      </div>
      <button class="btn btn-sm btn-danger-ghost" onclick="deleteTemplate('${esc(t.id)}')">Remove</button>
    </div>`;
  }).join('');
}

/**
 * Upload a template. Word and Excel files are refused with an explanation
 * rather than accepted and silently misread - the model cannot see inside a
 * .docx, so a document it could not read would quietly do nothing.
 */
async function uploadTemplate() {
  const input = document.getElementById('tpl-file');
  const file = input.files?.[0];
  if (!file) { toast('Pick a file first.', 'error'); return; }

  const status = document.getElementById('tpl-status');
  status.textContent = 'Reading the layout…';

  try {
    const data = await new Promise((resolve, reject) => {
      const r = new FileReader();
      r.onload = () => resolve(String(r.result).split(',')[1]);
      r.onerror = () => reject(new Error('Could not read that file'));
      r.readAsDataURL(file);
    });

    await api('POST', '/api/templates', {
      filename: file.name,
      data,
      kind: document.getElementById('tpl-kind').value,
      label: document.getElementById('tpl-label').value.trim() || undefined,
    });

    input.value = '';
    document.getElementById('tpl-label').value = '';
    status.textContent = '';
    toast('Template added. The assistant has read its layout.', 'success');
    await openCompany();
  } catch (err) {
    status.textContent = '';
    toast(err.message, 'error');
  }
}

async function deleteTemplate(id) {
  if (!confirm('Remove this template? The assistant will stop following it.')) return;
  try {
    await api('DELETE', '/api/templates/' + id);
    await openCompany();
  } catch (err) {
    toast('Could not remove: ' + esc(err.message), 'error');
  }
}

/** Show exactly what the assistant is told. No hidden instructions. */
async function showCompanyPrompt() {
  try {
    const { prompt } = await api('GET', '/api/company/prompt');
    const el = document.getElementById('co-prompt');
    const open = el.style.display !== 'none' && el.textContent;
    el.textContent = prompt;
    el.style.display = open ? 'none' : 'block';
  } catch (err) {
    toast('Could not load the prompt: ' + esc(err.message), 'error');
  }
}
