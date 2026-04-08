/* ═══════════════════════════════════════════
   ZENITH AI MENTOR — STUDY PLANNER (planner.js)
   Multi-subject planner with AI-generated plans
═══════════════════════════════════════════ */

const SUBJECT_EMOJIS = {
  math:'➕', mathematics:'➕', physics:'⚛️', chemistry:'🧪', biology:'🧬',
  history:'🏛️', geography:'🌍', english:'📖', literature:'📜', programming:'💻',
  computer:'💻', science:'🔬', economics:'📈', business:'💼', art:'🎨',
  music:'🎵', psychology:'🧠', philosophy:'💡', french:'🇫🇷', spanish:'🇪🇸',
  default:'📚'
};

function getSubjectEmoji(name) {
  const key = name.toLowerCase().split(' ')[0];
  return SUBJECT_EMOJIS[key] || SUBJECT_EMOJIS.default;
}

// ── ADD SUBJECT ────────────────────────────
function addSubject() {
  const input = document.getElementById('subject-input');
  const name = input.value.trim();
  if(!name) { input.focus(); return; }

  const subjects = getState('subjects', []);
  if(subjects.some(s => s.name.toLowerCase() === name.toLowerCase())) {
    showToast('⚠️ Subject already added!'); input.value = ''; return;
  }

  const subject = {
    id: Date.now(),
    name,
    emoji: getSubjectEmoji(name),
    progress: 0,
    addedAt: new Date().toISOString(),
    plans: { daily: '', weekly: '', priority: '' }
  };

  subjects.push(subject);
  setState('subjects', subjects);
  input.value = '';

  // Badge checks
  if(subjects.length >= 3) checkBadge('subjects_3', true);

  renderPlanner();
  awardXP(5, `Added subject: ${name}`);

  // Auto-generate plan if API available
  if(lsGet('zenith_api_key')) {
    setTimeout(() => generatePlan(subject.id), 500);
  }
}

// ── RENDER PLANNER ────────────────────────
function renderPlanner() {
  const subjects = getState('subjects', []);
  const grid = document.getElementById('subjects-grid');
  if(!grid) return;

  if(subjects.length === 0) {
    grid.innerHTML = `<div class="empty-state"><div class="empty-state-icon">📖</div><p>No subjects yet. Add your first subject above to get started!</p></div>`;
    return;
  }

  grid.innerHTML = subjects.map(s => renderSubjectCard(s)).join('');
}

function renderSubjectCard(s) {
  return `
  <div class="subject-card glass-card" id="subcard-${s.id}">
    <div class="subject-card-header">
      <div class="subject-title">
        <div class="subject-emoji">${s.emoji}</div>
        <div>
          <div class="subject-name">${s.name}</div>
          <div class="subject-meta">Added ${new Date(s.addedAt).toLocaleDateString()}</div>
        </div>
      </div>
      <div class="subject-actions">
        <button class="icon-btn" onclick="generatePlan(${s.id})" title="Generate Plan">🤖</button>
        <button class="icon-btn" onclick="updateSubjectProgress(${s.id})" title="Update Progress">📈</button>
        <button class="icon-btn danger" onclick="removeSubject(${s.id})" title="Remove">🗑</button>
      </div>
    </div>
    <div class="plan-tabs">
      <button class="plan-tab active" onclick="switchPlanTab(${s.id},'daily',this)">Daily</button>
      <button class="plan-tab" onclick="switchPlanTab(${s.id},'weekly',this)">Weekly</button>
      <button class="plan-tab" onclick="switchPlanTab(${s.id},'priority',this)">Priority</button>
    </div>
    <div class="plan-content" id="plan-daily-${s.id}">
      ${s.plans?.daily ? formatPlanText(s.plans.daily) : '<span style="color:var(--text-muted)">Click 🤖 to generate your AI plan</span>'}
    </div>
    <div class="plan-content hidden" id="plan-weekly-${s.id}">
      ${s.plans?.weekly ? formatPlanText(s.plans.weekly) : '<span style="color:var(--text-muted)">Click 🤖 to generate your AI plan</span>'}
    </div>
    <div class="plan-content hidden" id="plan-priority-${s.id}">
      ${s.plans?.priority ? formatPlanText(s.plans.priority) : '<span style="color:var(--text-muted)">Click 🤖 to generate your AI plan</span>'}
    </div>
    <div class="subject-progress">
      <div class="progress-label">
        <span>Progress</span><span>${s.progress || 0}%</span>
      </div>
      <div class="progress-bar-bg">
        <div class="progress-bar-fill" style="width:${s.progress || 0}%"></div>
      </div>
    </div>
  </div>`;
}

function formatPlanText(text) {
  return text
    .replace(/\*\*(.+?)\*\*/g,'<strong>$1</strong>')
    .replace(/^- (.+)$/gm,'<li>$1</li>')
    .replace(/^\d+\. (.+)$/gm,'<li>$1</li>')
    .replace(/^### (.+)$/gm,'<strong style="color:var(--accent-blue)">$1</strong>')
    .replace(/\n/g,'<br/>');
}

// ── PLAN TABS ─────────────────────────────
function switchPlanTab(id, tab, btn) {
  const card = document.getElementById('subcard-'+id);
  if(!card) return;
  card.querySelectorAll('.plan-tab').forEach(t => t.classList.remove('active'));
  btn.classList.add('active');
  card.querySelectorAll('.plan-content').forEach(c => c.classList.add('hidden'));
  document.getElementById(`plan-${tab}-${id}`).classList.remove('hidden');
}

// ── GENERATE PLAN ─────────────────────────
async function generatePlan(subjectId) {
  const subjects = getState('subjects', []);
  const s = subjects.find(x => x.id === subjectId);
  if(!s) return;

  const apiKey = lsGet('zenith_api_key');
  if(!apiKey) { showToast('⚠️ Add your Groq API key to generate plans'); return; }

  // Show loading state
  ['daily','weekly','priority'].forEach(tab => {
    const el = document.getElementById(`plan-${tab}-${subjectId}`);
    if(el) el.innerHTML = `<div class="loading"><div class="loading-spinner"></div> Generating AI plan...</div>`;
  });

  try {
    const checkinData = getState('checkin_data', {});
    const mood = checkinData.mood || 'neutral';
    const userLevel = getLevelInfo(getState('xp',0)).name;

    const prompt = `Create a study plan for a ${userLevel}-level student studying "${s.name}". The student's current mood is "${mood}".

Return EXACTLY this structure (use the exact labels):

DAILY PLAN:
Write 4-5 specific tasks for today, with time estimates. List as bullet points.

WEEKLY ROADMAP:
Write a 5-day breakdown (Mon-Fri) with topics for each day. 

PRIORITY TOPICS:
List the top 5 most important topics to master for ${s.name}, with one-line explanation each.

Be specific, actionable, and encouraging. No vague advice.`;

    const response = await callAI([{role:'user',parts:[{text:prompt}]}], MENTOR_SYSTEM_PROMPT, 700);

    // Parse sections
    const plans = parsePlanResponse(response);
    s.plans = plans;
    s.lastPlanGenerated = new Date().toISOString();

    // Save
    const idx = subjects.findIndex(x => x.id === subjectId);
    subjects[idx] = s;
    setState('subjects', subjects);

    // Save to plan history
    const planHistory = getState('plan_history', []);
    planHistory.unshift({ subject: s.name, plans, date: new Date().toISOString() });
    if(planHistory.length > 30) planHistory.pop();
    setState('plan_history', planHistory);

    // Update UI
    ['daily','weekly','priority'].forEach(tab => {
      const el = document.getElementById(`plan-${tab}-${subjectId}`);
      if(el) el.innerHTML = formatPlanText(plans[tab] || 'Plan generated — click refresh to retry.');
    });

    awardXP(50, `Plan generated for ${s.name}`);
    checkBadge('first_plan', true);
    showToast(`✅ Plan generated for ${s.name}!`);

  } catch(err) {
    ['daily','weekly','priority'].forEach(tab => {
      const el = document.getElementById(`plan-${tab}-${subjectId}`);
      if(el) el.innerHTML = `<span style="color:var(--danger)">❌ Error: ${err.message}</span>`;
    });
  }
}

function parsePlanResponse(text) {
  const extract = (label) => {
    const re = new RegExp(`${label}[:\\n]([\\s\\S]*?)(?=\\n[A-Z ]+:|$)`, 'i');
    const m = text.match(re);
    return m ? m[1].trim() : text;
  };
  return {
    daily:    extract('DAILY PLAN'),
    weekly:   extract('WEEKLY ROADMAP'),
    priority: extract('PRIORITY TOPICS')
  };
}

// ── GENERATE ALL PLANS ────────────────────
async function generateAllPlans() {
  const subjects = getState('subjects', []);
  if(subjects.length === 0) { showToast('⚠️ Add subjects first!'); return; }
  const btn = document.getElementById('gen-all-btn');
  btn.disabled = true; btn.textContent = '⏳ Generating...';
  for(const s of subjects) { await generatePlan(s.id); await delay(800); }
  btn.disabled = false; btn.textContent = '🤖 Generate All Plans';
}

// ── UPDATE PROGRESS ───────────────────────
function updateSubjectProgress(id) {
  const subjects = getState('subjects', []);
  const s = subjects.find(x => x.id === id);
  if(!s) return;
  const val = prompt(`Progress for ${s.name} (0-100%):`, s.progress || 0);
  if(val === null) return;
  const pct = Math.min(100, Math.max(0, parseInt(val) || 0));
  s.progress = pct;
  subjects[subjects.findIndex(x=>x.id===id)] = s;
  setState('subjects', subjects);
  awardXP(pct >= 100 ? 100 : 10, `Updated ${s.name} progress to ${pct}%`);
  renderPlanner();
  if(pct >= 100) showToast(`🎉 ${s.name} completed! Excellent work!`);
}

// ── REMOVE SUBJECT ────────────────────────
function removeSubject(id) {
  if(!confirm('Remove this subject and its plan?')) return;
  const subjects = getState('subjects', []).filter(s => s.id !== id);
  setState('subjects', subjects);
  renderPlanner();
}

const delay = ms => new Promise(r => setTimeout(r, ms));
