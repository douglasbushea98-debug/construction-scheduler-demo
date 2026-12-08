// ── Projects ──────────────────────────────────────────────────────

const PROJECT_TYPE_DESCRIPTIONS = {
  'Kitchen Remodel':         'Complete kitchen renovation including cabinet replacement, countertop installation, new flooring, and updated fixtures. Includes demolition of existing surfaces, rough-in adjustments as needed, and finish work to manufacturer specifications.',
  'Bathroom Remodel':        'Full bathroom remodel including tile removal, new tile or flooring installation, vanity replacement, toilet, fixtures, and waterproofing. All plumbing rough-in verified and updated to code.',
  'Full Renovation':         'Comprehensive whole-home renovation covering structural, mechanical, and cosmetic updates throughout the property. Work includes framing, drywall, flooring, painting, fixtures, and all finish work.',
  'Addition':                'New room addition including foundation, framing, roofing tie-in, insulation, drywall, electrical, and finish work. All work designed to match existing structure aesthetically and structurally.',
  'New Construction':        'Ground-up construction of a new structure including site prep, foundation, framing, mechanical rough-ins, insulation, drywall, and all finish work. Permits and inspections included.',
  'Commercial':              'Commercial build-out or renovation tailored to tenant specifications. Includes partition walls, lighting, flooring, ceiling systems, and code-compliant electrical and mechanical upgrades.',
  'Roofing':                 'Full roof replacement including removal of existing shingles, decking inspection and repair, new underlayment, and installation of shingles per local code. All valleys, flashing, and penetrations sealed to manufacturer warranty standards.',
  'Flooring':                'Flooring installation throughout specified areas including subfloor preparation, material installation, and finish trim. Covers removal of existing flooring and proper disposal.',
  'Painting':                'Interior and/or exterior painting including surface preparation, priming, and two finish coats. All trim, ceilings, and accent walls addressed. Client-selected colors applied with professional-grade materials.',
  'Landscaping':             'Professional landscaping services including grading, sod or seed installation, planting, irrigation, and hardscape elements as specified. Site cleanup and debris removal included.',
  'Drywall':                 'Drywall installation and finishing including framing, hanging, taping, mudding, and sanding to Level 5 finish ready for paint. Includes patches and repairs to existing walls as needed.',
  'Electrical':              'Licensed electrical work including panel upgrades, wiring, outlet and fixture installation, and code compliance inspection. All work performed by licensed electricians with required permits.',
  'Plumbing':                'Plumbing services including pipe installation or replacement, fixture installation, water heater work, and leak repairs. All work performed by licensed plumbers and inspected to code.',
  'HVAC':                    'HVAC installation or replacement including ductwork, air handler, condenser unit, and thermostat installation. System sized and balanced per load calculations for the space.',
  'Demolition':              'Selective or full demolition of specified areas including safe removal of materials, debris hauling, and site preparation for subsequent construction phases. Hazardous materials identified and handled per regulations.',
  'Deck/Patio':              'Deck or patio construction including footings, framing, decking surface, railings, and stairs as specified. All materials selected for durability and code compliance with the local municipality.',
  'Window/Door Replacement': 'Replacement of windows and/or doors including removal of existing units, proper flashing and waterproofing, new unit installation, interior and exterior trim, and caulking for a weather-tight finish.',
  'Concrete Work':           'Concrete work including forming, pouring, finishing, and curing. Covers driveways, walkways, slabs, or foundations as specified. Reinforcement and base preparation included.',
};

let selectedProjectJobIds = [];
let originalProjectJobIds = [];

function onProjectTypeInput() {
  const type = document.getElementById('p-type').value;
  const desc = PROJECT_TYPE_DESCRIPTIONS[type];
  const descField = document.getElementById('p-desc');
  if (desc && descField && !descField.value) {
    descField.value = desc;
  }
}

function renderProjectJobTags() {
  const container = document.getElementById('p-job-tags');
  if (!container) return;
  container.innerHTML = selectedProjectJobIds.map(jobId => {
    const job = jobs.find(j => j.id === jobId);
    if (!job) return '';
    const label = job.name + (job.client ? ' — ' + job.client : '');
    return `<span class="sub-assign-tag">${esc(label)}<button type="button" onclick="removeJobFromProject('${esc(jobId)}')">&times;</button></span>`;
  }).join('');
}

function updateProjectJobDatalist() {
  const dl = document.getElementById('p-job-list');
  if (!dl) return;
  dl.innerHTML = jobs
    .filter(j => !selectedProjectJobIds.includes(j.id))
    .map(j => `<option value="${esc(j.name)}${j.client ? ' — ' + esc(j.client) : ''}" data-id="${esc(j.id)}" />`)
    .join('');
}

function addJobToProject() {
  const input = document.getElementById('p-job-input');
  const val = input.value.trim();
  if (!val) return;
  // Match by "Name — Client" or just "Name"
  const job = jobs.find(j => {
    const full = j.name + (j.client ? ' — ' + j.client : '');
    return j.name === val || full === val;
  });
  if (!job) { toast('No matching job found', 'error'); return; }
  if (selectedProjectJobIds.includes(job.id)) { input.value = ''; return; }
  selectedProjectJobIds.push(job.id);
  input.value = '';
  renderProjectJobTags();
  updateProjectJobDatalist();
}

function removeJobFromProject(jobId) {
  selectedProjectJobIds = selectedProjectJobIds.filter(id => id !== jobId);
  renderProjectJobTags();
  updateProjectJobDatalist();
}

function openProjectModal() {
  cancelProjectEdit();
  // Populate client dropdown
  document.getElementById('p-client').innerHTML =
    '<option value="">— Select Client —</option>' +
    clients.map(c => `<option value="${esc(c.id)}">${esc(c.name)}${c.company ? ' — ' + esc(c.company) : ''}</option>`).join('');
  updateProjectJobDatalist();
  document.getElementById('project-modal').classList.add('open');
  document.getElementById('p-name').focus();
}

function closeProjectModal() {
  document.getElementById('project-modal').classList.remove('open');
  cancelProjectEdit();
}

function cancelProjectEdit() {
  document.getElementById('project-form').reset();
  document.getElementById('p-edit-id').value = '';
  document.getElementById('project-form-title').textContent = 'New Project';
  document.getElementById('project-submit-btn').textContent = 'Save Project';
  document.getElementById('project-submit-btn').disabled = false;
  selectedProjectJobIds = [];
  originalProjectJobIds = [];
  renderProjectJobTags();
}

document.getElementById('project-modal')?.addEventListener('click', function(e) {
  if (e.target === this) closeProjectModal();
});


async function saveProject(e) {
  e.preventDefault();
  const btn    = document.getElementById('project-submit-btn');
  const editId = document.getElementById('p-edit-id').value;
  btn.disabled = true;
  btn.textContent = 'Saving…';

  const clientId = document.getElementById('p-client').value;
  const client   = clients.find(c => c.id === clientId);

  const payload = {
    name:        document.getElementById('p-name').value.trim(),
    clientId:    clientId,
    clientName:  client?.name || '',
    status:      document.getElementById('p-status').value,
    projectType: document.getElementById('p-type').value.trim(),
    description: document.getElementById('p-desc').value.trim(),
  };

  try {
    let result;
    if (editId) {
      result = await api('PUT', `/api/projects/${editId}`, payload);
      projects = projects.map(p => p.id === editId ? result : p);
    } else {
      result = await api('POST', '/api/projects', payload);
      projects.push(result);
    }

    const projectId   = result.id;
    const projectName = result.name;

    // Determine which jobs to assign and unassign
    const toAssign   = selectedProjectJobIds.filter(id => !originalProjectJobIds.includes(id));
    const toUnassign = originalProjectJobIds.filter(id => !selectedProjectJobIds.includes(id));

    for (const jobId of toAssign) {
      const job = jobs.find(j => j.id === jobId);
      if (!job) continue;
      const res = await api('PUT', `/api/jobs/${jobId}`, { ...job, projectId, projectName });
      jobs = jobs.map(j => j.id === jobId ? (res.job || res) : j);
    }
    for (const jobId of toUnassign) {
      const job = jobs.find(j => j.id === jobId);
      if (!job) continue;
      const res = await api('PUT', `/api/jobs/${jobId}`, { ...job, projectId: '', projectName: '' });
      jobs = jobs.map(j => j.id === jobId ? (res.job || res) : j);
    }

    closeProjectModal();
    renderProjects();
    renderProjectDropdown();
    toast(editId ? 'Project updated' : 'Project added');
  } catch (err) {
    toast('Error saving project: ' + err.message, 'error');
  } finally {
    btn.disabled = false;
    btn.textContent = editId ? 'Update Project' : 'Save Project';
  }
}

function editProject(id) {
  const p = projects.find(x => x.id === id);
  if (!p) return;
  // Populate client dropdown first
  document.getElementById('p-client').innerHTML =
    '<option value="">— Select Client —</option>' +
    clients.map(c => `<option value="${esc(c.id)}">${esc(c.name)}${c.company ? ' — ' + esc(c.company) : ''}</option>`).join('');
  document.getElementById('p-edit-id').value    = p.id;
  document.getElementById('p-name').value       = p.name || '';
  document.getElementById('p-client').value     = p.clientId || '';
  document.getElementById('p-status').value     = p.status || 'active';
  document.getElementById('p-type').value       = p.projectType || '';
  document.getElementById('p-desc').value       = p.description || '';

  // Pre-load jobs already assigned to this project
  const assignedJobIds = jobs.filter(j => j.projectId === p.id).map(j => j.id);
  selectedProjectJobIds = [...assignedJobIds];
  originalProjectJobIds = [...assignedJobIds];
  renderProjectJobTags();
  updateProjectJobDatalist();

  document.getElementById('project-form-title').textContent = 'Edit Project';
  document.getElementById('project-submit-btn').textContent = 'Update Project';
  document.getElementById('project-modal').classList.add('open');
}

async function deleteProject(id) {
  const p = projects.find(x => x.id === id);
  if (!confirm(`Delete project "${p?.name || ''}"? Jobs linked to it won't be deleted.`)) return;
  try {
    await api('DELETE', `/api/projects/${id}`);
    projects = projects.filter(x => x.id !== id);
    renderProjects();
    renderProjectDropdown();
    toast('Project deleted');
  } catch (err) {
    toast('Error deleting project', 'error');
  }
}

function renderProjects() {
  const el = document.getElementById('project-list');
  if (!el) return;

  const search       = (document.getElementById('project-search')?.value || '').toLowerCase();
  const statusFilter = document.getElementById('project-status-filter')?.value || 'all';

  let list = [...projects];
  if (statusFilter !== 'all') list = list.filter(p => p.status === statusFilter);
  if (search) list = list.filter(p =>
    (p.name || '').toLowerCase().includes(search) ||
    (p.clientName || '').toLowerCase().includes(search) ||
    (p.description || '').toLowerCase().includes(search)
  );

  if (!list.length) {
    el.innerHTML = `<div class="empty-state"><p>No projects yet. Click <strong>+ New Project</strong> to get started.</p></div>`;
    return;
  }

  const statusColors = { active: 'var(--success)', 'on-hold': 'var(--warning, orange)', completed: 'var(--muted)' };

  const jobsByProject = new Map();
  for (const j of jobs) {
    if (!jobsByProject.has(j.projectId)) jobsByProject.set(j.projectId, []);
    jobsByProject.get(j.projectId).push(j);
  }

  el.innerHTML = list.map(proj => {
    const projJobs = jobsByProject.get(proj.id) || [];
    const completedCount = projJobs.reduce((n, j) => n + (j.jobStatus === 'completed' ? 1 : 0), 0);
    return `<div class="card" style="margin-bottom:12px;">
      <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:12px;">
        <div style="flex:1;">
          <div style="font-weight:700;font-size:1rem;">${esc(proj.name)}</div>
          <div style="font-size:0.82rem;color:var(--muted);margin-top:2px;">
            ${proj.clientName ? `Client: ${esc(proj.clientName)} &middot; ` : ''}
            ${proj.projectType ? `${esc(proj.projectType)} &middot; ` : ''}
            <span style="color:${statusColors[proj.status] || 'var(--muted)'};">${esc(proj.status || 'active')}</span>
            &middot; ${projJobs.length} job(s)${projJobs.length ? ` (${completedCount} completed)` : ''}
          </div>
          ${proj.description ? `<div style="font-size:0.83rem;color:var(--text);margin-top:6px;">${esc(proj.description)}</div>` : ''}
        </div>
        <div style="display:flex;gap:6px;flex-shrink:0;">
          <button class="btn btn-ghost btn-sm" onclick="printStatement('${proj.id}')">Statement</button>
          <button class="btn btn-ghost btn-sm" onclick="editProject('${proj.id}')">Edit</button>
          <button class="btn btn-danger btn-sm" onclick="deleteProject('${proj.id}')">Delete</button>
        </div>
      </div>
      ${projJobs.length ? `
        <div style="margin-top:12px;padding-top:10px;border-top:1px solid var(--border);">
          ${projJobs.map(j => `
            <div style="display:flex;justify-content:space-between;align-items:center;padding:4px 0;font-size:0.83rem;">
              <span>${esc(j.name)} <span style="color:var(--muted);">— ${esc(j.client)}</span></span>
              <span style="color:var(--muted);">${j.date ? formatDate(j.date) : ''}${j.jobStatus ? ' · ' + esc(j.jobStatus) : ''}</span>
            </div>`).join('')}
        </div>` : ''}
    </div>`;
  }).join('');
}
