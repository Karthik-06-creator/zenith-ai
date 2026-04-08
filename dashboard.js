/* ═══════════════════════════════════════════
   ZENITH AI MENTOR — REWARDS & DASHBOARD (dashboard.js)
   XP · Levels · Badges · Performance rendering
═══════════════════════════════════════════ */

// ── RENDER REWARDS VIEW ───────────────────
function renderRewards() {
  const xp      = getState('xp', 0);
  const earned  = getState('badges', []);
  const hist    = getState('xp_history', []);
  const lvl     = getLevelInfo(xp);

  // Level card
  const pct = lvl.max === 9999 ? 100 : Math.min(100, ((xp - lvl.min) / (lvl.max - lvl.min)) * 100);
  const nextXP = lvl.max === 9999 ? 0 : lvl.max - xp;

  const liEl  = document.getElementById('reward-level-icon');
  const lnEl  = document.getElementById('reward-level-name');
  const lsEl  = document.getElementById('reward-level-sub');
  const lfEl  = document.getElementById('reward-xp-fill');
  const ltEl  = document.getElementById('reward-xp-text');

  if(liEl) liEl.textContent = lvl.icon;
  if(lnEl) lnEl.textContent = lvl.name;
  if(lsEl) lsEl.textContent = lvl.sub;
  if(lfEl) { lfEl.style.width = '0%'; setTimeout(() => lfEl.style.width = pct + '%', 100); }
  if(ltEl) ltEl.textContent = lvl.max === 9999 ? `${xp} XP — Maximum Level! 🌟` : `${xp} / ${lvl.max} XP · ${nextXP} XP to next level`;

  // XP History
  const histEl = document.getElementById('xp-history-list');
  if(histEl) {
    if(hist.length === 0) {
      histEl.innerHTML = '<div style="color:var(--text-muted);font-size:14px;padding:20px 0">Complete tasks to earn XP and see your history here!</div>';
    } else {
      histEl.innerHTML = hist.slice(0, 12).map(h => `
        <div class="xp-row">
          <span>${h.reason}</span>
          <span class="xp-amount">+${h.amount} XP</span>
        </div>`).join('');
    }
  }

  // Badges grid
  const badgesEl = document.getElementById('badges-grid');
  if(badgesEl) {
    badgesEl.innerHTML = BADGES.map(b => {
      const unlocked = earned.includes(b.id);
      return `
        <div class="badge-card ${unlocked ? 'unlocked' : 'locked'}" title="${unlocked ? 'Unlocked!' : 'Locked — ' + b.desc}">
          <span class="badge-icon">${b.icon}</span>
          <div class="badge-name">${b.name}</div>
          <div class="badge-desc">${b.desc}</div>
          ${unlocked ? `<div style="color:var(--accent-blue);font-size:11px;margin-top:5px;font-weight:600">+${b.xp} XP ✓</div>` : `<div style="color:var(--text-muted);font-size:11px;margin-top:5px">${b.xp > 0 ? '+'+b.xp+' XP' : ''}</div>`}
        </div>`;
    }).join('');
  }
}

// ── RENDER HISTORY VIEW ───────────────────
function renderHistory() {
  switchHistoryTab('chat');
}

function switchHistoryTab(tab) {
  ['chat','plans','sessions'].forEach(t => {
    document.getElementById(`htab-${t}`)?.classList.toggle('active', t === tab);
    document.getElementById(`history-${t}-content`)?.classList.toggle('hidden', t !== tab);
  });

  if(tab === 'chat')     renderChatHistory();
  if(tab === 'plans')    renderPlanHistory();
  if(tab === 'sessions') renderSessionHistory();
}

function renderChatHistory() {
  const hist    = getState('chat_history', []);
  const listEl  = document.getElementById('chat-history-list');
  if(!listEl) return;

  if(hist.length === 0) {
    listEl.innerHTML = '<p style="color:var(--text-muted);font-size:14px;padding:20px 0">No chat history yet. Start a conversation with your AI mentor!</p>';
    return;
  }

  // Group by date
  const grouped = {};
  hist.forEach(m => {
    const d = m.time ? new Date().toLocaleDateString() : 'Today';
    if(!grouped[d]) grouped[d] = [];
    grouped[d].push(m);
  });

  // Show last 30 user messages as preview items
  const userMsgs = hist.filter(m => m.role === 'user').slice(-30).reverse();
  listEl.innerHTML = userMsgs.map((m, i) => `
    <div class="history-item glass-card" onclick="loadHistoryChat(${hist.indexOf(m)})">
      <div class="history-date-badge">${m.time || 'Today'}</div>
      <div class="history-content">
        <div class="history-preview">${escapeHtml(m.text?.slice(0, 80) || '')}${m.text?.length > 80 ? '...' : ''}</div>
        <div class="history-meta">You · Chat session</div>
      </div>
    </div>`).join('');
}

function renderPlanHistory() {
  const plans  = getState('plan_history', []);
  const listEl = document.getElementById('plans-history-list');
  if(!listEl) return;

  if(plans.length === 0) {
    listEl.innerHTML = '<p style="color:var(--text-muted);font-size:14px;padding:20px 0">No saved plans yet. Generate a study plan from the Study Planner.</p>';
    return;
  }

  listEl.innerHTML = plans.map(p => `
    <div class="history-item glass-card">
      <div class="history-date-badge">${new Date(p.date).toLocaleDateString()}</div>
      <div class="history-content">
        <div class="history-preview">📚 ${p.subject} — Study Plan</div>
        <div class="history-meta">${new Date(p.date).toLocaleString()}</div>
        <div style="margin-top:10px;font-size:12px;color:var(--text-secondary);line-height:1.7">${(p.plans?.daily || '').replace(/<[^>]+>/g,'').slice(0, 150)}...</div>
      </div>
    </div>`).join('');
}

function renderSessionHistory() {
  const sessions = getState('sessions', []);
  const listEl   = document.getElementById('sessions-history-list');
  if(!listEl) return;

  if(sessions.length === 0) {
    listEl.innerHTML = '<p style="color:var(--text-muted);font-size:14px;padding:20px 0">No study sessions recorded yet. Use Study Modes to start tracking.</p>';
    return;
  }

  listEl.innerHTML = sessions.slice().reverse().map(s => `
    <div class="history-item glass-card">
      <div class="history-date-badge">${s.mode || 'Focus'}</div>
      <div class="history-content">
        <div class="history-preview">${s.modeEmoji || '⏱️'} ${s.modeName || 'Study Session'} · ${s.duration || 25} min</div>
        <div class="history-meta">${new Date(s.date).toLocaleString()} · +${s.xp || 20} XP earned</div>
      </div>
    </div>`).join('');
}

function loadHistoryChat(idx) {
  // Switch to chat view showing context
  switchView('chat');
  showToast('💬 Showing chat history');
}

function confirmClearHistory() {
  if(!confirm('Clear ALL history? This removes chat history, plan history, and session records. XP and badges are kept.')) return;
  setState('chat_history', []);
  setState('plan_history', []);
  setState('sessions', []);
  chatHistory = []; chatContext = [];
  renderHistory();
  showToast('🗑️ History cleared');
}
