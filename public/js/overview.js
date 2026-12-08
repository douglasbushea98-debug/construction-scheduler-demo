// ── Render jobs ───────────────────────────────────────────────────
// ── Overview (combined jobs + tasks) ──────────────────────────────
let completedSubFilter = 'all';

function setOverviewFilter(f) {
  overviewFilter = f;
  if (f !== 'completed') completedSubFilter = 'all';
  document.querySelectorAll('#ov-show-all,#ov-show-jobs,#ov-show-tasks,#ov-show-completed,#ov-show-projects,#ov-show-overdue').forEach(b => b?.classList.remove('active'));
  document.getElementById('ov-show-' + f)?.classList.add('active');

  // Sync calendar filter
  calFilter = f;
  document.querySelectorAll('#cal-filter-all,#cal-filter-jobs,#cal-filter-tasks,#cal-filter-completed,#cal-filter-projects,#cal-filter-overdue').forEach(b => b?.classList.remove('active'));
  document.getElementById('cal-filter-' + calFilter)?.classList.add('active');
  const calPanel = document.getElementById('panel-calendar');
  if (calPanel && calPanel.classList.contains('active')) renderCalView();

  renderOverview();
}

function setCompletedSubFilter(f) {
  completedSubFilter = f;
  renderOverview();
}

function setCalFilter(f) {
  calFilter = f;
  document.querySelectorAll('#cal-filter-all,#cal-filter-jobs,#cal-filter-tasks,#cal-filter-completed,#cal-filter-projects,#cal-filter-overdue').forEach(b => b?.classList.remove('active'));
  document.getElementById('cal-filter-' + f)?.classList.add('active');
  // Sync overview filter buttons
  overviewFilter = f;
  if (f !== 'completed') completedSubFilter = 'all';
  document.querySelectorAll('#ov-show-all,#ov-show-jobs,#ov-show-tasks,#ov-show-completed,#ov-show-projects,#ov-show-overdue').forEach(b => b?.classList.remove('active'));
  document.getElementById('ov-show-' + f)?.classList.add('active');
  renderCalView();
}

function renderProjectsOverview() {
  const search = (document.getElementById('search')?.value || '').toLowerCase();
  const el = document.getElementById('job-list');
  if (!el) return;

  let list = [...projects];
  if (search) list = list.filter(p =>
    (p.name || '').toLowerCase().includes(search) ||
    (p.clientName || '').toLowerCase().includes(search) ||
    (p.description || '').toLowerCase().includes(search)
  );

  if (!list.length) {
    el.innerHTML = `<div class="empty-state"><p>No projects found. Create one in the Projects tab.</p></div>`;
    return;
  }

  const statusColors = { active: 'var(--success)', 'on-hold': 'orange', completed: 'var(--muted)' };
  const jobsByProject = new Map();
  for (const j of jobs) {
    if (!jobsByProject.has(j.projectId)) jobsByProject.set(j.projectId, []);
    jobsByProject.get(j.projectId).push(j);
  }
  el.innerHTML = list.map(proj => {
    const projJobs = jobsByProject.get(proj.id) || [];
    return `<div class="card" style="margin-bottom:12px;">
      <div style="display:flex;justify-content:space-between;align-items:center;">
        <div>
          <div style="font-weight:700;">${esc(proj.name)}</div>
          <div style="font-size:0.82rem;color:var(--muted);">
            ${proj.clientName ? esc(proj.clientName) + ' &middot; ' : ''}
            <span style="color:${statusColors[proj.status] || 'var(--muted)'};">${esc(proj.status || 'active')}</span>
            &middot; ${projJobs.length} job(s)
          </div>
          ${proj.description ? `<div style="font-size:0.82rem;margin-top:4px;">${esc(proj.description)}</div>` : ''}
        </div>
        <button class="btn btn-ghost btn-sm" onclick="showTab('projects')">View</button>
      </div>
      ${projJobs.length ? `
        <div style="margin-top:10px;padding-top:8px;border-top:1px solid var(--border);">
          ${projJobs.slice(0, 5).map(j => `
            <div style="display:flex;justify-content:space-between;font-size:0.82rem;padding:3px 0;">
              <span>${esc(j.name)} — ${esc(j.client)}</span>
              <span style="color:var(--muted);">${j.date ? formatDate(j.date) : ''}</span>
            </div>`).join('')}
          ${projJobs.length > 5 ? `<div style="font-size:0.78rem;color:var(--muted);margin-top:4px;">+${projJobs.length - 5} more</div>` : ''}
        </div>` : ''}
    </div>`;
  }).join('');
}

function renderOverview() {
  const search = (document.getElementById('search')?.value || '').toLowerCase();
  const filter = document.getElementById('filter-status')?.value || 'all';
  const today  = todayStr();
  const isCompleted = overviewFilter === 'completed';
  const isOverdue   = overviewFilter === 'overdue';

  if (overviewFilter === 'projects') {
    const filterBar = document.querySelector('#panel-jobs .filter-bar');
    if (filterBar) filterBar.style.display = 'none';
    renderProjectsOverview();
    return;
  }

  // Show/hide date filter — not useful in Completed or Overdue view
  const filterBar = document.querySelector('#panel-jobs .filter-bar');
  if (filterBar) filterBar.style.display = (isCompleted || isOverdue) ? 'none' : '';

  // Build combined list
  let items = [];

  if (isOverdue) {
    // ── Overdue view: jobs and tasks past their date, not yet completed ──
    let jobList = jobs.filter(j => j.jobStatus !== 'completed' && j.date && j.date < today);
    if (search) jobList = jobList.filter(j => j.name.toLowerCase().includes(search) || j.client.toLowerCase().includes(search) || (j.address||'').toLowerCase().includes(search));
    jobList.forEach(j => items.push({ type: 'job', date: j.date, time: j.time || '', data: j }));

    let taskList = tasks.filter(t => t.status !== 'done' && t.date && t.date < today);
    if (search) taskList = taskList.filter(t => (t.title||'').toLowerCase().includes(search) || (t.notes||'').toLowerCase().includes(search));
    taskList.forEach(t => items.push({ type: 'task', date: t.date, time: t.time || '', data: t }));
  } else if (isCompleted) {
    // ── Completed view: only completed jobs + done tasks ──
    const subF = completedSubFilter;
    if (subF !== 'tasks') {
      let jobList = jobs.filter(j => j.jobStatus === 'completed');
      if (search) jobList = jobList.filter(j => j.name.toLowerCase().includes(search) || j.client.toLowerCase().includes(search) || (j.address||'').toLowerCase().includes(search));
      jobList.forEach(j => items.push({ type: 'job', date: j.date, time: j.time, data: j }));
    }
    if (subF !== 'jobs') {
      let taskList = tasks.filter(t => t.status === 'done');
      if (search) taskList = taskList.filter(t => (t.title||'').toLowerCase().includes(search) || (t.notes||'').toLowerCase().includes(search));
      taskList.forEach(t => items.push({ type: 'task', date: t.date || '9999', time: t.time || '', data: t }));
    }
  } else {
    // ── Active views: exclude completed jobs + done tasks ──
    if (overviewFilter !== 'tasks') {
      let jobList = jobs.filter(j => j.jobStatus !== 'completed');
      if (filter === 'upcoming') jobList = jobList.filter(j => j.date > today);
      if (filter === 'today')    jobList = jobList.filter(j => j.date === today);
      if (filter === 'past')     jobList = jobList.filter(j => j.date < today);
      if (search) jobList = jobList.filter(j => j.name.toLowerCase().includes(search) || j.client.toLowerCase().includes(search) || (j.address||'').toLowerCase().includes(search));
      jobList.forEach(j => items.push({ type: 'job', date: j.date, time: j.time, data: j }));
    }
    if (overviewFilter !== 'jobs') {
      let taskList = tasks.filter(t => t.status !== 'done');
      if (filter === 'upcoming') taskList = taskList.filter(t => t.date && t.date > today);
      if (filter === 'today')    taskList = taskList.filter(t => t.date === today);
      if (filter === 'past')     taskList = taskList.filter(t => t.date && t.date < today);
      if (search) taskList = taskList.filter(t => (t.title||'').toLowerCase().includes(search) || (t.notes||'').toLowerCase().includes(search));
      taskList.forEach(t => items.push({ type: 'task', date: t.date || '9999', time: t.time || '', data: t }));
    }
  }

  // Sort by date
  if (isCompleted) {
    items.sort((a, b) => (b.date + b.time).localeCompare(a.date + a.time));
  } else {
    items.sort((a, b) => (a.date + a.time).localeCompare(b.date + b.time));
  }

  const el = document.getElementById('job-list');
  document.getElementById('job-count') && (document.getElementById('job-count').textContent = items.length);

  // Build sub-filter toggle for completed view
  let subToggle = '';
  if (isCompleted) {
    const sf = completedSubFilter;
    subToggle = `<div class="cal-toggle" style="margin-bottom:12px;">
      <button class="cal-toggle-btn ${sf==='all'?'active':''}" onclick="setCompletedSubFilter('all')">All</button>
      <button class="cal-toggle-btn ${sf==='jobs'?'active':''}" onclick="setCompletedSubFilter('jobs')">Jobs</button>
      <button class="cal-toggle-btn ${sf==='tasks'?'active':''}" onclick="setCompletedSubFilter('tasks')">Tasks</button>
    </div>`;
  }

  if (!items.length) {
    el.innerHTML = subToggle + `<div class="empty-state"><p>${isCompleted ? 'No completed items yet.' : isOverdue ? 'No overdue items — all caught up!' : 'No items to show.'}</p></div>`;
    return;
  }

  el.innerHTML = subToggle + items.map(item => {
    if (item.type === 'task') return renderTaskCard(item.data);
    return renderJobCard(item.data);
  }).join('');
}

function renderTaskCard(t) {
  const today = todayStr();
  const isDone = t.status === 'done';
  const isOverdue = t.date && t.date < today && !isDone;
  const catLbl = { personal:'Personal', job:'Job', reminder:'Reminder' };
  const catCls = { personal:'personal', job:'job', reminder:'reminder' };
  return `<div class="task-item-card ${isDone?'done':''}">
    <div class="task-check ${isDone?'checked':''}" onclick="toggleTask('${t.id}');renderOverview();"></div>
    <div class="task-card-info" style="flex:1;">
      <div class="task-title">${esc(t.title)}</div>
      <div class="task-meta">
        <span class="task-badge ${catCls[t.category]||'personal'}">${catLbl[t.category]||'Task'}</span>
        ${t.recurring?'<span class="task-badge recurring">Recurring</span>':''}
        ${isOverdue?'<span class="task-badge overdue">Overdue</span>':''}
        ${isDone?'<span class="task-badge" style="background:rgba(21,128,61,0.12);color:#15803d;">Completed</span>':''}
        ${t.date?`<span>${formatDate(t.date)}</span>`:''}
        ${t.time?`<span>${formatTime(t.time)}</span>`:''}
        ${t.jobName?`<span>Job: ${esc(t.jobName)}</span>`:''}
      </div>
    </div>
    <div style="display:flex;gap:4px;flex-shrink:0;">
      ${isDone
        ? `<button class="btn btn-ghost btn-sm" onclick="toggleTask('${t.id}')">Reopen</button>`
        : `<button class="btn btn-success btn-sm" onclick="toggleTask('${t.id}')">Complete</button>`}
      <button class="btn btn-ghost btn-sm" onclick="editTask('${t.id}')">Edit</button>
      <button class="btn btn-danger btn-sm" onclick="deleteTask('${t.id}');renderOverview();">Del</button>
    </div>
  </div>`;
}

function renderJobCard(job) {
  // Delegate to existing renderJobs logic for a single card
  const s = jobStatus(job);
  const jStatus = job.jobStatus || '';
  const sLabel = { today:'Today', upcoming:'Upcoming', past:'Past' };
  const sClass = { today:'badge-today', upcoming:'badge-upcoming', past:'badge-past' };
  const jobStatusBadge = {
    completed: { label: 'Completed', cls: 'badge-completed' },
    declined: { label: 'Declined', cls: 'badge-declined' },
    'on-hold': { label: 'On Hold', cls: 'badge-on-hold' },
    rescheduled: { label: 'Rescheduled', cls: 'badge-rescheduled' },
  };
  const cardClass = jStatus ? `status-${jStatus}` : (s === 'past' ? 'past' : '');
  const topBadge = jStatus && jobStatusBadge[jStatus]
    ? `<span class="badge ${jobStatusBadge[jStatus].cls}">${jobStatusBadge[jStatus].label}</span>`
    : `<span class="badge ${sClass[s]}">${sLabel[s]}</span>`;

  // Keep it simple — reuse existing job card HTML structure from renderJobs
  return `<div class="job-card ${cardClass}" style="margin-bottom:6px;">
    <div>
      <div class="job-title">${esc(job.name)}</div>
      <div class="job-meta" style="font-size:0.8rem;">
        <span>Client: <strong>${esc(job.client)}</strong></span>
        ${job.date ? `<span>${formatDate(job.date)}</span>` : ''}
        ${job.time ? `<span>${formatTime(job.time)}</span>` : ''}
        ${job.estimate ? `<span>Est: $${job.estimate.toFixed(2)}</span>` : ''}
      </div>
    </div>
    <div style="display:flex;flex-direction:column;align-items:flex-end;gap:4px;">
      ${topBadge}
      <select class="status-select" onchange="setJobStatus('${job.id}', this.value)">
        <option value=""            ${!jStatus                ? 'selected':''}>— Set Status —</option>
        <option value="completed"   ${ jStatus==='completed'  ? 'selected':''}>✓ Completed</option>
        <option value="declined"    ${ jStatus==='declined'   ? 'selected':''}>✕ Declined</option>
        <option value="on-hold"     ${ jStatus==='on-hold'    ? 'selected':''}>⏸ On Hold</option>
        <option value="rescheduled" ${ jStatus==='rescheduled'? 'selected':''}>↺ Rescheduled</option>
      </select>
      <div style="display:flex;gap:4px;">
        <button class="btn btn-ghost btn-sm" onclick="editJob('${job.id}')">Edit</button>
        <button class="btn btn-danger btn-sm" onclick="deleteJob('${job.id}')">Delete</button>
      </div>
    </div>
  </div>`;
}

function renderJobs() {
  const search = (document.getElementById('search')?.value || '').toLowerCase();
  const filter = document.getElementById('filter-status')?.value || 'all';

  let list = [...jobs].sort((a, b) => (a.date + a.time).localeCompare(b.date + b.time));
  if (filter !== 'all') list = list.filter(j => jobStatus(j) === filter);
  if (search) list = list.filter(j =>
    j.name.toLowerCase().includes(search) ||
    j.client.toLowerCase().includes(search) ||
    (j.address || '').toLowerCase().includes(search)
  );

  const countEl = document.getElementById('job-count');
  if (countEl) countEl.textContent = list.length;

  const el = document.getElementById('job-list');
  if (!el) return;
  if (!list.length) {
    el.innerHTML = `<div class="empty-state"><div class="icon" style="font-size:1.2rem;color:var(--muted);">&#8212;</div><p>No jobs yet — click <strong>+ Add Job</strong> to get started.</p></div>`;
    requestAnimationFrame(syncJobListHeight);
    return;
  }

  const sLabel = { today:'Today', upcoming:'Upcoming', past:'Past' };
  const sClass = { today:'badge-today', upcoming:'badge-upcoming', past:'badge-past' };

  const jobStatusBadge = {
    completed:   { label: '✓ Completed',  cls: 'badge-completed'  },
    declined:    { label: '✕ Declined',   cls: 'badge-declined'   },
    'on-hold':   { label: '⏸ On Hold',    cls: 'badge-on-hold'    },
    rescheduled: { label: '↺ Rescheduled',cls: 'badge-rescheduled'},
  };

  el.innerHTML = `<div class="job-list">${list.map(job => {
    const s        = jobStatus(job);
    const jStatus  = job.jobStatus || '';
    const cardClass = jStatus ? `status-${jStatus}` : (s === 'past' ? 'past' : '');
    const syncHtml = job._synced === true  ? `<span class="sync-badge ok">Synced</span>`
                   : job._synced === false ? `<span class="sync-badge fail">&#x26A0; Sync failed</span>`
                   : connected             ? `<span class="sync-badge none">Not checked</span>`
                   : '';

    const topBadge = jStatus && jobStatusBadge[jStatus]
      ? `<span class="badge ${jobStatusBadge[jStatus].cls}">${jobStatusBadge[jStatus].label}</span>`
      : `<span class="badge ${sClass[s]}">${sLabel[s]}</span>`;
    return `
    <div class="job-card ${cardClass}">
      <div>
        <div class="job-title">${esc(job.name)}</div>
        ${job.desc ? `<div class="job-desc">${esc(job.desc)}</div>` : ''}
        <div class="job-meta">
          <div class="job-meta-item">Client:<strong>${esc(job.client)}</strong></div>
          ${job.address ? `<div class="job-meta-item">Location:${esc(job.address)}</div>` : ''}
          <div class="job-meta-item"><strong>${formatDate(job.date)}</strong></div>
          <div class="job-meta-item">${formatTime(job.time)} (${formatDur(job.duration)})</div>
          ${job.notes ? `<div class="job-meta-item">Notes: ${esc(job.notes)}</div>` : ''}
          ${job.estimate ? `<div class="job-meta-item">Est: <strong>$${job.estimate.toFixed(2)}</strong></div>` : ''}
          ${job.finalCost ? `<div class="job-meta-item">Final: <strong>$${job.finalCost.toFixed(2)}</strong></div>` : ''}
        </div>
        ${(job.subIds||[]).length ? `<div class="sub-badges">${(job.subIds||[]).map(sid => {
          const sub = subs.find(s => s.id === sid);
          return sub ? `<span class="badge badge-upcoming">Sub:${esc(sub.name)}</span>` : '';
        }).join('')}</div>` : ''}
      </div>
      <div class="job-actions">
        ${topBadge}
        ${syncHtml}
        <select class="status-select" onchange="setJobStatus('${job.id}', this.value)">
          <option value=""      ${!jStatus              ? 'selected':''}>— Set Status —</option>
          <option value="completed"   ${ jStatus==='completed'   ? 'selected':''}>✓ Completed</option>
          <option value="declined"    ${ jStatus==='declined'    ? 'selected':''}>✕ Declined</option>
          <option value="on-hold"     ${ jStatus==='on-hold'     ? 'selected':''}>⏸ On Hold</option>
          <option value="rescheduled" ${ jStatus==='rescheduled' ? 'selected':''}>↺ Rescheduled</option>
        </select>
        <button class="btn btn-ghost btn-sm" onclick="editJob('${job.id}')">Edit</button>
        <button class="btn btn-ghost btn-sm" onclick="generateInvoicePDF('${job.id}')">Generate Client Invoice</button>
        <button class="btn-sub-invoice" onclick="generateSubInvoicePDF('${job.id}')">Generate Sub Invoice</button>
        <button class="btn btn-danger btn-sm" onclick="deleteJob('${job.id}')">Delete</button>
        <div class="inv-check-row ${job.clientInvoiceSent ? 'sent' : ''}">
          <input type="checkbox" id="cic-${job.id}" ${job.clientInvoiceSent ? 'checked' : ''}
            onchange="toggleClientInvoiceSent('${job.id}', this.checked)" />
          <label for="cic-${job.id}">${job.clientInvoiceSent ? '✓ Client Invoice Sent' : 'Client Invoice Sent'}</label>
        </div>
        <div class="inv-check-row ${job.subInvoiceSent ? 'sent' : ''}">
          <input type="checkbox" id="sic-${job.id}" ${job.subInvoiceSent ? 'checked' : ''}
            onchange="toggleSubInvoiceSent('${job.id}', this.checked)" />
          <label for="sic-${job.id}">${job.subInvoiceSent ? '✓ Sub Invoice Sent' : 'Sub Invoice Sent'}</label>
        </div>
      </div>
    </div>`;
  }).join('')}</div>`;
  requestAnimationFrame(syncJobListHeight);
}

