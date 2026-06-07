const fs = require('fs');

const darkCSS = `
const AI_PANEL_STYLES_DARK = \`
  .ai-panel { display: flex; flex-direction: column; height: 100%; background: #0f1117; border-radius: 12px; overflow: hidden; font-family: -apple-system, BlinkMacSystemFont, 'Inter', 'Segoe UI', sans-serif; font-size: 13px; border: 1px solid rgba(255,255,255,0.08); box-shadow: 0 20px 60px rgba(0,0,0,0.5), 0 0 0 1px rgba(255,255,255,0.04); }
  .ai-panel-header { display: flex; align-items: center; justify-content: space-between; padding: 14px 16px; background: linear-gradient(135deg, #1a1f2e 0%, #161b2b 100%); border-bottom: 1px solid rgba(255,255,255,0.07); }
  .ai-panel-title { display: flex; align-items: center; gap: 8px; color: #e2e8f0; font-weight: 700; font-size: 14px; letter-spacing: 0.3px; }
  .ai-panel-icon { display: flex; align-items: center; justify-content: center; width: 30px; height: 30px; background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); border-radius: 8px; color: white; }
  .ai-panel-subtitle { font-size: 10px; color: #64748b; font-weight: 400; background: rgba(255,255,255,0.06); padding: 2px 8px; border-radius: 20px; letter-spacing: 0.5px; }
  .ai-close-btn { display: flex; align-items: center; justify-content: center; width: 28px; height: 28px; background: rgba(255,255,255,0.06); border: 1px solid rgba(255,255,255,0.08); border-radius: 6px; color: #64748b; cursor: pointer; transition: all 0.15s; }
  .ai-close-btn:hover { background: rgba(239,68,68,0.2); color: #ef4444; border-color: rgba(239,68,68,0.3); }
  .ai-tab-bar { display: flex; gap: 4px; padding: 10px 12px; background: #13171f; border-bottom: 1px solid rgba(255,255,255,0.06); }
  .ai-tab-btn { display: flex; align-items: center; gap: 6px; flex: 1; justify-content: center; padding: 7px 10px; border-radius: 8px; border: 1px solid rgba(255,255,255,0.07); background: rgba(255,255,255,0.04); color: #64748b; font-size: 12px; font-weight: 600; cursor: pointer; transition: all 0.2s; letter-spacing: 0.2px; }
  .ai-tab-btn:hover { background: rgba(255,255,255,0.08); color: #94a3b8; }
  .ai-tab-red.ai-tab-active { background: rgba(239,68,68,0.15); color: #f87171; border-color: rgba(239,68,68,0.3); }
  .ai-tab-purple.ai-tab-active { background: rgba(139,92,246,0.15); color: #a78bfa; border-color: rgba(139,92,246,0.3); }
  .ai-tab-teal.ai-tab-active { background: rgba(20,184,166,0.15); color: #2dd4bf; border-color: rgba(20,184,166,0.3); }
  .ai-panel-body { flex: 1; overflow: hidden; display: flex; flex-direction: column; }
  .ai-tab-content { display: flex; flex-direction: column; gap: 12px; padding: 14px; overflow-y: auto; height: 100%; box-sizing: border-box; }
  .ai-tab-content::-webkit-scrollbar { width: 4px; }
  .ai-tab-content::-webkit-scrollbar-track { background: transparent; }
  .ai-tab-content::-webkit-scrollbar-thumb { background: rgba(255,255,255,0.1); border-radius: 4px; }
  .ai-section-header { display: flex; align-items: center; gap: 10px; flex-wrap: wrap; }
  .ai-badge { display: flex; align-items: center; gap: 5px; padding: 4px 10px; border-radius: 20px; font-size: 11px; font-weight: 700; letter-spacing: 0.4px; }
  .ai-badge-red { background: rgba(239,68,68,0.15); color: #f87171; border: 1px solid rgba(239,68,68,0.25); }
  .ai-badge-purple { background: rgba(139,92,246,0.15); color: #a78bfa; border: 1px solid rgba(139,92,246,0.25); }
  .ai-badge-teal { background: rgba(20,184,166,0.15); color: #2dd4bf; border: 1px solid rgba(20,184,166,0.25); }
  .ai-hint { font-size: 11px; color: #475569; padding: 3px 8px; background: rgba(255,255,255,0.04); border-radius: 10px; }
  .ai-form { display: flex; flex-direction: column; gap: 10px; }
  .ai-textarea-wrapper { position: relative; }
  .ai-textarea { width: 100%; background: rgba(255,255,255,0.04); border: 1px solid rgba(255,255,255,0.1); border-radius: 8px; color: #e2e8f0; font-size: 12px; font-family: 'JetBrains Mono', 'Fira Code', monospace; padding: 10px 12px; resize: vertical; min-height: 100px; transition: border-color 0.2s; box-sizing: border-box; }
  .ai-textarea:focus { outline: none; border-color: rgba(239,68,68,0.5); background: rgba(255,255,255,0.06); }
  .ai-textarea::placeholder { color: #374151; }
  .ai-btn { display: flex; align-items: center; justify-content: center; gap: 8px; padding: 9px 16px; border-radius: 8px; border: none; font-size: 13px; font-weight: 600; cursor: pointer; transition: all 0.2s; letter-spacing: 0.2px; }
  .ai-btn:disabled { opacity: 0.5; cursor: not-allowed; }
  .ai-btn-red { background: linear-gradient(135deg, #ef4444, #dc2626); color: white; box-shadow: 0 4px 12px rgba(239,68,68,0.3); }
  .ai-btn-red:hover:not(:disabled) { transform: translateY(-1px); box-shadow: 0 6px 16px rgba(239,68,68,0.4); }
  .ai-btn-purple { background: linear-gradient(135deg, #8b5cf6, #7c3aed); color: white; box-shadow: 0 4px 12px rgba(139,92,246,0.3); }
  .ai-btn-purple:hover:not(:disabled) { transform: translateY(-1px); box-shadow: 0 6px 16px rgba(139,92,246,0.4); }
  .ai-result-container { background: rgba(255,255,255,0.03); border: 1px solid rgba(255,255,255,0.08); border-radius: 10px; overflow: hidden; }
  .ai-result-header { display: flex; align-items: center; justify-content: space-between; padding: 10px 12px; background: rgba(255,255,255,0.04); border-bottom: 1px solid rgba(255,255,255,0.06); }
  .ai-result-label { font-size: 11px; font-weight: 700; color: #94a3b8; letter-spacing: 0.5px; text-transform: uppercase; }
  .ai-reset-btn { display: flex; align-items: center; gap: 5px; padding: 4px 10px; background: rgba(255,255,255,0.06); border: 1px solid rgba(255,255,255,0.1); border-radius: 6px; color: #64748b; font-size: 11px; font-weight: 600; cursor: pointer; transition: all 0.15s; }
  .ai-reset-btn:hover { background: rgba(255,255,255,0.1); color: #94a3b8; }
  .ai-error-input-preview { display: flex; flex-direction: column; gap: 4px; padding: 8px 12px; border-bottom: 1px solid rgba(255,255,255,0.06); }
  .ai-preview-label { font-size: 10px; color: #475569; font-weight: 600; text-transform: uppercase; letter-spacing: 0.5px; }
  .ai-error-preview-text { font-family: 'JetBrains Mono', monospace; font-size: 11px; color: #fca5a5; background: rgba(239,68,68,0.08); padding: 4px 8px; border-radius: 4px; word-break: break-all; }
  .ai-response-body { padding: 12px; color: #cbd5e1; line-height: 1.7; overflow-y: auto; max-height: 320px; }
  .ai-response-compact { max-height: 200px; }
  .ai-response-body::-webkit-scrollbar { width: 3px; }
  .ai-response-body::-webkit-scrollbar-thumb { background: rgba(255,255,255,0.1); border-radius: 4px; }
  .ai-loading-state { display: flex; align-items: center; gap: 8px; padding: 16px 12px; color: #64748b; font-size: 12px; }
  .ai-inline-info-card { background: rgba(139,92,246,0.06); border: 1px solid rgba(139,92,246,0.15); border-radius: 8px; padding: 10px 12px; display: flex; flex-direction: column; gap: 6px; }
  .ai-inline-info-row { display: flex; align-items: center; gap: 8px; }
  .ai-info-label { font-size: 11px; color: #64748b; font-weight: 500; width: 90px; flex-shrink: 0; }
  .ai-info-value { font-size: 12px; color: #a78bfa; font-weight: 600; font-family: 'JetBrains Mono', monospace; }
  .ai-inline-tip { font-size: 11px; color: #475569; background: rgba(255,255,255,0.03); border: 1px solid rgba(255,255,255,0.06); border-radius: 8px; padding: 8px 12px; line-height: 1.5; }
  .ai-chat-layout { padding: 0; gap: 0; }
  .ai-chat-header { display: flex; align-items: center; justify-content: space-between; padding: 12px 14px; border-bottom: 1px solid rgba(255,255,255,0.06); flex-shrink: 0; }
  .ai-chat-messages { flex: 1; overflow-y: auto; padding: 12px; display: flex; flex-direction: column; gap: 12px; scroll-behavior: smooth; }
  .ai-chat-messages::-webkit-scrollbar { width: 4px; }
  .ai-chat-messages::-webkit-scrollbar-thumb { background: rgba(255,255,255,0.1); border-radius: 4px; }
  .ai-msg { display: flex; align-items: flex-end; gap: 8px; max-width: 100%; }
  .ai-msg-user { flex-direction: row-reverse; }
  .ai-msg-avatar { display: flex; align-items: center; justify-content: center; width: 28px; height: 28px; flex-shrink: 0; border-radius: 50%; background: linear-gradient(135deg, #667eea, #764ba2); color: white; }
  .ai-msg-avatar-user { background: linear-gradient(135deg, #0f766e, #0d9488); }
  .ai-msg-bubble { padding: 10px 13px; border-radius: 12px; max-width: calc(100% - 40px); font-size: 12px; line-height: 1.6; color: #e2e8f0; word-break: break-word; }
  .ai-msg-assistant .ai-msg-bubble { background: rgba(255,255,255,0.06); border: 1px solid rgba(255,255,255,0.08); border-bottom-left-radius: 4px; }
  .ai-msg-user .ai-msg-bubble { background: linear-gradient(135deg, rgba(20,184,166,0.25), rgba(6,182,212,0.2)); border: 1px solid rgba(20,184,166,0.2); border-bottom-right-radius: 4px; color: #e2e8f0; text-align: right; }
  .ai-typing { display: flex; align-items: center; gap: 4px; padding: 12px 16px; }
  .ai-typing span { width: 6px; height: 6px; background: #64748b; border-radius: 50%; animation: ai-bounce 1.2s infinite; }
  .ai-typing span:nth-child(2) { animation-delay: 0.2s; }
  .ai-typing span:nth-child(3) { animation-delay: 0.4s; }
  @keyframes ai-bounce { 0%,80%,100% { transform: translateY(0); opacity: 0.4; } 40% { transform: translateY(-5px); opacity: 1; } }
  .ai-chat-input-area { display: flex; gap: 8px; padding: 12px; border-top: 1px solid rgba(255,255,255,0.07); background: rgba(0,0,0,0.2); flex-shrink: 0; }
  .ai-chat-input { flex: 1; background: rgba(255,255,255,0.06); border: 1px solid rgba(255,255,255,0.1); border-radius: 8px; color: #e2e8f0; font-size: 12px; padding: 8px 12px; transition: border-color 0.2s; }
  .ai-chat-input:focus { outline: none; border-color: rgba(20,184,166,0.5); background: rgba(255,255,255,0.08); }
  .ai-chat-input::placeholder { color: #374151; }
  .ai-send-btn { display: flex; align-items: center; justify-content: center; width: 36px; height: 36px; flex-shrink: 0; background: linear-gradient(135deg, #0d9488, #0891b2); border: none; border-radius: 8px; color: white; cursor: pointer; transition: all 0.2s; box-shadow: 0 2px 8px rgba(13,148,136,0.3); }
  .ai-send-btn:hover:not(:disabled) { transform: scale(1.05); }
  .ai-send-btn:disabled { opacity: 0.4; cursor: not-allowed; }
  .ai-md-p { margin: 0 0 8px 0; }
  .ai-md-ul, .ai-md-ol { margin: 4px 0 8px 0; padding-left: 18px; }
  .ai-md-li { margin-bottom: 3px; }
  .ai-md-h { color: #e2e8f0; margin: 10px 0 6px; font-weight: 700; }
  .ai-md-h2 { font-size: 13px; border-bottom: 1px solid rgba(255,255,255,0.08); padding-bottom: 4px; }
  .ai-md-h3 { font-size: 12px; color: #94a3b8; }
  .ai-md-strong { color: #f1f5f9; font-weight: 700; }
  .ai-md-blockquote { border-left: 3px solid rgba(139,92,246,0.5); margin: 6px 0; padding: 6px 10px; background: rgba(139,92,246,0.06); border-radius: 0 6px 6px 0; color: #94a3b8; }
  .ai-code-inline { background: rgba(255,255,255,0.1); border-radius: 4px; padding: 1px 5px; font-family: 'JetBrains Mono', 'Fira Code', monospace; font-size: 11px; color: #fbbf24; }
  .ai-code-block { background: #0d1117; border: 1px solid rgba(255,255,255,0.08); border-radius: 6px; padding: 10px 12px; overflow-x: auto; margin: 6px 0; font-family: 'JetBrains Mono', 'Fira Code', monospace; font-size: 11px; color: #a5f3fc; line-height: 1.6; }
  @keyframes ai-spin { to { transform: rotate(360deg); } }
  .ai-spinner { animation: ai-spin 0.8s linear infinite; }
\`;
`;

let content = fs.readFileSync('src/components/AiFeedbackPanel.jsx', 'utf8');

// Replace the const AI_PANEL_STYLES declaration
content = content.replace(/const AI_PANEL_STYLES = `[\s\S]*?`;/, 'const AI_PANEL_STYLES_LIGHT = `' + content.match(/const AI_PANEL_STYLES = `([\s\S]*?)`;/)[1] + '`;\n' + darkCSS);

// Make sure component uses AI_PANEL_STYLES_LIGHT
content = content.replace(/<style>\{isDark \? AI_PANEL_STYLES_DARK \: AI_PANEL_STYLES_LIGHT\}<\/style>/g, '<style>{isDark ? AI_PANEL_STYLES_DARK : AI_PANEL_STYLES_LIGHT}</style>');

fs.writeFileSync('src/components/AiFeedbackPanel.jsx', content);
