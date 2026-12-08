// ── Combined Calendar ─────────────────────────────────────────────
let calView     = 'week'; // 'week' | 'month' | 'year'
let calOffset   = 0;      // offset in the current view unit

function setCalView(view) {
  calView   = view;
  calOffset = 0;
  document.querySelectorAll('.cal-toggle-btn').forEach(b => b.classList.remove('active'));
  document.getElementById('calv-' + view).classList.add('active');
  document.getElementById('cal-week-view').style.display  = view === 'week'  ? '' : 'none';
  document.getElementById('cal-month-view').style.display = view === 'month' ? '' : 'none';
  document.getElementById('cal-year-view').style.display  = view === 'year'  ? '' : 'none';
  renderCalView();
}

function calNav(dir) { calOffset += dir; renderCalView(); }

function renderCalView() {
  if (calView === 'week')  renderWeek();
  if (calView === 'month') renderMonth();
  if (calView === 'year')  renderYear();
  requestAnimationFrame(syncJobListHeight);
}

function renderMonth() {
  const now    = new Date();
  const target = new Date(now.getFullYear(), now.getMonth() + calOffset, 1);
  const year   = target.getFullYear();
  const month  = target.getMonth();
  const tStr   = todayStr();
  const days   = ['Sun','Mon','Tue','Wed','Thu','Fri','Sat'];

  document.getElementById('cal-label').textContent =
    target.toLocaleDateString('en-US', { month: 'long', year: 'numeric' });

  // Revenue summary for this month
  const prefix = `${year}-${String(month + 1).padStart(2, '0')}`;
  const monthJobs = jobs.filter(j => j.date && j.date.startsWith(prefix));
  const totalJobs = monthJobs.length;

  // ── Estimations (uses estimate field, all jobs) ──────────────────
  const estGrossRevenue = monthJobs.reduce((s, j) => s + (j.estimate || 0), 0);

  // ── Actuals (uses finalCost, completed jobs only) ─────────────────
  const completedJobs = monthJobs.filter(j => j.jobStatus === 'completed');
  const actCompletedCount = completedJobs.length;
  const actGrossRevenue = completedJobs.reduce((s, j) => s + (j.finalCost || 0), 0);

  // ── Sub costs from accepted quotes ────────────────────────────────
  const monthJobIds     = new Set(monthJobs.map(j => j.id));
  const completedJobIds = new Set(completedJobs.map(j => j.id));
  const estSubCosts = quotes.filter(q => q.status === 'accepted' && monthJobIds.has(q.jobId))
    .reduce((s, q) => s + (q.amount || 0), 0);
  const estNetRev   = estGrossRevenue - estSubCosts;
  const actSubCosts = quotes.filter(q => q.status === 'accepted' && completedJobIds.has(q.jobId))
    .reduce((s, q) => s + (q.amount || 0), 0);
  const actNetRev   = actGrossRevenue - actSubCosts;
  const actMargin   = actGrossRevenue > 0 ? (actNetRev / actGrossRevenue * 100) : 0;

  const fmtDollar = n => '$' + (n || 0).toLocaleString();
  const netColor  = n => n >= 0 ? 'var(--success)' : 'var(--danger)';

  document.getElementById('month-revenue').innerHTML = `
    <div class="month-metrics-section">
      <div class="month-metrics-heading">Estimations</div>
      <div class="month-rev-bar" style="grid-template-columns:repeat(5,1fr);">
        <div class="month-rev-item"><div class="val">${totalJobs}</div><div class="lbl">Jobs</div></div>
        <div class="month-rev-item"><div class="val">${fmtDollar(estGrossRevenue)}</div><div class="lbl">Gross Revenue</div></div>
        <div class="month-rev-item"><div class="val" style="color:var(--danger);">${fmtDollar(estSubCosts)}</div><div class="lbl">Sub Costs</div></div>
        <div class="month-rev-item"><div class="val" style="color:${netColor(estNetRev)};">${fmtDollar(estNetRev)}</div><div class="lbl">Net Revenue</div></div>
        <div class="month-rev-item" style="visibility:hidden;"></div>
      </div>
    </div>
    <div class="month-metrics-section" style="margin-top:6px;">
      <div class="month-metrics-heading">Actuals</div>
      <div class="month-rev-bar" style="grid-template-columns:repeat(5,1fr);">
        <div class="month-rev-item"><div class="val">${actCompletedCount}</div><div class="lbl">Jobs Completed</div></div>
        <div class="month-rev-item"><div class="val">${fmtDollar(actGrossRevenue)}</div><div class="lbl">Gross Revenue</div></div>
        <div class="month-rev-item"><div class="val" style="color:var(--danger);">${fmtDollar(actSubCosts)}</div><div class="lbl">Sub Costs</div></div>
        <div class="month-rev-item"><div class="val" style="color:${netColor(actNetRev)};">${fmtDollar(actNetRev)}</div><div class="lbl">Net Revenue</div></div>
        <div class="month-rev-item"><div class="val" style="color:${netColor(actMargin)};">${actMargin.toFixed(1)}%</div><div class="lbl">Margin</div></div>
      </div>
    </div>`;

  document.getElementById('month-grid-header').innerHTML =
    days.map(d => `<div class="mgh">${d}</div>`).join('');

  const firstDow    = new Date(year, month, 1).getDay();
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const daysInPrev  = new Date(year, month, 0).getDate();
  const cells = [];

  for (let i = firstDow - 1; i >= 0; i--)
    cells.push({ date: new Date(year, month - 1, daysInPrev - i), inMonth: false });
  for (let d = 1; d <= daysInMonth; d++)
    cells.push({ date: new Date(year, month, d), inMonth: true });
  const rem = 7 - (cells.length % 7);
  if (rem < 7) for (let d = 1; d <= rem; d++)
    cells.push({ date: new Date(year, month + 1, d), inMonth: false });

  const fmt = d => d.toISOString().split('T')[0];

  document.getElementById('month-grid').innerHTML = cells.map(cell => {
    const ds      = fmt(cell.date);
    const isToday = ds === tStr;
    let dayJobs = [], dayTasks = [];
    if (calFilter === 'completed') {
      dayJobs  = jobs.filter(j => j.date === ds && j.jobStatus === 'completed').sort((a,b) => a.time.localeCompare(b.time));
      dayTasks = tasks.filter(t => t.date === ds && t.status === 'done');
    } else if (calFilter === 'overdue') {
      if (ds < tStr) {
        dayJobs  = jobs.filter(j => j.date === ds && j.jobStatus !== 'completed').sort((a,b) => a.time.localeCompare(b.time));
        dayTasks = tasks.filter(t => t.date === ds && t.status !== 'done');
      }
    } else if (calFilter === 'projects') {
      dayJobs = jobs.filter(j => j.date === ds && j.projectId).sort((a,b) => a.time.localeCompare(b.time));
    } else if (calFilter === 'tasks') {
      dayTasks = tasks.filter(t => t.date === ds && t.status !== 'done');
    } else if (calFilter === 'jobs') {
      dayJobs = jobs.filter(j => j.date === ds && j.jobStatus !== 'completed').sort((a,b) => a.time.localeCompare(b.time));
    } else {
      dayJobs  = jobs.filter(j => j.date === ds && j.jobStatus !== 'completed').sort((a,b) => a.time.localeCompare(b.time));
      dayTasks = tasks.filter(t => t.date === ds && t.status !== 'done');
    }
    const allCount = dayJobs.length + dayTasks.length;
    const shownJobs = dayJobs.slice(0, 2);
    const shownTasks = dayTasks.slice(0, Math.max(0, 3 - shownJobs.length));
    const extra = allCount - shownJobs.length - shownTasks.length;
    return `
    <div class="month-day ${isToday ? 'is-today' : ''} ${!cell.inMonth ? 'other-month' : ''}">
      <div class="month-day-num">${cell.date.getDate()}</div>
      ${shownJobs.map(j => `
        <div class="month-event" onclick="editJob('${j.id}')" title="${esc(j.client)} — ${formatTime(j.time)}">
          ${esc(j.name)}
        </div>`).join('')}
      ${shownTasks.map(t => `
        <div class="month-event" style="background:#7c3aed;color:white;" onclick="editTask('${t.id}')" title="Task: ${esc(t.title)}">
          ${esc(t.title)}
        </div>`).join('')}
      ${extra > 0 ? `<div class="month-more">+${extra} more</div>` : ''}
    </div>`;
  }).join('');
}

function renderYear() {
  const now    = new Date();
  const year   = now.getFullYear() + calOffset;
  const tStr   = todayStr();
  const days   = ['S','M','T','W','T','F','S'];

  document.getElementById('cal-label').textContent = String(year);

  // ── Year-level metrics ────────────────────────────────────────────
  const yearPrefix    = String(year);
  const yearAllJobs   = jobs.filter(j => j.date && j.date.startsWith(yearPrefix));
  const yearCompleted = yearAllJobs.filter(j => j.jobStatus === 'completed');
  const yearGross     = yearCompleted.reduce((s, j) => s + (j.finalCost || 0), 0);

  // Set (or create) the year metrics element above the grid
  let metricsEl = document.getElementById('year-metrics');
  if (!metricsEl) {
    metricsEl = document.createElement('div');
    metricsEl.id = 'year-metrics';
    const gridEl = document.getElementById('year-grid');
    gridEl.parentNode.insertBefore(metricsEl, gridEl);
  }
  metricsEl.innerHTML = `
    <div class="year-metrics-bar">
      <div class="year-metric-item">
        <div class="val">${yearCompleted.length}</div>
        <div class="lbl">Jobs Completed</div>
      </div>
      <div class="year-metric-item">
        <div class="val">$${yearGross.toLocaleString()}</div>
        <div class="lbl">Gross Revenue</div>
      </div>
    </div>`;

  // ── Build date lookup sets ─────────────────────────────────────────
  const jobDates       = new Set(jobs.map(j => j.date));
  const completedDates = new Set(
    jobs.filter(j => j.jobStatus === 'completed' && j.date && j.date < tStr)
        .map(j => j.date)
  );

  document.getElementById('year-grid').innerHTML = Array.from({length: 12}, (_, m) => {
    const firstDow    = new Date(year, m, 1).getDay();
    const daysInMonth = new Date(year, m + 1, 0).getDate();
    const monthName   = new Date(year, m, 1).toLocaleDateString('en-US', { month: 'short' });
    const hasToday    = tStr.startsWith(`${year}-${String(m+1).padStart(2,'0')}`);

    // Count jobs this month
    const prefix = `${year}-${String(m+1).padStart(2,'0')}`;
    const mJobs  = jobs.filter(j => j.date && j.date.startsWith(prefix));
    const count  = mJobs.length;

    let cells = '';
    // Headers
    cells += days.map(d => `<div class="year-mini-hdr">${d}</div>`).join('');
    // Blanks before 1st
    for (let i = 0; i < firstDow; i++) cells += `<div class="year-mini-day other"></div>`;
    // Days
    for (let d = 1; d <= daysInMonth; d++) {
      const ds = `${year}-${String(m+1).padStart(2,'0')}-${String(d).padStart(2,'0')}`;
      const cls = [
        'year-mini-day',
        ds === tStr              ? 'is-today'      : '',
        completedDates.has(ds)  ? 'completed-day'  : (jobDates.has(ds) ? 'has-jobs' : ''),
      ].filter(Boolean).join(' ');
      cells += `<div class="${cls}">${d}</div>`;
    }

    return `
    <div class="year-month-card ${hasToday ? 'has-today' : ''}">
      <div class="year-month-title">${monthName}</div>
      ${count ? `<div class="year-month-count">${count} job${count !== 1 ? 's' : ''}</div>` : ''}
      <div class="year-mini-grid">${cells}</div>
    </div>`;
  }).join('');
}

// ── Client Log ────────────────────────────────────────────────────
function renderLog() {
  const search = (document.getElementById('log-search')?.value || '').toLowerCase();
  const sort   = document.getElementById('log-sort')?.value || 'jobs-desc';

  // Build combined map: start with saved clients, merge in jobs
  const map = {};

  // Add saved clients first (even if they have 0 jobs)
  for (const cl of clients) {
    const key = cl.name.toLowerCase().trim();
    if (!key) continue;
    if (search && !key.includes(search) && !(cl.company || '').toLowerCase().includes(search)) continue;
    map[key] = { name: cl.name, company: cl.company || '', phone: cl.phone || '', email: cl.email || '', address: cl.address || '', clientId: cl.id, jobs: [] };
  }

  // Add jobs grouped by client
  for (const job of jobs) {
    const key = job.client.toLowerCase().trim();
    if (!key) continue;
    if (search && !key.includes(search)) continue;
    if (!map[key]) map[key] = { name: job.client, company: '', phone: '', email: '', address: '', clientId: null, jobs: [] };
    map[key].jobs.push(job);
  }

  let entries = Object.values(map);

  // Stats per client
  entries.forEach(c => {
    c.total     = c.jobs.length;
    c.completed = c.jobs.filter(j => j.jobStatus === 'completed').length;
    c.declined  = c.jobs.filter(j => j.jobStatus === 'declined').length;
    c.onHold    = c.jobs.filter(j => j.jobStatus === 'on-hold').length;
    c.pending   = c.total - c.completed - c.declined;
    c.latest    = c.jobs.length ? c.jobs.reduce((max, j) => j.date > max ? j.date : max, '') : '';
    c.jobs.sort((a, b) => (b.date + b.time).localeCompare(a.date + a.time));
  });

  // Sort
  if (sort === 'jobs-desc')  entries.sort((a, b) => b.total - a.total);
  if (sort === 'jobs-asc')   entries.sort((a, b) => a.total - b.total);
  if (sort === 'alpha')      entries.sort((a, b) => a.name.localeCompare(b.name));
  if (sort === 'recent')     entries.sort((a, b) => (b.latest || '').localeCompare(a.latest || ''));

  const el = document.getElementById('client-log-list');

  if (!entries.length) {
    el.innerHTML = `<div class="empty-state"><div class="icon" style="font-size:1.2rem;color:var(--muted);">&#8212;</div><p>No clients yet — add one above or create a job.</p></div>`;
    return;
  }

  const statusLabels = {
    completed:   'Completed',
    declined:    'Declined',
    'on-hold':   'On Hold',
    rescheduled: 'Rescheduled',
  };
  const statusColors = {
    completed:   '#15803d',
    declined:    '#b91c1c',
    'on-hold':   '#854d0e',
    rescheduled: '#6d28d9',
  };

  el.innerHTML = entries.map((c, i) => {
    const infoItems = [
      c.company ? `<span class="client-info-item">Company:<strong>${esc(c.company)}</strong></span>` : '',
      c.phone   ? `<span class="client-info-item">Ph:${esc(c.phone)}</span>` : '',
      c.email   ? `<span class="client-info-item">Email:${esc(c.email)}</span>` : '',
      c.address ? `<span class="client-info-item">Location:${esc(c.address)}</span>` : '',
    ].filter(Boolean).join('');

    return `
    <div class="client-card" id="cc-${i}">
      <div class="client-header" onclick="document.getElementById('cc-${i}').classList.toggle('open')">
        <div>
          <div class="client-name">${esc(c.name)}${c.company ? ` <span style="font-weight:400;color:var(--muted);font-size:0.88rem;">— ${esc(c.company)}</span>` : ''}</div>
        </div>
        <div class="client-stats">
          <span class="client-stat total">${c.total} job${c.total !== 1 ? 's' : ''}</span>
          ${c.completed ? `<span class="client-stat done">${c.completed} done</span>` : ''}
          ${c.pending > 0 ? `<span class="client-stat pending">${c.pending} active</span>` : ''}
          ${c.declined ? `<span class="client-stat cancel">${c.declined} declined</span>` : ''}
          <span class="client-expand-icon">&#9662;</span>
        </div>
      </div>
      ${infoItems ? `<div class="client-info">${infoItems}</div>` : ''}
      <div class="client-jobs">
        ${c.jobs.length ? c.jobs.map(j => {
          const st  = j.jobStatus || '';
          const col = statusColors[st] || 'var(--muted)';
          const lbl = statusLabels[st] || (jobStatus(j) === 'upcoming' ? 'Upcoming' : jobStatus(j) === 'today' ? 'Today' : 'Past');
          return `
          <div class="client-job-row">
            <span class="cj-name">${esc(j.name)}</span>
            <span class="cj-date">${formatDate(j.date)}</span>
            <span class="cj-status" style="color:${col}">${lbl}</span>
          </div>`;
        }).join('') : `<div class="client-job-row" style="color:var(--muted);font-style:italic;">No jobs yet</div>`}
      </div>
      ${c.clientId ? `
      <div class="client-card-actions">
        <button class="btn btn-ghost btn-sm" onclick="event.stopPropagation(); editClient('${c.clientId}')">Edit</button>
        <button class="btn btn-danger btn-sm" onclick="event.stopPropagation(); deleteClient('${c.clientId}')">Delete</button>
      </div>` : ''}
    </div>`;
  }).join('');
}

// ── Week view ─────────────────────────────────────────────────────
function renderWeek() {
  const today  = new Date();
  const sunday = new Date(today);
  sunday.setDate(today.getDate() - today.getDay() + (calOffset * 7));
  const tStr   = todayStr();
  const days   = ['Sun','Mon','Tue','Wed','Thu','Fri','Sat'];
  const fmt    = d => d.toISOString().split('T')[0];

  const dates = Array.from({length:7}, (_, i) => {
    const d = new Date(sunday); d.setDate(sunday.getDate() + i); return d;
  });

  document.getElementById('cal-label').textContent =
    `${dates[0].toLocaleDateString('en-US',{month:'short',day:'numeric'})} – ` +
    `${dates[6].toLocaleDateString('en-US',{month:'short',day:'numeric',year:'numeric'})}`;

  document.getElementById('week-grid').innerHTML = dates.map(d => {
    const ds      = fmt(d);
    const isToday = ds === tStr;
    let dayJobs = [], dayTasks = [];
    if (calFilter === 'completed') {
      dayJobs  = jobs.filter(j => j.date === ds && j.jobStatus === 'completed').sort((a,b) => a.time.localeCompare(b.time));
      dayTasks = tasks.filter(t => t.date === ds && t.status === 'done');
    } else if (calFilter === 'overdue') {
      if (ds < tStr) {
        dayJobs  = jobs.filter(j => j.date === ds && j.jobStatus !== 'completed').sort((a,b) => a.time.localeCompare(b.time));
        dayTasks = tasks.filter(t => t.date === ds && t.status !== 'done');
      }
    } else if (calFilter === 'projects') {
      dayJobs = jobs.filter(j => j.date === ds && j.projectId).sort((a,b) => a.time.localeCompare(b.time));
    } else if (calFilter === 'tasks') {
      dayTasks = tasks.filter(t => t.date === ds && t.status !== 'done');
    } else if (calFilter === 'jobs') {
      dayJobs = jobs.filter(j => j.date === ds && j.jobStatus !== 'completed').sort((a,b) => a.time.localeCompare(b.time));
    } else {
      dayJobs  = jobs.filter(j => j.date === ds && j.jobStatus !== 'completed').sort((a,b) => a.time.localeCompare(b.time));
      dayTasks = tasks.filter(t => t.date === ds && t.status !== 'done');
    }
    return `
    <div class="week-day ${isToday ? 'is-today' : ''}">
      <div class="week-day-label">${days[d.getDay()]}</div>
      <div class="week-day-num">${d.getDate()}</div>
      ${dayJobs.map(j => `
        <div class="cal-event" onclick="editJob('${j.id}')" title="${esc(j.client)} — ${formatTime(j.time)}">
          ${formatTime(j.time)} ${esc(j.name)}
        </div>`).join('')}
      ${dayTasks.map(t => `
        <div class="cal-event-task" onclick="editTask('${t.id}')" title="Task: ${esc(t.title)}">
          ${t.time ? formatTime(t.time) + ' ' : ''}${esc(t.title)}
        </div>`).join('')}
    </div>`;
  }).join('');
}

