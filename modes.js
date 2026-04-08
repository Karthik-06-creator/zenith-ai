/* ═══════════════════════════════════════════
   ZENITH AI MENTOR — STUDY MODES (modes.js)
   Pomodoro timer · 4 modes · Session logging
═══════════════════════════════════════════ */

// ── MODE CONFIG ────────────────────────────
const MODES = {
  focus:    { name:'Deep Focus',       emoji:'🎯', work:25, brk:5,  sessions:4, xp:30 },
  revision: { name:'Revision Mode',    emoji:'📖', work:20, brk:7,  sessions:4, xp:25 },
  exam:     { name:'Exam Blitz',       emoji:'⚡', work:45, brk:5,  sessions:3, xp:50 },
  relaxed:  { name:'Relaxed Learning', emoji:'🌿', work:15, brk:10, sessions:6, xp:15 }
};

let activeMode    = 'focus';
let timerInterval = null;
let timerSeconds  = 25 * 60;
let totalSeconds  = 25 * 60;
let isRunning     = false;
let isBreak       = false;
let sessionsDone  = 0;
let sessionsTotal = 4;

// ── SELECT MODE ────────────────────────────
function selectMode(mode) {
  if(isRunning) { showToast('⚠️ Stop the current timer first'); return; }
  activeMode = mode;

  // Update UI highlight
  document.querySelectorAll('.mode-card').forEach(c => c.classList.remove('active-mode'));
  document.getElementById('mode-' + mode)?.classList.add('active-mode');

  // Reset timer for new mode
  resetTimer();

  // Update chat mode selector to match
  const sel = document.getElementById('chat-mode-select');
  if(sel) sel.value = mode;
}

// ── TIMER ──────────────────────────────────
function toggleTimer() {
  if(isRunning) pauseTimer();
  else startTimer();
}

function startTimer() {
  if(timerSeconds <= 0) resetTimer();
  isRunning = true;
  document.getElementById('timer-start-btn').textContent = '⏸ Pause';

  timerInterval = setInterval(() => {
    timerSeconds--;
    updateTimerDisplay();
    updateTimerRing();

    if(timerSeconds <= 0) {
      clearInterval(timerInterval);
      isRunning = false;
      onPhaseComplete();
    }
  }, 1000);
}

function pauseTimer() {
  clearInterval(timerInterval);
  isRunning = false;
  document.getElementById('timer-start-btn').textContent = '▶ Resume';
}

function resetTimer() {
  clearInterval(timerInterval);
  isRunning = false;
  isBreak = false;
  const cfg = MODES[activeMode];
  timerSeconds = cfg.work * 60;
  totalSeconds = cfg.work * 60;
  sessionsTotal = cfg.sessions;
  document.getElementById('timer-start-btn').textContent = '▶ Start';
  document.getElementById('timer-phase').textContent = cfg.name;
  updateTimerDisplay();
  updateTimerRing();
  updateSessionInfo();
}

function skipPhase() {
  clearInterval(timerInterval);
  isRunning = false;
  timerSeconds = 0;
  onPhaseComplete();
}

function onPhaseComplete() {
  playBeep();
  if(!isBreak) {
    // Work phase done → log session, award XP
    sessionsDone++;
    const cfg = MODES[activeMode];
    logSession(cfg);
    awardXP(cfg.xp, `${cfg.emoji} Completed ${cfg.name} session`);
    checkBadge('session_5',  getState('sessions',[]).length >= 5);
    checkBadge('session_20', getState('sessions',[]).length >= 20);
    showToast(`✅ Session complete! +${cfg.xp} XP earned 🎉`);

    if(sessionsDone >= sessionsTotal) {
      // All sessions done
      showToast(`🏆 All ${sessionsTotal} sessions complete! Take a long break!`);
      sessionsDone = 0;
      resetTimer();
      return;
    }

    // Start break
    isBreak = true;
    timerSeconds = cfg.brk * 60;
    totalSeconds = cfg.brk * 60;
    document.getElementById('timer-phase').textContent = '☕ Break Time';
    document.getElementById('timer-start-btn').textContent = '▶ Start Break';
  } else {
    // Break done → back to work
    isBreak = false;
    const cfg = MODES[activeMode];
    timerSeconds = cfg.work * 60;
    totalSeconds = cfg.work * 60;
    document.getElementById('timer-phase').textContent = cfg.name;
    document.getElementById('timer-start-btn').textContent = '▶ Start';
    showToast('⚡ Break over! Time to focus!');
  }

  updateTimerDisplay();
  updateTimerRing();
  updateSessionInfo();
}

// ── DISPLAY ────────────────────────────────
function updateTimerDisplay() {
  const m = Math.floor(timerSeconds / 60).toString().padStart(2,'0');
  const s = (timerSeconds % 60).toString().padStart(2,'0');
  const el = document.getElementById('timer-display');
  if(el) el.textContent = `${m}:${s}`;
}

function updateTimerRing() {
  const ring = document.getElementById('timer-ring');
  if(!ring) return;
  const circum = 2 * Math.PI * 88; // 553
  const pct  = timerSeconds / totalSeconds;
  const offset = circum * (1 - pct);
  ring.setAttribute('stroke-dasharray', circum);
  ring.setAttribute('stroke-dashoffset', offset);
}

function updateSessionInfo() {
  const el = document.getElementById('session-info');
  if(el) {
    const todaySessions = getState('sessions',[]).filter(s => new Date(s.date).toDateString() === new Date().toDateString()).length;
    el.textContent = `Session ${sessionsDone + 1} of ${sessionsTotal} · ${todaySessions} sessions completed today`;
  }
}

// ── SESSION LOGGING ────────────────────────
function logSession(cfg) {
  const sessions = getState('sessions', []);
  sessions.push({
    mode:     activeMode,
    modeEmoji: cfg.emoji,
    modeName: cfg.name,
    duration: cfg.work,
    xp:       cfg.xp,
    date:     new Date().toISOString()
  });
  setState('sessions', sessions);
  addActivity(`Completed ${cfg.emoji} ${cfg.name}`, `+${cfg.xp} XP`);
}

// ── BEEP SOUND ─────────────────────────────
function playBeep() {
  try {
    const ctx = new (window.AudioContext || window.webkitAudioContext)();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.connect(gain); gain.connect(ctx.destination);
    osc.type = 'sine'; osc.frequency.setValueAtTime(880, ctx.currentTime);
    gain.gain.setValueAtTime(0.3, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.8);
    osc.start(ctx.currentTime); osc.stop(ctx.currentTime + 0.8);
  } catch(e) { /* audio not available */ }
}

// ── INIT ───────────────────────────────────
window.addEventListener('DOMContentLoaded', () => {
  // Kick off default display
  setTimeout(() => {
    updateTimerDisplay();
    updateTimerRing();
    updateSessionInfo();
    // Highlight default mode card
    document.getElementById('mode-focus')?.classList.add('active-mode');
  }, 400);
});
