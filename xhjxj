import os, zipfile, json

os.makedirs("jarvis-apk-bundle/www", exist_ok=True)
os.makedirs("jarvis-apk-bundle/.github/workflows", exist_ok=True)

index_html = """<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no, viewport-fit=cover" />
  <meta name="theme-color" content="#07080B" />
  <meta name="apple-mobile-web-app-capable" content="yes" />
  <meta name="apple-mobile-web-app-status-bar-style" content="black-translucent" />
  <title>JARVIS // AETHER Neural AI Assistant</title>
  <link rel="manifest" href="./manifest.json" />
  <link rel="preconnect" href="https://fonts.googleapis.com" />
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
  <link href="https://fonts.googleapis.com/css2?family=JetBrains+Mono:wght@400;500;600&family=Plus+Jakarta+Sans:wght@400;500;600;700&display=swap" rel="stylesheet" />
  <style>
    :root {
      --bg-obsidian: #07080B;
      --bg-panel: rgba(14, 17, 24, 0.72);
      --bg-glass: rgba(20, 25, 36, 0.65);
      --border-hairline: rgba(255, 255, 255, 0.08);
      --cyan-primary: #38BDF8;
      --cyan-bright: #7DD3FC;
      --blue-deep: #2563EB;
      --emerald-online: #34D399;
      --amber-synth: #FBBF24;
      --rose-alert: #FB7185;
      --text-main: #F1F5F9;
      --text-muted: #94A3B8;
      --font-sans: 'Plus Jakarta Sans', -apple-system, BlinkMacSystemFont, sans-serif;
      --font-mono: 'JetBrains Mono', monospace;
    }

    * {
      box-sizing: border-box;
      margin: 0;
      padding: 0;
      -webkit-tap-highlight-color: transparent;
    }

    body {
      background-color: var(--bg-obsidian);
      background-image:
        radial-gradient(circle at 50% 38%, rgba(56, 189, 248, 0.08) 0%, transparent 55%),
        radial-gradient(circle at 85% 15%, rgba(37, 99, 235, 0.06) 0%, transparent 45%);
      color: var(--text-main);
      font-family: var(--font-sans);
      min-height: 100vh;
      min-height: 100dvh;
      display: flex;
      flex-direction: column;
      overflow-x: hidden;
      padding-top: env(safe-area-inset-top);
      padding-bottom: env(safe-area-inset-bottom);
    }

    /* Header */
    header {
      display: flex;
      align-items: center;
      justify-content: space-between;
      padding: 14px 22px;
      border-bottom: 1px solid var(--border-hairline);
      background: rgba(7, 8, 11, 0.85);
      backdrop-filter: blur(16px);
      position: sticky;
      top: 0;
      z-index: 20;
      gap: 12px;
      flex-wrap: wrap;
    }

    .brand {
      display: flex;
      align-items: center;
      gap: 10px;
    }

    .brand-dot {
      width: 10px;
      height: 10px;
      border-radius: 50%;
      background: var(--cyan-primary);
      box-shadow: 0 0 12px var(--cyan-primary);
    }

    .brand-title {
      font-weight: 700;
      letter-spacing: 0.14em;
      font-size: 0.95rem;
    }

    .brand-sub {
      font-family: var(--font-mono);
      font-size: 0.72rem;
      color: var(--text-muted);
    }

    .header-actions {
      display: flex;
      align-items: center;
      gap: 10px;
    }

    .pill-btn {
      font-family: var(--font-mono);
      font-size: 0.74rem;
      padding: 7px 12px;
      border-radius: 999px;
      border: 1px solid var(--border-hairline);
      background: var(--bg-glass);
      color: var(--text-main);
      cursor: pointer;
      display: inline-flex;
      align-items: center;
      gap: 7px;
      transition: all 0.2s ease;
    }

    .pill-btn:hover {
      border-color: rgba(56, 189, 248, 0.45);
      background: rgba(56, 189, 248, 0.12);
    }

    .status-dot {
      width: 7px;
      height: 7px;
      border-radius: 50%;
      background: var(--amber-synth);
    }

    .status-dot.ready {
      background: var(--emerald-online);
      box-shadow: 0 0 8px var(--emerald-online);
    }

    /* Main Layout */
    main {
      flex: 1;
      display: grid;
      grid-template-columns: 1fr 360px;
      gap: 18px;
      padding: 18px 22px;
      max-width: 1440px;
      width: 100%;
      margin: 0 auto;
    }

    main.focus-mode {
      grid-template-columns: 1fr;
    }

    main.focus-mode .bento-panel {
      display: none;
    }

    /* Visualizer Stage */
    .stage-card {
      background: var(--bg-panel);
      border: 1px solid var(--border-hairline);
      border-radius: 22px;
      backdrop-filter: blur(20px);
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: space-between;
      padding: 22px;
      position: relative;
      overflow: hidden;
      min-height: 540px;
    }

    .telemetry-strip {
      width: 100%;
      display: flex;
      justify-content: space-between;
      align-items: center;
      font-family: var(--font-mono);
      font-size: 0.72rem;
      color: var(--text-muted);
      z-index: 2;
    }

    .state-badge {
      padding: 4px 10px;
      border-radius: 999px;
      border: 1px solid rgba(56, 189, 248, 0.3);
      background: rgba(56, 189, 248, 0.1);
      color: var(--cyan-bright);
      letter-spacing: 0.08em;
    }

    .orb-wrapper {
      position: relative;
      width: 340px;
      height: 340px;
      display: flex;
      align-items: center;
      justify-content: center;
      cursor: pointer;
      margin: 8px 0;
    }

    canvas#jarvisOrb {
      width: 100%;
      height: 100%;
      display: block;
    }

    .orb-caption {
      position: absolute;
      bottom: 14px;
      font-family: var(--font-mono);
      font-size: 0.7rem;
      letter-spacing: 0.14em;
      color: rgba(125, 211, 252, 0.85);
      pointer-events: none;
      text-transform: uppercase;
    }

    /* Live Transcript Box */
    .transcript-box {
      width: 100%;
      max-width: 680px;
      background: rgba(9, 11, 16, 0.78);
      border: 1px solid var(--border-hairline);
      border-radius: 14px;
      padding: 12px 16px;
      margin-bottom: 14px;
      min-height: 68px;
      max-height: 130px;
      overflow-y: auto;
      font-size: 0.9rem;
      line-height: 1.5;
    }

    .transcript-role {
      font-family: var(--font-mono);
      font-size: 0.68rem;
      color: var(--cyan-primary);
      text-transform: uppercase;
      letter-spacing: 0.1em;
      margin-bottom: 3px;
    }

    /* Controls & Command Dock */
    .controls-dock {
      width: 100%;
      max-width: 680px;
      display: flex;
      flex-direction: column;
      gap: 10px;
    }

    .control-row {
      display: flex;
      align-items: center;
      justify-content: center;
      gap: 10px;
      flex-wrap: wrap;
    }

    .btn-primary {
      background: linear-gradient(135deg, #0284C7, #2563EB);
      color: #fff;
      border: 1px solid rgba(125, 211, 252, 0.4);
      padding: 10px 20px;
      border-radius: 999px;
      font-weight: 600;
      font-size: 0.85rem;
      cursor: pointer;
      display: inline-flex;
      align-items: center;
      gap: 8px;
      box-shadow: 0 0 20px rgba(56, 189, 248, 0.25);
      transition: transform 0.15s ease, box-shadow 0.2s ease;
    }

    .btn-primary:active {
      transform: scale(0.97);
    }

    .btn-primary.listening {
      background: linear-gradient(135deg, #059669, #10B981);
      box-shadow: 0 0 24px rgba(52, 211, 153, 0.4);
    }

    .mode-group {
      display: inline-flex;
      background: rgba(10, 12, 18, 0.85);
      border: 1px solid var(--border-hairline);
      border-radius: 999px;
      padding: 3px;
    }

    .mode-btn {
      font-family: var(--font-mono);
      font-size: 0.7rem;
      padding: 6px 11px;
      border-radius: 999px;
      border: none;
      background: transparent;
      color: var(--text-muted);
      cursor: pointer;
    }

    .mode-btn.active {
      background: rgba(56, 189, 248, 0.18);
      color: var(--cyan-bright);
    }

    .command-form {
      display: flex;
      gap: 8px;
      width: 100%;
    }

    .command-input {
      flex: 1;
      background: rgba(10, 12, 18, 0.9);
      border: 1px solid var(--border-hairline);
      border-radius: 12px;
      padding: 11px 14px;
      color: var(--text-main);
      font-family: var(--font-sans);
      font-size: 0.9rem;
      outline: none;
    }

    .command-input:focus {
      border-color: var(--cyan-primary);
    }

    .send-btn {
      background: rgba(56, 189, 248, 0.16);
      border: 1px solid rgba(56, 189, 248, 0.35);
      color: var(--cyan-bright);
      border-radius: 12px;
      padding: 0 16px;
      font-family: var(--font-mono);
      font-size: 0.8rem;
      cursor: pointer;
    }

    /* Bento Info Panel */
    .bento-panel {
      display: flex;
      flex-direction: column;
      gap: 14px;
    }

    .bento-card {
      background: var(--bg-panel);
      border: 1px solid var(--border-hairline);
      border-radius: 18px;
      padding: 16px;
      backdrop-filter: blur(18px);
    }

    .card-header {
      display: flex;
      justify-content: space-between;
      align-items: center;
      margin-bottom: 12px;
      font-family: var(--font-mono);
      font-size: 0.72rem;
      color: var(--text-muted);
      letter-spacing: 0.08em;
      text-transform: uppercase;
    }

    .metric-grid {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 10px;
    }

    .metric-box {
      background: rgba(9, 11, 16, 0.75);
      border: 1px solid var(--border-hairline);
      border-radius: 12px;
      padding: 10px 12px;
    }

    .metric-label {
      font-family: var(--font-mono);
      font-size: 0.65rem;
      color: var(--text-muted);
    }

    .metric-value {
      font-family: var(--font-mono);
      font-size: 0.95rem;
      font-weight: 600;
      color: var(--cyan-bright);
      margin-top: 3px;
    }

    .context-list {
      display: flex;
      flex-direction: column;
      gap: 8px;
      max-height: 220px;
      overflow-y: auto;
    }

    .context-item {
      background: rgba(9, 11, 16, 0.75);
      border-left: 2px solid var(--cyan-primary);
      border-radius: 8px;
      padding: 8px 10px;
      font-size: 0.8rem;
    }

    .context-time {
      font-family: var(--font-mono);
      font-size: 0.65rem;
      color: var(--text-muted);
      margin-bottom: 2px;
    }

    /* Modal */
    .modal-backdrop {
      position: fixed;
      inset: 0;
      background: rgba(3, 4, 7, 0.82);
      backdrop-filter: blur(12px);
      display: none;
      align-items: center;
      justify-content: center;
      z-index: 50;
      padding: 16px;
    }

    .modal-backdrop.open {
      display: flex;
    }

    .modal-card {
      background: #0D111A;
      border: 1px solid rgba(56, 189, 248, 0.3);
      border-radius: 20px;
      padding: 22px;
      width: 100%;
      max-width: 440px;
      display: flex;
      flex-direction: column;
      gap: 14px;
    }

    .modal-card h2 {
      font-size: 1.05rem;
      letter-spacing: 0.04em;
    }

    .field-group {
      display: flex;
      flex-direction: column;
      gap: 6px;
    }

    .field-group label {
      font-family: var(--font-mono);
      font-size: 0.72rem;
      color: var(--text-muted);
    }

    .field-group input {
      background: rgba(7, 8, 11, 0.9);
      border: 1px solid var(--border-hairline);
      border-radius: 10px;
      padding: 10px 12px;
      color: var(--text-main);
      font-family: var(--font-mono);
      font-size: 0.8rem;
    }

    @media (max-width: 900px) {
      main {
        grid-template-columns: 1fr;
        padding: 14px;
      }
      .orb-wrapper {
        width: 280px;
        height: 280px;
      }
      .stage-card {
        min-height: 480px;
      }
    }
  </style>
</head>
<body>
  <header>
    <div class="brand">
      <div class="brand-dot"></div>
      <div>
        <div class="brand-title">JARVIS // AETHER</div>
        <div class="brand-sub">GEMINI 2.5 FLASH + ELEVENLABS CORE</div>
      </div>
    </div>
    <div class="header-actions">
      <button class="pill-btn" id="focusToggleBtn" title="Toggle Full-Screen Orb">HUD: SPLIT</button>
      <button class="pill-btn" id="openApiModalBtn">
        <span class="status-dot" id="apiStatusDot"></span>
        <span id="apiStatusLabel">API // CONFIGURE</span>
      </button>
    </div>
  </header>

  <main id="mainGrid">
    <section class="stage-card">
      <div class="telemetry-strip">
        <span id="clockDisplay">00:00:00</span>
        <span class="state-badge" id="systemStateBadge">STATE: IDLE</span>
        <span id="latencyDisplay">LATENCY: -- ms</span>
      </div>

      <div class="orb-wrapper" id="orbTrigger" title="Tap or press Space to speak">
        <canvas id="jarvisOrb" width="380" height="380"></canvas>
        <div class="orb-caption" id="orbCaption">TAP ORB TO SPEAK</div>
      </div>

      <div class="transcript-box">
        <div class="transcript-role" id="transcriptRole">JARVIS // READY</div>
        <div id="transcriptText">All systems calibrated. Tap the orb or enter a command below to begin.</div>
      </div>

      <div class="controls-dock">
        <div class="control-row">
          <button class="btn-primary" id="listenBtn">
            <span id="listenIcon">🎙️</span>
            <span id="listenBtnText">Listen</span>
          </button>
          <button class="pill-btn" id="stopAudioBtn">Stop Audio</button>
          <div class="mode-group">
            <button class="mode-btn active" data-mode="AMBIENT">AMBIENT</button>
            <button class="mode-btn" data-mode="FOCUS">FOCUS</button>
            <button class="mode-btn" data-mode="DEEP">DEEP</button>
          </div>
        </div>

        <form class="command-form" id="commandForm">
          <input
            type="text"
            class="command-input"
            id="commandInput"
            placeholder="Ask JARVIS anything..."
            autocomplete="off"
          />
          <button type="submit" class="send-btn">SEND</button>
        </form>
      </div>
    </section>

    <aside class="bento-panel">
      <div class="bento-card">
        <div class="card-header">
          <span>System Telemetry</span>
          <span>ONLINE</span>
        </div>
        <div class="metric-grid">
          <div class="metric-box">
            <div class="metric-label">LLM ENGINE</div>
            <div class="metric-value">Gemini 2.5</div>
          </div>
          <div class="metric-box">
            <div class="metric-label">VOICE ID</div>
            <div class="metric-value" id="voiceIdDisplay">Re7dJzw...</div>
          </div>
          <div class="metric-box">
            <div class="metric-label">COGNITIVE MODE</div>
            <div class="metric-value" id="modeDisplay">AMBIENT</div>
          </div>
          <div class="metric-box">
            <div class="metric-label">AUDIO ENGINE</div>
            <div class="metric-value" id="audioEngineDisplay">STANDBY</div>
          </div>
        </div>
      </div>

      <div class="bento-card" style="flex: 1;">
        <div class="card-header">
          <span>Active Context Stack</span>
          <button class="pill-btn" id="clearContextBtn" style="padding: 3px 8px; font-size: 0.65rem;">CLEAR</button>
        </div>
        <div class="context-list" id="contextList">
          <div class="context-item">
            <div class="context-time">BOOT // SYSTEM</div>
            <div>Neural voice core initialized with ElevenLabs Voice ID Re7dJzwIoAyhfj8OLrEz.</div>
          </div>
        </div>
      </div>
    </aside>
  </main>

  <!-- API Configuration Modal -->
  <div class="modal-backdrop" id="apiModal">
    <div class="modal-card">
      <h2>JARVIS // API & Voice Settings</h2>
      <p style="font-size: 0.8rem; color: var(--text-muted); line-height: 1.45;">
        Keys are stored locally on this device only so anyone installing the APK can safely use their own credentials.
      </p>
      <div class="field-group">
        <label>GEMINI 2.5 FLASH API KEY</label>
        <input type="password" id="geminiKeyInput" placeholder="AIzaSy..." />
      </div>
      <div class="field-group">
        <label>ELEVENLABS API KEY (Optional — falls back to Device Voice)</label>
        <input type="password" id="elevenKeyInput" placeholder="sk_..." />
      </div>
      <div class="field-group">
        <label>ELEVENLABS VOICE ID</label>
        <input type="text" id="elevenVoiceInput" value="Re7dJzwIoAyhfj8OLrEz" />
      </div>
      <div style="display: flex; justify-content: flex-end; gap: 10px; margin-top: 6px;">
        <button class="pill-btn" id="closeModalBtn">Cancel</button>
        <button class="btn-primary" id="saveKeysBtn">Save Configuration</button>
      </div>
    </div>
  </div>

  <script>
    // Register Service Worker for offline PWA support
    if ('serviceWorker' in navigator) {
      navigator.serviceWorker.register('./sw.js').catch(() => {});
    }

    const DEFAULT_VOICE_ID = 'Re7dJzwIoAyhfj8OLrEz';
    let state = {
      status: 'IDLE', // IDLE | LISTENING | SYNTHESIZING | SPEAKING
      mode: 'AMBIENT',
      geminiKey: localStorage.getItem('jarvis_gemini_key') || '',
      elevenKey: localStorage.getItem('jarvis_eleven_key') || '',
      voiceId: localStorage.getItem('jarvis_voice_id') || DEFAULT_VOICE_ID,
      audioLevel: 0.15,
      history: []
    };

    // DOM Elements
    const canvas = document.getElementById('jarvisOrb');
    const ctx = canvas.getContext('2d');
    const stateBadge = document.getElementById('systemStateBadge');
    const orbCaption = document.getElementById('orbCaption');
    const transcriptRole = document.getElementById('transcriptRole');
    const transcriptText = document.getElementById('transcriptText');
    const latencyDisplay = document.getElementById('latencyDisplay');
    const listenBtn = document.getElementById('listenBtn');
    const listenBtnText = document.getElementById('listenBtnText');
    const contextList = document.getElementById('contextList');
    const apiModal = document.getElementById('apiModal');

    function updateApiIndicators() {
      const dot = document.getElementById('apiStatusDot');
      const label = document.getElementById('apiStatusLabel');
      document.getElementById('voiceIdDisplay').textContent = state.voiceId.slice(0, 8) + '...';
      if (state.geminiKey) {
        dot.classList.add('ready');
        label.textContent = 'API // CONNECTED';
      } else {
        dot.classList.remove('ready');
        label.textContent = 'API // SET KEY';
      }
    }
    updateApiIndicators();

    function setSystemState(newStatus, captionText) {
      state.status = newStatus;
      stateBadge.textContent = 'STATE: ' + newStatus;
      orbCaption.textContent = captionText || newStatus;
      if (newStatus === 'LISTENING') {
        listenBtn.classList.add('listening');
        listenBtnText.textContent = 'Listening...';
      } else {
        listenBtn.classList.remove('listening');
        listenBtnText.textContent = 'Listen';
      }
    }

    function addContextEntry(role, text) {
      const time = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' });
      const item = document.createElement('div');
      item.className = 'context-item';
      item.innerHTML = `<div class="context-time">${time} // ${role}</div><div>${text.slice(0, 140)}${text.length > 140 ? '...' : ''}</div>`;
      contextList.prepend(item);
    }

    // Clock
    setInterval(() => {
      document.getElementById('clockDisplay').textContent = new Date().toLocaleTimeString([], { hour12: false });
    }, 1000);

    // Harmonic Orb Visualizer
    let phase = 0;
    function renderOrb() {
      const dpr = window.devicePixelRatio || 1;
      const rect = canvas.getBoundingClientRect();
      const size = Math.max(rect.width, 260);
      if (canvas.width !== Math.round(size * dpr)) {
        canvas.width = Math.round(size * dpr);
        canvas.height = Math.round(size * dpr);
      }
      ctx.save();
      ctx.scale(dp