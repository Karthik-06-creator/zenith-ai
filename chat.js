/* ═══════════════════════════════════════════
   ZENITH AI MENTOR — CHAT MODULE (chat.js)
   Gemini-powered mentor chat with memory
═══════════════════════════════════════════ */

let chatHistory = [];      // full history (saved to LS)
let chatContext  = [];      // last 10 msgs for API context
let chatMode     = 'default';
let isAiTyping   = false;
let chatMsgCount = 0;
let chatInitialized = false;

// ── INIT CHAT ──────────────────────────────
function initChat() {
  if(chatInitialized) return;
  chatInitialized = true;
  const saved = getState('chat_history', []);
  chatHistory = saved;
  chatContext  = saved.slice(-10).map(m => ({ role: m.role, parts: [{ text: m.text }] }));
  chatMsgCount = saved.filter(m => m.role === 'user').length;

  // re-render last 20 messages
  const welcome = document.getElementById('welcome-msg');
  if(saved.length > 0 && welcome) welcome.style.display = 'none';
  saved.slice(-20).forEach(m => appendMessage(m.role, m.text, m.time, false));
  scrollChat();
}

// ── SEND MESSAGE ───────────────────────────
async function sendMessage() {
  if(isAiTyping) return;
  const input = document.getElementById('chat-input');
  const text = input.value.trim();
  if(!text) return;

  // Hide suggestions
  document.getElementById('chat-suggestions').style.display = 'none';

  input.value = '';
  input.style.height = 'auto';

  // Append user message
  const time = new Date().toLocaleTimeString([], {hour:'2-digit', minute:'2-digit'});
  appendMessage('user', text, time, true);

  // Check API key
  const apiKey = lsGet('zenith_api_key');
  if(!apiKey) {
    appendMessage('model', '⚠️ No API key configured. Please go to Settings and add your Groq API key to enable AI responses.', time, true);
    return;
  }

  // Show typing
  const typingEl = showTyping();
  isAiTyping = true;
  document.getElementById('send-btn').disabled = true;

  try {
    // Build context (last 10 messages)
    chatContext.push({ role: 'user', parts: [{ text }] });
    if(chatContext.length > 10) chatContext.shift();

    const modeInstructions = getModeInstructions(chatMode);
    const systemPrompt = MENTOR_SYSTEM_PROMPT + '\n\n' + modeInstructions;

    const response = await callAI(chatContext, systemPrompt, 900);

    typingEl.remove();

    const aiTime = new Date().toLocaleTimeString([], {hour:'2-digit', minute:'2-digit'});
    appendMessage('model', response, aiTime, true);

    // Update context with AI response
    chatContext.push({ role: 'model', parts: [{ text: response }] });
    if(chatContext.length > 10) chatContext.shift();

    // Save to history
    chatHistory.push({ role: 'user',  text, time });
    chatHistory.push({ role: 'model', text: response, time: aiTime });
    if(chatHistory.length > 200) chatHistory = chatHistory.slice(-200);
    setState('chat_history', chatHistory);

    // XP for first chat, every 10 chats
    chatMsgCount++;
    if(chatMsgCount === 1) {
      awardXP(10, 'First AI conversation!');
      checkBadge('first_chat', true);
    }
    if(chatMsgCount % 10 === 0) {
      awardXP(15, 'Active chat milestone');
      checkBadge('quick_learner', chatMsgCount >= 10);
    }

  } catch(err) {
    typingEl.remove();
    const errTime = new Date().toLocaleTimeString([], {hour:'2-digit', minute:'2-digit'});
    appendMessage('model', `❌ **Error:** ${err.message || 'Could not reach AI. Please check your API key and internet connection.'}`, errTime, true);
  }

  isAiTyping = false;
  document.getElementById('send-btn').disabled = false;
  scrollChat();
}

// ── APPEND MESSAGE ────────────────────────
function appendMessage(role, text, time, save=false) {
  const messagesEl = document.getElementById('chat-messages');
  const isUser = role === 'user';

  const div = document.createElement('div');
  div.className = 'message' + (isUser ? ' user' : '');

  const avatarContent = isUser ? (currentUser?.[0]?.toUpperCase() || '👤') : '🧠';
  const formattedText = isUser ? escapeHtml(text) : formatMarkdown(text);

  div.innerHTML = `
    <div class="msg-avatar">${avatarContent}</div>
    <div class="msg-content">
      <div class="msg-bubble">${formattedText}</div>
      <div class="msg-time">${time || ''}</div>
    </div>`;
  messagesEl.appendChild(div);

  if(save) scrollChat();
}

// ── SHOW TYPING INDICATOR ─────────────────
function showTyping() {
  const messagesEl = document.getElementById('chat-messages');
  const div = document.createElement('div');
  div.className = 'message';
  div.innerHTML = `
    <div class="msg-avatar">🧠</div>
    <div class="msg-content">
      <div class="typing-indicator">
        <div class="typing-dot"></div>
        <div class="typing-dot"></div>
        <div class="typing-dot"></div>
      </div>
    </div>`;
  messagesEl.appendChild(div);
  scrollChat();
  return div;
}

function scrollChat() {
  const el = document.getElementById('chat-messages');
  if(el) el.scrollTop = el.scrollHeight;
}

// ── HELPERS ───────────────────────────────
function handleChatKey(e) {
  if(e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); sendMessage(); }
}

function autoResizeTextarea(el) {
  el.style.height = 'auto';
  el.style.height = Math.min(el.scrollHeight, 110) + 'px';
}

function sendSuggestion(el) {
  const text = el.textContent;
  document.getElementById('chat-input').value = text;
  sendMessage();
}

function updateChatMode() {
  chatMode = document.getElementById('chat-mode-select').value;
}

function clearChat() {
  if(!confirm('Clear all chat messages? History will be saved in History tab.')) return;
  setState('chat_history', []);
  chatHistory = []; chatContext = []; chatMsgCount = 0;
  chatInitialized = false; // allow re-init
  const msgs = document.getElementById('chat-messages');
  msgs.innerHTML = '';
  appendMessage('model', 'Chat cleared! Ready for a fresh start. What would you like to work on today? 🌟', new Date().toLocaleTimeString([], {hour:'2-digit', minute:'2-digit'}), false);
  document.getElementById('chat-suggestions').style.display = 'flex';
}

// ── MODE INSTRUCTIONS ─────────────────────
function getModeInstructions(mode) {
  const modes = {
    default:  'Respond as a warm, knowledgeable mentor. Balance teaching with encouragement.',
    focus:    'The student is in DEEP FOCUS MODE. Be concise and structured. No small talk. Prioritize actionable steps.',
    exam:     'EXAM MODE: Student has an exam soon. Be intense and direct. Give the most important points. Use bullet lists. Be their coach.',
    revision: 'REVISION MODE: Help the student review what they know. Ask clarifying questions. Reinforce understanding with quick examples.',
    relaxed:  'RELAXED LEARNING: Be conversational, use more examples and analogies. Make learning feel enjoyable and stress-free.'
  };
  return modes[mode] || modes.default;
}

// ── MARKDOWN FORMATTER ────────────────────
function formatMarkdown(text) {
  return text
    .replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;')
    .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
    .replace(/\*(.+?)\*/g, '<em>$1</em>')
    .replace(/`(.+?)`/g, '<code>$1</code>')
    .replace(/^### (.+)$/gm, '<h3>$1</h3>')
    .replace(/^## (.+)$/gm, '<h3 style="font-size:15px;color:var(--accent-purple)">$1</h3>')
    .replace(/^- (.+)$/gm, '<li>$1</li>')
    .replace(/(<li>.*<\/li>)/s, '<ul>$1</ul>')
    .replace(/^\d+\. (.+)$/gm, '<li>$1</li>')
    .replace(/\n\n/g, '<br/><br/>')
    .replace(/\n/g, '<br/>');
}

function escapeHtml(s) {
  return s.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');
}

// initChat is called from switchView in app.js
