// ── Client CRUD ───────────────────────────────────────────────────
async function saveClient(e) {
  e.preventDefault();
  const btn    = document.getElementById('client-submit-btn');
  const editId = document.getElementById('c-edit-id').value;
  btn.disabled = true;
  btn.textContent = 'Saving…';

  const payload = {
    name:    document.getElementById('c-name').value.trim(),
    company: document.getElementById('c-company').value.trim(),
    phone:   document.getElementById('c-phone').value.trim(),
    email:   document.getElementById('c-email').value.trim(),
    address: document.getElementById('c-address').value.trim(),
    notes:   document.getElementById('c-notes').value.trim(),
  };

  try {
    let result;
    if (editId) {
      result = await api('PUT', `/api/clients/${editId}`, payload);
      clients = clients.map(c => c.id === editId ? result : c);
    } else {
      result = await api('POST', '/api/clients', payload);
      clients.push(result);
    }
    closeClientModal();
    renderLog();
    toast(editId ? 'Client updated' : '✓ Client added');
  } catch (err) {
    toast('Error saving client: ' + err.message, 'error');
  } finally {
    btn.disabled = false;
    btn.textContent = editId ? 'Update Client' : 'Save Client';
  }
}

function openClientModal() {
  cancelClientEdit();
  document.getElementById('client-modal').classList.add('open');
  document.getElementById('c-name').focus();
}

function closeClientModal() {
  document.getElementById('client-modal').classList.remove('open');
  cancelClientEdit();
}

function editClient(id) {
  const c = clients.find(x => x.id === id);
  if (!c) return;
  document.getElementById('c-edit-id').value = c.id;
  document.getElementById('c-name').value    = c.name || '';
  document.getElementById('c-company').value = c.company || '';
  document.getElementById('c-phone').value   = c.phone || '';
  document.getElementById('c-email').value   = c.email || '';
  document.getElementById('c-address').value = c.address || '';
  document.getElementById('c-notes').value   = c.notes || '';
  document.getElementById('client-form-title').textContent = 'Edit Client';
  document.getElementById('client-submit-btn').textContent = 'Update Client';
  document.getElementById('client-modal').classList.add('open');
}

async function deleteClient(id) {
  const c = clients.find(x => x.id === id);
  if (!confirm(`Delete client "${c?.name || ''}"? This won't delete their jobs.`)) return;
  try {
    await api('DELETE', `/api/clients/${id}`);
    clients = clients.filter(x => x.id !== id);
    updateClientDatalist();
    renderLog();
    toast('Client deleted');
  } catch (e) {
    toast('Error deleting client', 'error');
  }
}

function cancelClientEdit() {
  document.getElementById('client-form').reset();
  document.getElementById('c-edit-id').value = '';
  document.getElementById('client-form-title').textContent    = 'Add New Client';
  document.getElementById('client-submit-btn').textContent    = 'Save Client';
  document.getElementById('client-submit-btn').disabled       = false;
}


