/* ═══════════════════════════════════════════
   ZENITH AI MENTOR — CORE APP (app.js)
   Auth · State · Routing · Rewards · Dashboard
═══════════════════════════════════════════ */

// ── CONSTANTS ──────────────────────────────
const LEVELS = [
  { name:'Beginner',  icon:'🌱', min:0,    max:200,  sub:'Just starting your journey' },
  { name:'Scholar',   icon:'📘', min:200,  max:500,  sub:'Knowledge is building up' },
  { name:'Warrior',   icon:'⚔️',  min:500,  max:1000, sub:'Consistency is your weapon' },
  { name:'Master',    icon:'🔥', min:1000, max:2000, sub:'Excellence is your standard' },
  { name:'Zenith',    icon:'🌟', min:2000, max:9999, sub:'You have reached the top' }
];

const BADGES = [
  { id:'first_chat',      icon:'💬', name:'First Words',       desc:'Send your first message',          xp:10  },
  { id:'first_plan',      icon:'📋', name:'Planner',           desc:'Generate your first study plan',   xp:50  },
  { id:'streak_3',        icon:'🔥', name:'Consistent',        desc:'Maintain a 3-day streak',          xp:60  },
  { id:'streak_7',        icon:'👑', name:'Consistency King',  desc:'Maintain a 7-day streak',          xp:100 },
  { id:'session_5',       icon:'⏱️', name:'Focus Master',     desc:'Complete 5 study sessions',        xp:80  },
  { id:'session_20',      icon:'🎯', name:'Deep Focus',        desc:'Complete 20 study sessions',       xp:150 },
  { id:'subjects_3',      icon:'📚', name:'Multi-Scholar',     desc:'Add 3+ subjects',                  xp:40  },
  { id:'xp_500',          icon:'⭐', name:'Rising Star',       desc:'Earn 500 XP',                      xp:0   },
  { id:'checkin',         icon:'🌅', name:'Daily Devotion',    desc:'Complete a daily check-in',        xp:20  },
  { id:'quick_learner',   icon:'⚡', name:'Quick Learner',    desc:'Chat with AI 10 times',            xp:70  },
  { id:'comeback',        icon:'💪', name:'Comeback Kid',      desc:'Resume studying after a break',    xp:30  },
  { id:'week_warrior',    icon:'🗓️', name:'Week Warrior',    desc:'Study for 7 consecutive days',     xp:120 }
];

// ── LOCAL STORAGE HELPERS ──────────────────
const sk = (user, key) => `zenith_${user}_${key}`;
const lsGet = (key, def=null) => { try{ const v=localStorage.getItem(key); return v!==null ? JSON.parse(v) : def; }catch{ return def; } };
const lsSet = (key, val) => localStorage.setItem(key, JSON.stringify(val));

// ── GLOBAL STATE ───────────────────────────
let currentUser = null;
let userProfile = null;

function getState(key, def) { return currentUser ? lsGet(sk(currentUser, key), def) : def; }
function setState(key, val) { if(currentUser) lsSet(sk(currentUser, key), val); }

// ── AUTH ───────────────────────────────────
function openAuth(tab='login') {
  document.getElementById('auth-overlay').classList.remove('hidden');
  switchAuthTab(tab);
}

function closeAuth() {
  document.getElementById('auth-overlay').classList.add('hidden');
}

function switchAuthTab(tab) {
  document.getElementById('auth-form-login').classList.toggle('hidden', tab !== 'login');
  document.getElementById('auth-form-signup').classList.toggle('hidden', tab !== 'signup');
  document.getElementById('tab-login').classList.toggle('active', tab === 'login');
  document.getElementById('tab-signup').classList.toggle('active', tab === 'signup');
  document.getElementById('auth-title').textContent = tab === 'login' ? 'Welcome back' : 'Join Zenith AI';
  document.getElementById('auth-subtitle').textContent = tab === 'login' ? 'Your AI mentor awaits' : 'Start your learning journey';
}

function handleLogin() {
  const user = document.getElementById('login-user').value.trim();
  const pass = document.getElementById('login-pass').value;
  const err  = document.getElementById('login-error');
  err.classList.add('hidden');
  if(!user || !pass) { showErr(err,'Please fill in all fields'); return; }
  const users = lsGet('zenith_users', {});
  if(!users[user]) { showErr(err,'No account found. Please sign up.'); return; }
  if(users[user].password !== btoa(pass)) { showErr(err,'Incorrect password.'); return; }
  loginUser(user, users[user]);
}

function handleSignup() {
  const name = document.getElementById('signup-name').value.trim();
  const user = document.getElementById('signup-user').value.trim().toLowerCase();
  const pass = document.getElementById('signup-pass').value;
  const err  = document.getElementById('signup-error');
  err.classList.add('hidden');
  if(!name || !user || !pass) { showErr(err,'Please fill in all fields'); return; }
  if(pass.length < 6) { showErr(err,'Password must be at least 6 characters'); return; }
  if(!/^[a-z0-9_]+$/.test(user)) { showErr(err,'Username: letters, numbers, underscore only'); return; }
  const users = lsGet('zenith_users', {});
  if(users[user]) { showErr(err,'Username already taken'); return; }
  users[user] = { name, password: btoa(pass), joined: Date.now() };
  lsSet('zenith_users', users);
  loginUser(user, users[user]);
}

function showErr(el, msg) {
  el.textContent = msg;
  el.classList.remove('hidden');
}

function loginUser(username, profile) {
  currentUser = username;
  userProfile = profile;
  lsSet('zenith_current_user', username);
  closeAuth();
  initApp();
}

function handleLogout() {
  if(!confirm('Sign out of Zenith AI?')) return;
  currentUser = null;
  userProfile = null;
  localStorage.removeItem('zenith_current_user');
  document.getElementById('main-app').classList.add('hidden');
  document.getElementById('landing-page').classList.remove('hidden');
}

// ── APP INIT ───────────────────────────────
function initApp() {
  document.getElementById('landing-page').classList.add('hidden');
  document.getElementById('main-app').classList.remove('hidden');

  // Update sidebar profile
  document.getElementById('sb-name').textContent = userProfile.name || currentUser;
  document.getElementById('sb-avatar').textContent = (userProfile.name||currentUser)[0].toUpperCase();

  // Init daily streak
  updateStreak();

  // Update sidebar XP
  renderSidebarXP();

  // Check if API key needed
  if(!lsGet('zenith_api_key')) {
    setTimeout(() => document.getElementById('api-overlay').classList.remove('hidden'), 600);
  } else {
    // Check daily check-in
    checkDailyCheckin();
  }

  // Load dashboard
  switchView('dashboard');
  setTimeout(loadDashboard, 300);
}

// Auto-login on load
window.addEventListener('DOMContentLoaded', () => {
  const saved = lsGet('zenith_current_user');
  if(saved) {
    const users = lsGet('zenith_users', {});
    if(users[saved]) {
      currentUser = saved;
      userProfile = users[saved];
      initApp();
    }
  }
});

// ── API KEY ────────────────────────────────
function saveApiKey() {
  const input = document.getElementById('api-key-input').value.trim();
  const keys = input.split(/[\s,]+/).filter(k => k.startsWith('gsk_'));
  if(keys.length === 0) { alert('Please enter a valid Groq API key (gsk_...)'); return; }
  lsSet('zenith_api_key', keys.join(','));
  document.getElementById('api-overlay').classList.add('hidden');
  checkDailyCheckin();
}

function skipApiKey() {
  document.getElementById('api-overlay').classList.add('hidden');
  checkDailyCheckin();
}

// ── NAVIGATION ─────────────────────────────
function switchView(view) {
  document.querySelectorAll('.view').forEach(v => v.classList.remove('active'));
  document.querySelectorAll('.nav-item').forEach(n => n.classList.remove('active'));
  document.getElementById('view-'+view).classList.add('active');
  document.getElementById('nav-'+view).classList.add('active');

  if(view === 'chat')        setTimeout(()=>{ if(typeof initChat==='function') initChat(); }, 100);
  if(view === 'performance') renderPerformance();
  if(view === 'rewards')     renderRewards();
  if(view === 'history')     renderHistory();
  if(view === 'planner')     renderPlanner();
}

// ── STREAK ────────────────────────────────
function updateStreak() {
  const today = new Date().toDateString();
  const lastLogin = getState('last_login', null);
  let streak = getState('streak', 0);

  if(lastLogin) {
    const diff = (new Date(today) - new Date(lastLogin)) / 86400000;
    if(diff === 1) { streak += 1; checkBadge('streak_3', streak >= 3); checkBadge('streak_7', streak >= 7); checkBadge('week_warrior', streak >= 7); }
    else if(diff > 1) { if(streak > 0) { awardXP(-Math.min(20, streak * 2), 'Streak reset 😢'); } streak = 1; }
  } else { streak = 1; }

  setState('last_login', today);
  setState('streak', streak);
  document.getElementById('sb-streak').textContent = `🔥 ${streak} day streak`;
}

// ── XP & LEVELS ───────────────────────────
function awardXP(amount, reason='Task completed') {
  if(!currentUser) return;
  let xp = getState('xp', 0);
  xp = Math.max(0, xp + amount);
  setState('xp', xp);

  // Log XP history
  const hist = getState('xp_history', []);
  hist.unshift({ amount, reason, date: new Date().toLocaleString(), total: xp });
  if(hist.length > 50) hist.pop();
  setState('xp_history', hist);

  // Badge for 500 XP
  if(xp >= 500) checkBadge('xp_500', true);

  renderSidebarXP();
  addActivity(reason, amount > 0 ? `+${amount} XP` : `${amount} XP`);
}

function getLevelInfo(xp) {
  for(let i = LEVELS.length-1; i >= 0; i--) {
    if(xp >= LEVELS[i].min) return { ...LEVELS[i], index: i };
  }
  return { ...LEVELS[0], index: 0 };
}

function renderSidebarXP() {
  const xp = getState('xp', 0);
  const lvl = getLevelInfo(xp);
  const pct = lvl.max === 9999 ? 100 : Math.min(100, ((xp - lvl.min) / (lvl.max - lvl.min)) * 100);
  document.getElementById('sb-level').textContent = lvl.name;
  document.getElementById('sb-xp').textContent = xp + ' XP';
  document.getElementById('sb-xp-bar').style.width = pct + '%';
  const stat = document.getElementById('stat-xp');
  if(stat) stat.textContent = xp;
}

// ── BADGES ────────────────────────────────
function checkBadge(id, condition) {
  if(!condition) return;
  const earned = getState('badges', []);
  if(earned.includes(id)) return;
  earned.push(id);
  setState('badges', earned);
  const badge = BADGES.find(b => b.id === id);
  if(badge) {
    awardXP(badge.xp, `Badge unlocked: ${badge.name}`);
    showToast(`🎖️ Badge Unlocked: ${badge.name}!`);
  }
}

function showToast(msg) {
  const t = document.createElement('div');
  t.style.cssText = 'position:fixed;bottom:30px;right:30px;background:linear-gradient(135deg,#4f8ef7,#8b5cf6);color:#fff;padding:14px 22px;border-radius:12px;font-size:14px;font-weight:600;z-index:9999;animation:fadeUp .3s ease;box-shadow:0 8px 30px rgba(79,142,247,.4)';
  t.textContent = msg;
  document.body.appendChild(t);
  setTimeout(() => t.remove(), 3500);
}

// ── ACTIVITY FEED ─────────────────────────
function addActivity(text, meta='') {
  const feed = document.getElementById('activity-feed');
  if(!feed) return;
  const item = document.createElement('div');
  item.className = 'activity-item';
  item.innerHTML = `<div class="activity-dot" style="background:var(--accent-blue)"></div><div><div class="activity-text">${text} ${meta ? `<span style='color:var(--success);font-size:11px;font-weight:600'>${meta}</span>` : ''}</div><div class="activity-time">Just now</div></div>`;
  feed.prepend(item);
  // keep max 10
  while(feed.children.length > 10) feed.removeChild(feed.lastChild);
}

// ── DAILY CHECK-IN ────────────────────────
function checkDailyCheckin() {
  const today = new Date().toDateString();
  const last  = getState('last_checkin', null);
  if(last !== today) {
    setTimeout(() => openCheckin(), 800);
  }
}

function openCheckin() {
  document.getElementById('checkin-overlay').classList.remove('hidden');
}

let checkinDifficulty = 'easy';
let checkinMood = 'neutral';

function selectDifficulty(btn) {
  document.querySelectorAll('.difficulty-btn').forEach(b => b.classList.remove('active-diff'));
  btn.classList.add('active-diff');
  checkinDifficulty = btn.dataset.val;
}

function selectMood(btn) {
  document.querySelectorAll('.mood-btn').forEach(b => b.classList.remove('active-mood'));
  btn.classList.add('active-mood');
  checkinMood = btn.dataset.val;
}

async function submitCheckin() {
  const completion = document.getElementById('checkin-completion').value;
  setState('last_checkin', new Date().toDateString());
  setState('checkin_data', { completion, difficulty: checkinDifficulty, mood: checkinMood, date: new Date().toISOString() });

  // Award XP for check-in
  awardXP(20, 'Daily check-in completed');
  checkBadge('checkin', true);

  // Close modal
  document.getElementById('checkin-overlay').classList.add('hidden');

  // Adjust plan if API available
  const apiKey = lsGet('zenith_api_key');
  if(apiKey) {
    adjustPlanFromCheckIn(completion, checkinDifficulty, checkinMood);
  }

  showToast('✅ Check-in complete! Plan updated!');
}

// ── DASHBOARD ─────────────────────────────
function loadDashboard() {
  const xp = getState('xp', 0);
  const streak = getState('streak', 0);
  const subjects = getState('subjects', []);
  const sessions = getState('sessions', []);

  // Compute overall completion
  let completion = 0;
  if(subjects.length > 0) {
    const total = subjects.reduce((a, s) => a + (s.progress || 0), 0);
    completion = Math.round(total / subjects.length);
  }

  // Focus score (sessions * 10, capped 100)
  const focus = Math.min(100, sessions.length * 10);

  document.getElementById('stat-completion').textContent = completion + '%';
  document.getElementById('stat-streak').textContent = streak;
  document.getElementById('stat-focus').textContent = focus;
  document.getElementById('stat-xp').textContent = xp;

  // Greeting
  const hour = new Date().getHours();
  const greeting = hour < 12 ? 'Good morning' : hour < 17 ? 'Good afternoon' : 'Good evening';
  document.getElementById('banner-greeting').textContent = greeting + ', ' + (userProfile.name || currentUser) + '!';

  // Load motivational message
  loadMotivation(xp, streak);
}

async function loadMotivation(xp, streak) {
  const el = document.getElementById('banner-msg');
  const apiKey = lsGet('zenith_api_key');
  if(!apiKey) {
    el.textContent = 'Welcome back! Ready to make today count? Your journey to mastery continues.';
    return;
  }
  try {
    const lvl = getLevelInfo(xp);
    const prompt = `Give ONE motivational sentence (max 20 words) for a student who is Level "${lvl.name}" with a ${streak}-day streak. Be inspiring and specific. No quotes.`;
    const resp = await callAI([{role:'user',parts:[{text:prompt}]}], 'You are a wise, calm mentor. Be concise.', 60);
    el.textContent = resp || 'Keep going — every session brings you closer to mastery!';
  } catch { el.textContent = 'Every expert was once a beginner. Your consistency today builds your brilliance tomorrow.'; }
}

function refreshMotivation() {
  const xp = getState('xp', 0);
  const streak = getState('streak', 0);
  document.getElementById('banner-msg').textContent = 'Getting your message...';
  loadMotivation(xp, streak);
}

// ── PERFORMANCE VIEW ──────────────────────
function renderPerformance() {
  const subjects = getState('subjects', []);
  const sessions = getState('sessions', []);
  const xp = getState('xp', 0);
  const streak = getState('streak', 0);

  // Completion
  let completion = 0;
  if(subjects.length > 0) {
    const total = subjects.reduce((a,s) => a + (s.progress||0), 0);
    completion = Math.round(total / subjects.length);
  }

  // Ring
  const circum = 2 * Math.PI * 68;
  const offset = circum - (completion / 100) * circum;
  const ring = document.getElementById('perf-ring');
  if(ring) { ring.setAttribute('stroke-dasharray', circum); ring.setAttribute('stroke-dashoffset', circum); setTimeout(() => ring.setAttribute('stroke-dashoffset', offset), 100); }
  const rv = document.getElementById('ring-value'); if(rv) rv.textContent = completion + '%';

  const ps = document.getElementById('perf-streak'); if(ps) ps.textContent = streak;
  const pse = document.getElementById('perf-sessions'); if(pse) pse.textContent = sessions.length;
  const px = document.getElementById('perf-xp'); if(px) px.textContent = xp;

  // Subject bars
  const barsEl = document.getElementById('subject-progress-bars');
  if(barsEl) {
    if(subjects.length === 0) { barsEl.innerHTML = '<p style="color:var(--text-muted);font-size:14px">Add subjects in the Study Planner to see progress here.</p>'; }
    else {
      barsEl.innerHTML = subjects.map(s => `
        <div class="subject-bar-item">
          <div class="subject-bar-header">
            <span class="subject-bar-name">${s.emoji||'📚'} ${s.name}</span>
            <span class="subject-bar-pct">${s.progress||0}%</span>
          </div>
          <div class="progress-bar-bg">
            <div class="progress-bar-fill" style="width:${s.progress||0}%"></div>
          </div>
        </div>`).join('');
    }
  }

  // Weekly chart
  drawWeeklyChart(sessions);
}

function drawWeeklyChart(sessions) {
  const canvas = document.getElementById('weekly-chart');
  if(!canvas) return;
  const ctx = canvas.getContext('2d');
  canvas.width = canvas.offsetWidth || 600;
  canvas.height = 120;

  const days = ['Sun','Mon','Tue','Wed','Thu','Fri','Sat'];
  const today = new Date(); const weekData = new Array(7).fill(0);
  sessions.forEach(s => {
    if(!s.date) return;
    const d = new Date(s.date); const diff = Math.floor((today - d) / 86400000);
    if(diff < 7) weekData[d.getDay()] += (s.duration || 25);
  });
  const max = Math.max(...weekData, 1);
  ctx.clearRect(0, 0, canvas.width, canvas.height);

  const barW = (canvas.width - 80) / 7;
  weekData.forEach((val, i) => {
    const x = 40 + i * barW + barW * 0.2;
    const barH = (val / max) * 70;
    const y = 90 - barH;
    const grad = ctx.createLinearGradient(0, y, 0, 90);
    grad.addColorStop(0, '#4f8ef7'); grad.addColorStop(1, '#8b5cf6');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.roundRect(x, y, barW * 0.6, barH, [4,4,0,0]);
    ctx.fill();
    ctx.fillStyle = '#4b5563'; ctx.font = '11px Inter'; ctx.textAlign = 'center';
    ctx.fillText(days[i], x + barW * 0.3, 108);
    if(val > 0) { ctx.fillStyle = '#94a3b8'; ctx.fillText(val+'m', x + barW*0.3, y-6); }
  });
}

// ── AI PROVIDER ROUTING ───────────────────
// Translates and routes to Groq API

async function callAI(messages, systemPrompt, maxTokens=800) {
  const stored = lsGet('zenith_api_key');
  if(!stored) throw new Error('No API key configured');

  const apiKeys = stored.split(',').filter(k => k.trim());
  let lastError;

  for(const apiKey of apiKeys) {
    try {
      return await callGroq(apiKey, messages, systemPrompt, maxTokens);
    } catch(err) {
      if(err.message.includes('quota') || err.message.includes('limit') || err.message.includes('429') || err.message.includes('disabled') || err.message.includes('not found') || err.message.toLowerCase().includes('exceeded')) {
        lastError = err;
        console.warn(`Key ${apiKey.slice(0, 10)}... failed, trying next key...`);
        continue;
      }
      throw err;
    }
  }
  throw new Error(`All provided API keys hit limits or failed.\n\n${lastError?.message || ''}`);
}

const GROQ_MODELS = ['llama-3.1-8b-instant'];
async function callGroq(apiKey, messages, systemPrompt, maxTokens) {
  let lastError;
  for(const model of GROQ_MODELS) {
    try {
      // Convert to standard OpenAI format
      const openAiMsgs = [{ role: 'system', content: systemPrompt }];
      if (messages) {
        messages.forEach(m => {
          openAiMsgs.push({ role: m.role === 'model' ? 'assistant' : 'user', content: m.parts[0].text });
        });
      }

      const resp = await fetch('https://api.groq.com/openai/v1/chat/completions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${apiKey}` },
        body: JSON.stringify({
          model: model,
          messages: openAiMsgs,
          max_tokens: maxTokens,
          temperature: 0.85
        })
      });

      if(!resp.ok) { 
        const e = await resp.json().catch(()=>({})); 
        throw new Error(e.error?.message || `Groq API error ${resp.status}`); 
      }
      const data = await resp.json();
      return data.choices?.[0]?.message?.content || '';
    } catch(err) {
      if(err.message.includes('quota') || err.message.includes('limit') || err.message.includes('429')) { lastError = err; continue; }
      throw err;
    }
  }
  throw new Error(`All Groq models hit quota limits.\n\n${lastError?.message || ''}`);
}

// Adjust plan from check-in data
async function adjustPlanFromCheckIn(completion, difficulty, mood) {
  const subjects = getState('subjects', []);
  if(subjects.length === 0) return;
  const apiKey = lsGet('zenith_api_key');
  if(!apiKey) return;
  try {
    const names = subjects.map(s=>s.name).join(', ');
    const prompt = `Student has ${names} as subjects. Yesterday's completion: ${completion}%. Difficulty felt: ${difficulty}. Today's mood: ${mood}. Give a short (3 bullet points) adjusted study advice for today. Be specific, concise, and encouraging.`;
    const advice = await callAI([{role:'user',parts:[{text:prompt}]}], MENTOR_SYSTEM_PROMPT, 300);
    if(advice) {
      document.getElementById('banner-msg').textContent = advice.replace(/\*\*/g,'').replace(/\n/g,' ').slice(0,200);
    }
  } catch(e) { console.warn('Checkin adjust failed:', e); }
}

const MENTOR_SYSTEM_PROMPT = `You are Zenith AI Mentor, a calm, intelligent, and highly supportive personal tutor.
- Teach like an expert: clear structure, examples, analogies
- Break down complex topics into digestible steps
- Adapt your language to the student's apparent level
- Provide structured study plans when asked
- Motivate with wisdom and warmth — avoid hollow phrases
- Be concise but thorough; avoid repetition
- Use markdown formatting: **bold**, *italic*, bullet lists
- Remember previous context in the conversation
- When giving study plans, use clear sections with headings`;
