// ── Tasks ─────────────────────────────────────────────────────────
async function loadTasksData() { try { tasks = await api('GET', '/api/tasks'); } catch (_) {} }

function openTaskModal() {
  cancelTaskEdit();
  document.getElementById('t-job').innerHTML = `<option value="">-- None --</option>` + jobs.map(j => `<option value="${j.id}">${esc(j.name)} — ${esc(j.client)}</option>`).join('');
  document.getElementById('t-date').value = todayStr();
  document.getElementById('task-modal').classList.add('open');
  document.getElementById('t-title').focus();
}
function closeTaskModal() { document.getElementById('task-modal').classList.remove('open'); cancelTaskEdit(); }
function cancelTaskEdit() {
  document.getElementById('task-form').reset();
  document.getElementById('t-edit-id').value = '';
  document.getElementById('t-freq-wrap').style.display = 'none';
  document.getElementById('t-time').style.display = '';
  document.getElementById('t-time-custom').style.display = 'none';
  document.getElementById('t-time-custom').value = '';
  document.getElementById('task-form-title').textContent = 'New Task';
  document.getElementById('task-submit-btn').textContent = 'Save Task';
}
document.getElementById('task-modal')?.addEventListener('click', function(e) { if (e.target === this) closeTaskModal(); });

async function saveTask(e) {
  e.preventDefault();
  const editId = document.getElementById('t-edit-id').value;
  const payload = {
    title: document.getElementById('t-title').value.trim(),
    category: document.getElementById('t-category').value,
    priority: document.getElementById('t-priority').value,
    jobId: document.getElementById('t-job').value,
    jobName: jobs.find(j => j.id === document.getElementById('t-job').value)?.name || '',
    assignedTo: document.getElementById('t-assigned').value || sessionStorage.getItem('irb_user'),
    date: document.getElementById('t-date').value,
    time: (document.getElementById('t-time').value === 'custom' ? document.getElementById('t-time-custom').value : document.getElementById('t-time').value) || '09:00',
    notes: document.getElementById('t-notes').value.trim(),
    recurring: document.getElementById('t-recurring').value === 'yes',
    recurFreq: document.getElementById('t-freq').value,
    status: editId ? undefined : 'todo',
  };
  try {
    let result;
    if (editId) { result = await api('PUT', `/api/tasks/${editId}`, payload); tasks = tasks.map(t => t.id === editId ? result : t); }
    else { result = await api('POST', '/api/tasks', payload); tasks.push(result); }
    closeTaskModal(); renderTasks(); renderOverview(); renderCalView(); toast(editId ? 'Task updated' : 'Task added');
  } catch (err) { toast('Error: ' + err.message, 'error'); }
}

function editTask(id) {
  const t = tasks.find(x => x.id === id); if (!t) return;
  openTaskModal();
  document.getElementById('t-edit-id').value = t.id;
  document.getElementById('t-title').value = t.title || '';
  document.getElementById('t-category').value = t.category || 'personal';
  document.getElementById('t-priority').value = t.priority || 'normal';
  document.getElementById('t-job').value = t.jobId || '';
  document.getElementById('t-assigned').value = t.assignedTo || '';
  document.getElementById('t-date').value = t.date || '';
  // If the saved time matches a preset option, select it; otherwise show custom input
  const timeSelect = document.getElementById('t-time');
  const hasPreset = [...timeSelect.options].some(o => o.value === t.time);
  if (t.time && !hasPreset) {
    timeSelect.value = 'custom';
    timeSelect.style.display = 'none';
    document.getElementById('t-time-custom').style.display = '';
    document.getElementById('t-time-custom').value = t.time;
  } else {
    timeSelect.value = t.time || '';
  }
  document.getElementById('t-notes').value = t.notes || '';
  document.getElementById('t-recurring').value = t.recurring ? 'yes' : 'no';
  document.getElementById('t-freq').value = t.recurFreq || 'weekly';
  document.getElementById('t-freq-wrap').style.display = t.recurring ? '' : 'none';
  document.getElementById('task-form-title').textContent = 'Edit Task';
  document.getElementById('task-submit-btn').textContent = 'Update Task';
}

async function toggleTask(id) {
  const t = tasks.find(x => x.id === id); if (!t) return;
  try { const r = await api('PUT', `/api/tasks/${id}`, { status: t.status === 'done' ? 'todo' : 'done' }); tasks = tasks.map(x => x.id === id ? r : x); renderTasks(); renderOverview(); renderCalView(); } catch (err) { toast('Error: ' + err.message, 'error'); }
}

async function deleteTask(id) {
  if (!confirm('Delete this task?')) return;
  await api('DELETE', `/api/tasks/${id}`); tasks = tasks.filter(t => t.id !== id); renderTasks(); renderOverview(); renderCalView(); toast('Task deleted');
}

function renderTasks() {
  const search = (document.getElementById('task-search')?.value || '').toLowerCase();
  const filter = document.getElementById('task-filter')?.value || 'active';
  const category = document.getElementById('task-category')?.value || 'all';
  const today = todayStr();
  let list = [...tasks];
  if (filter === 'active') list = list.filter(t => t.status !== 'done');
  if (filter === 'todo') list = list.filter(t => t.status === 'todo');
  if (filter === 'done') list = list.filter(t => t.status === 'done');
  if (category === 'personal') list = list.filter(t => t.category === 'personal');
  if (category === 'job') list = list.filter(t => t.category === 'job' || t.jobId);
  if (category === 'reminder') list = list.filter(t => t.category === 'reminder');
  if (category === 'recurring') list = list.filter(t => t.recurring);
  if (search) list = list.filter(t => (t.title||'').toLowerCase().includes(search) || (t.notes||'').toLowerCase().includes(search) || (t.jobName||'').toLowerCase().includes(search));
  list.sort((a, b) => {
    if (a.status === 'done' && b.status !== 'done') return 1;
    if (a.status !== 'done' && b.status === 'done') return -1;
    const aO = a.date && a.date < today && a.status !== 'done';
    const bO = b.date && b.date < today && b.status !== 'done';
    if (aO && !bO) return -1; if (!aO && bO) return 1;
    if (a.date && b.date) return a.date.localeCompare(b.date);
    if (a.date) return -1; return 1;
  });
  const el = document.getElementById('task-list');
  if (!list.length) { el.innerHTML = `<div class="empty-state"><p>No tasks. Click + New Task to add one.</p></div>`; return; }
  const catLbl = { personal:'Personal', job:'Job', reminder:'Reminder' };
  const catCls = { personal:'personal', job:'job', reminder:'reminder' };
  el.innerHTML = list.map(t => {
    const isDone = t.status === 'done';
    const isOverdue = t.date && t.date < today && !isDone;
    const isHigh = t.priority === 'high';
    return `<div class="task-card ${isDone?'done':''} ${isHigh&&!isDone?'high':''}">
      <div class="task-check ${isDone?'checked':''}" onclick="toggleTask('${t.id}')"></div>
      <div class="task-card-info">
        <div class="task-title">${esc(t.title)}</div>
        <div class="task-meta">
          <span class="task-badge ${catCls[t.category]||'personal'}">${catLbl[t.category]||t.category}</span>
          ${t.recurring?'<span class="task-badge recurring">Recurring</span>':''}
          ${isHigh?'<span class="task-badge high-pri">High</span>':''}
          ${isOverdue?'<span class="task-badge overdue">Overdue</span>':''}
          ${t.date?`<span>${formatDate(t.date)}</span>`:''}
          ${t.time?`<span>${formatTime(t.time)}</span>`:''}
          ${t.jobName?`<span>Job: ${esc(t.jobName)}</span>`:''}
          ${t.notes?`<span>${esc(t.notes)}</span>`:''}
        </div>
      </div>
      <div style="display:flex;gap:4px;flex-shrink:0;">
        <button class="btn btn-ghost btn-sm" onclick="editTask('${t.id}')">Edit</button>
        <button class="btn btn-danger btn-sm" onclick="deleteTask('${t.id}')">Del</button>
      </div>
    </div>`;
  }).join('');
}

