/* ═══════════════════════════════════════════
   ZENITH AI MENTOR — HISTORY MODULE (history.js)
   Stub export + escapeHtml guard (shared utility)
═══════════════════════════════════════════ */

// Guard — escapeHtml may already be defined in chat.js
if(typeof window.escapeHtml === 'undefined') {
  window.escapeHtml = function(s) {
    return String(s)
      .replace(/&/g,'&amp;')
      .replace(/</g,'&lt;')
      .replace(/>/g,'&gt;')
      .replace(/"/g,'&quot;');
  };
}
