// ── Reschedule modal ──────────────────────────────────────────────
function openRescheduleModal(jobId) {
  const job = jobs.find(j => j.id === jobId);
  if (!job) return;
  document.getElementById('rs-job-id').value       = jobId;
  document.getElementById('rs-job-name').textContent  = job.name;
  document.getElementById('rs-job-client').textContent = job.client;
  document.getElementById('rs-old-date').textContent  = `Currently: ${formatDate(job.date)} at ${formatTime(job.time)}`;
  document.getElementById('rs-date').value = '';
  document.getElementById('rs-time').value = '';
  document.getElementById('reschedule-modal').classList.add('open');
  document.getElementById('rs-date').focus();
}

function closeRescheduleModal() {
  document.getElementById('reschedule-modal').classList.remove('open');
}

document.getElementById('reschedule-modal')?.addEventListener('click', function(e) {
  if (e.target === this) closeRescheduleModal();
});

async function confirmReschedule() {
  const jobId   = document.getElementById('rs-job-id').value;
  const newDate = document.getElementById('rs-date').value;
  const newTime = document.getElementById('rs-time').value;

  if (!newDate || !newTime) {
    toast('Pick a new date and time', 'error');
    return;
  }

  closeRescheduleModal();

  try {
    const result = await api('PUT', `/api/jobs/${jobId}`, { date: newDate, time: newTime, jobStatus: 'rescheduled' });
    jobs = jobs.map(j => j.id === jobId ? { ...j, date: newDate, time: newTime, jobStatus: 'rescheduled', _synced: result.sync?.synced } : j);
    renderJobs();
    toast(`Rescheduled to ${formatDate(newDate)} at ${formatTime(newTime)}`, 'success');
  } catch (e) {
    toast('Error rescheduling', 'error');
  }
}

async function deleteJob(id) {
  if (!confirm('Delete this job? It will also be removed from your calendar.')) return;
  try {
    await api('DELETE', `/api/jobs/${id}`);
    jobs = jobs.filter(j => j.id !== id);
    renderJobs();
    toast('Job deleted');
  } catch (e) {
    toast('Error deleting job', 'error');
  }
}

function cancelEdit() { resetForm(); showTab('jobs'); }

function resetForm() {
  document.getElementById('job-form').reset();
  document.getElementById('edit-id').value = '';
  document.getElementById('form-title').textContent      = 'Add New Job';
  document.getElementById('form-submit-btn').textContent = 'Save Job';
  document.getElementById('form-submit-btn').disabled    = false;
  document.getElementById('f-date').value = todayStr();
  window._subAssignSelected = new Set();
  renderSubCheckboxes([]);
}

function syncJobListHeight() {
  // Disabled — let job list expand naturally
}

