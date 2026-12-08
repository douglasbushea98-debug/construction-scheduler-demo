// ── Assistant ─────────────────────────────────────────────────────
// Chat over the read-only tool loop. Replies stream, and the tools it
// reaches for are shown as it goes: a turn with two lookups takes about
// five seconds, and silence for five seconds reads as broken.

let asstThreads = [];
let asstThreadId = null;
let asstMessages = [];   // { role, text, tools: [{name, state}] }
let asstBusy = false;
let asstPending = [];    // drafts waiting on a confirm
let asstDone = [];       // drafts already carried out, kept so they stay findable

const ASST_SUGGESTIONS = [
  'What am I owed right now?',
  'How much has been spent on each job?',
  'Draft a change order for the extra wiring',
  'Which jobs are over budget?',
];

// ── rendering ─────────────────────────────────────────────────────

/** Minimal, safe formatting. Escapes first, so nothing here can inject. */
function asstFormat(text) {
  const safe = esc(String(text || ''));
  const lines = safe.split('\n');
  const out = [];
  let list = null;

  for (const raw of lines) {
    const line = raw.trimEnd();
    const bullet = /^\s*[-*•]\s+(.*)$/.exec(line);
    if (bullet) {
      if (!list) list = [];
      list.push(bullet[1]);
      continue;
    }
    if (list) { out.push(`<ul>${list.map((i) => `<li>${asstInline(i)}</li>`).join('')}</ul>`); list = null; }
    if (line.trim()) out.push(`<p>${asstInline(line)}</p>`);
  }
  if (list) out.push(`<ul>${list.map((i) => `<li>${asstInline(i)}</li>`).join('')}</ul>`);
  return out.join('') || '<p></p>';
}

function asstInline(text) {
  return text
    .replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>')
    .replace(/`([^`]+)`/g, '<code>$1</code>');
}

function asstToolChips(tools) {
  if (!tools || !tools.length) return '';
  return `<div class="asst-tools">${tools.map((t) => {
    const cls = t.state === 'running' ? ' running' : (t.failed ? ' failed' : '');
    const label = t.name.replace(/_/g, ' ');
    return `<span class="asst-tool${cls}">${esc(label)}${t.state === 'running' ? '…' : ''}</span>`;
  }).join('')}</div>`;
}

/** A draft waiting on a decision. The figures shown are the ones that will
 *  be written - they come from the proposal record, not from the reply. */
function asstCard(p) {
  const rows = (p.lines || []).map((l) => `
    <div class="asst-card-row">
      <span class="l">${esc(l.label || '')}${l.detail ? `<em>${esc(l.detail)}</em>` : ''}</span>
      <span class="a">${esc(l.amount || '')}</span>
    </div>`).join('');

  const kind = {
    change_order: 'Change order',
    statement: 'Statement',
    project: 'New project',
    change_order_status: 'Status change',
  }[p.kind] || 'Draft';

  return `<div class="asst-card" id="prop-${esc(p.id)}">
    <div class="asst-card-head">
      <span class="k">${esc(kind)}</span>
      <span class="s">Not saved yet</span>
    </div>
    <div class="asst-card-title">${esc(p.summary || '')}</div>
    ${rows ? `<div class="asst-card-lines">${rows}</div>` : ''}
    <div class="asst-card-actions">
      <button class="btn-primary" onclick="confirmAsstProposal('${esc(p.id)}')">Create it</button>
      <button class="btn-ghost" onclick="discardAsstProposal('${esc(p.id)}')">Discard</button>
    </div>
  </div>`;
}

/**
 * A draft that has been carried out.
 *
 * Confirming used to leave only a line of text, which meant a statement he
 * had just created was nowhere he could see. Every kind now says where it
 * went and offers the two things worth doing next.
 */
function asstDoneCard(p) {
  const r = p.result || {};
  const where = {
    change_order: () => ({
      what: 'Change order created',
      actions: [
        `<button class="btn-primary" onclick="printChangeOrder('${esc(r.id)}')">Print / PDF</button>`,
        `<button class="btn-ghost" onclick="showTab('changeorders')">See all change orders</button>`,
      ],
    }),
    statement: () => ({
      what: 'Statement saved',
      actions: [
        `<button class="btn-primary" onclick="printStatement('${esc(r.projectId || p.payload?.projectId)}')">Print / PDF</button>`,
        `<button class="btn-ghost" onclick="showTab('statements')">See all statements</button>`,
      ],
    }),
    project: () => ({
      what: 'Project created',
      actions: [`<button class="btn-ghost" onclick="showTab('projects')">Open it in Directory</button>`],
    }),
    change_order_status: () => ({
      what: 'Change order updated',
      actions: [`<button class="btn-ghost" onclick="showTab('changeorders')">See all change orders</button>`],
    }),
  }[p.kind];

  const info = where ? where() : { what: 'Saved', actions: [] };

  return `<div class="asst-card done">
    <div class="asst-card-head">
      <span class="k">${esc(info.what)}</span>
      <span class="s saved">Saved</span>
    </div>
    <div class="asst-card-title">${esc(p.summary || '')}</div>
    <div class="asst-card-actions">${info.actions.join('')}</div>
  </div>`;
}

function asstCards() {
  return asstDone.map(asstDoneCard).join('') + asstPending.map(asstCard).join('');
}

async function confirmAsstProposal(id) {
  const card = document.getElementById('prop-' + id);
  if (card) card.querySelectorAll('button').forEach((b) => { b.disabled = true; });
  try {
    const out = await api('POST', `/api/proposals/${id}/confirm`);
    asstPending = asstPending.filter((p) => p.id !== id);
    asstDone.push({ ...out.proposal, result: out.result });
    renderAsstLog();
    toast('Saved.', 'success');
    // Whatever it wrote, the screens behind the chat are now stale.
    if (typeof loadProjectsData === 'function') loadProjectsData();
  } catch (err) {
    if (card) card.querySelectorAll('button').forEach((b) => { b.disabled = false; });
    toast('Could not save that: ' + esc(err.message), 'error');
  }
}

async function discardAsstProposal(id) {
  try {
    await api('POST', `/api/proposals/${id}/discard`);
  } catch (err) {
    toast('Could not discard that: ' + esc(err.message), 'error');
    return;
  }
  asstPending = asstPending.filter((p) => p.id !== id);
  renderAsstLog();
}

function renderAsstLog() {
  const log = document.getElementById('asst-log');
  if (!log) return;

  if (!asstMessages.length) {
    log.innerHTML = `
      <div class="asst-empty">
        <h3>Ask about your jobs</h3>
        <div>It reads your projects, clients, subs, invoices and bank transactions,
          and drafts change orders and statements for you to confirm.</div>
        <div class="asst-suggest">
          ${ASST_SUGGESTIONS.map((q) => `<button onclick="askAsstSuggestion(this)">${esc(q)}</button>`).join('')}
        </div>
      </div>`;
    return;
  }

  log.innerHTML = asstMessages.map((m) => {
    if (m.role === 'thinking') {
      return `<div class="asst-msg bot">
        <div class="who">IB</div>
        <div class="body"><span class="asst-thinking">Thinking…</span>${asstToolChips(m.tools)}</div>
      </div>`;
    }
    const me = m.role === 'user';
    return `<div class="asst-msg ${me ? 'me' : 'bot'}">
      <div class="who">${me ? 'YOU' : 'IB'}</div>
      <div class="body">${asstFormat(m.text)}${me ? '' : asstToolChips(m.tools)}</div>
    </div>`;
  }).join('') + asstCards();

  log.scrollTop = log.scrollHeight;
}

function renderAsstThreads() {
  const el = document.getElementById('asst-threads');
  if (!el) return;

  if (!asstThreads.length) {
    el.innerHTML = '<div class="asst-hint">No conversations yet.</div>';
    return;
  }
  el.innerHTML = asstThreads.map((t) => `
    <div class="asst-thread ${t.id === asstThreadId ? 'active' : ''}" onclick="openAsstThread('${t.id}')">
      <span class="t">${esc(t.title)}</span>
      <span class="x" onclick="event.stopPropagation();deleteAsstThread('${t.id}')" title="Delete">&times;</span>
    </div>`).join('');
}

// ── loading ───────────────────────────────────────────────────────

async function openAssistant() {
  await loadAsstThreads();
  if (!asstThreadId) { asstMessages = []; renderAsstLog(); }
  document.getElementById('asst-input')?.focus();
}

async function loadAsstThreads() {
  try {
    asstThreads = await api('GET', '/api/threads');
  } catch (err) {
    asstThreads = [];
    toast('Could not load conversations: ' + esc(err.message), 'error');
  }
  renderAsstThreads();
}

/** Turn a stored thread into what the log renders. Tool traffic is folded
 *  away - the answer matters, not the plumbing that produced it. */
function asstMessagesFrom(thread) {
  const out = [];
  for (const m of thread.messages || []) {
    if (typeof m.content === 'string') {
      out.push({ role: m.role, text: m.content });
      continue;
    }
    const blocks = Array.isArray(m.content) ? m.content : [];
    const text = blocks.filter((b) => b.type === 'text').map((b) => b.text).join('').trim();
    const tools = blocks.filter((b) => b.type === 'tool_use').map((b) => ({ name: b.name, state: 'done' }));
    if (text || tools.length) out.push({ role: m.role, text, tools });
  }
  // Drop assistant turns that were only a tool call with nothing said.
  return out.filter((m) => m.text || m.role === 'user');
}

async function openAsstThread(id) {
  try {
    const thread = await api('GET', '/api/threads/' + id);
    asstThreadId = thread.id;
    asstMessages = asstMessagesFrom(thread);
    const all = await api('GET', '/api/proposals?threadId=' + thread.id).catch(() => []);
    asstPending = all.filter((p) => p.status === 'pending');
    asstDone = all.filter((p) => p.status === 'confirmed');
    renderAsstThreads();
    renderAsstLog();
    document.getElementById('asst-input')?.focus();
  } catch (err) {
    toast('Could not open that conversation: ' + esc(err.message), 'error');
  }
}

function newAsstThread() {
  asstThreadId = null;
  asstMessages = [];
  asstPending = [];
  asstDone = [];
  renderAsstThreads();
  renderAsstLog();
  document.getElementById('asst-input')?.focus();
}

async function deleteAsstThread(id) {
  if (!confirm('Delete this conversation?')) return;
  try {
    await api('DELETE', '/api/threads/' + id);
    if (asstThreadId === id) newAsstThread();
    await loadAsstThreads();
  } catch (err) {
    toast('Delete failed: ' + esc(err.message), 'error');
  }
}

// ── asking ────────────────────────────────────────────────────────

function asstGrow(el) {
  el.style.height = 'auto';
  el.style.height = Math.min(160, el.scrollHeight) + 'px';
}

function asstKey(e) {
  if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); sendAsst(); }
}

function askAsstSuggestion(button) {
  const input = document.getElementById('asst-input');
  input.value = button.textContent;
  sendAsst();
}

async function sendAsst() {
  if (asstBusy) return;
  const input = document.getElementById('asst-input');
  const text = (input.value || '').trim();
  if (!text) return;

  asstBusy = true;
  document.getElementById('asst-send').disabled = true;
  input.value = '';
  asstGrow(input);

  asstMessages.push({ role: 'user', text });
  const pending = { role: 'thinking', tools: [] };
  asstMessages.push(pending);
  renderAsstLog();

  try {
    const res = await fetch('/api/assistant/chat', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-Session-Token': sessionStorage.getItem('irb_token') || '',
        Accept: 'text/event-stream',
      },
      body: JSON.stringify({ text, threadId: asstThreadId }),
    });

    if (!res.ok) {
      let message = `HTTP ${res.status}`;
      try { message = (await res.json()).error || message; } catch (_) { /* not json */ }
      throw new Error(message);
    }

    await readAsstStream(res, pending);
  } catch (err) {
    const at = asstMessages.indexOf(pending);
    if (at !== -1) asstMessages.splice(at, 1);
    asstMessages.push({ role: 'assistant', text: `Couldn't answer that — ${err.message}` });
    renderAsstLog();
  } finally {
    asstBusy = false;
    document.getElementById('asst-send').disabled = false;
    input.focus();
  }
}

/** Read the SSE body, updating the pending bubble as events arrive. */
async function readAsstStream(res, pending) {
  const reader = res.body.getReader();
  const decoder = new TextDecoder();
  let buffer = '';

  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    buffer += decoder.decode(value, { stream: true });

    let split;
    while ((split = buffer.indexOf('\n\n')) !== -1) {
      const frame = buffer.slice(0, split);
      buffer = buffer.slice(split + 2);

      const event = (/^event: (.+)$/m.exec(frame) || [])[1];
      const raw = (/^data: (.+)$/m.exec(frame) || [])[1];
      if (!event || !raw) continue;

      let data;
      try { data = JSON.parse(raw); } catch { continue; }

      if (event === 'tool') {
        if (data.state === 'start') {
          pending.tools.push({ name: data.name, state: 'running' });
        } else {
          const running = pending.tools.filter((t) => t.name === data.name && t.state === 'running').pop();
          if (running) { running.state = 'done'; running.failed = Boolean(data.failed); }
        }
        renderAsstLog();
      } else if (event === 'done') {
        const at = asstMessages.indexOf(pending);
        const answer = {
          role: 'assistant',
          text: data.reply || '(no answer)',
          tools: pending.tools.map((t) => ({ ...t, state: 'done' })),
        };
        if (at !== -1) asstMessages.splice(at, 1, answer); else asstMessages.push(answer);

        asstPending = data.pending || [];

        if (data.threadId && data.threadId !== asstThreadId) {
          asstThreadId = data.threadId;
          loadAsstThreads();
        }
        renderAsstLog();
      } else if (event === 'failed') {
        throw new Error(data.error || 'The assistant failed');
      }
    }
  }
}
