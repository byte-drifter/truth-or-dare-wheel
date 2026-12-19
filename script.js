(function () {
  'use strict';

  var PARENT_ORIGIN = 'https://www.free4talk.com';
  var BASE_SPINS = 5;
  var SPIN_MS = 3600;

  var TRUTHS = [
    'What is the most embarrassing song on your playlist?',
    "What's a habit you have that you've never told anyone about?",
    'What is the weirdest dream you remember having?',
    "What's the most childish thing you still do?",
    "What's a food you pretend to like but actually don't?",
    'What is your most used emoji and why?',
    "What's a silly fear you have?",
    'What is the longest you have gone without showering?',
    "What's the last lie you told?",
    'What is your most unpopular opinion about food?',
    "What's a nickname you hate being called?",
    'What is the worst haircut you ever had?',
    "What's something you Googled recently that was embarrassing?",
    'What app do you spend the most time on?',
    "What's the weirdest thing in your room right now?",
    'What is a talent you wish you had?',
    "What's a word you always mispronounce?",
    'What was your worst subject in school?',
    "What's a movie everyone loves that you secretly dislike?",
    'What is the most trouble you got into as a kid?'
  ];

  var DARES = [
    'Do your best robot dance for 10 seconds.',
    'Talk in a funny accent for the next round.',
    'Sing the chorus of your favorite song.',
    'Do your best impression of a celebrity.',
    'Tell a joke and keep a straight face.',
    'Describe your day using only sound effects.',
    'Do 10 jumping jacks right now.',
    'Speak only in rhymes for the next minute.',
    'Make up a short rap about this room.',
    'Do your best animal impression.',
    'Try to lick your elbow.',
    'Wink at every person in the room.',
    'Tell a story in 10 words or less.',
    'Do your best superhero pose for 5 seconds.',
    'Say the alphabet backwards as fast as you can.',
    'Pretend to be a news reporter for 20 seconds.',
    'Do an impression of someone else in the room (nicely!).',
    'Hum a song and have others guess it.',
    'Act like your favorite movie character for 15 seconds.',
    'Give a 10-second motivational speech about socks.'
  ];

  // ---- DOM ----
  var $ = function (id) { return document.getElementById(id); };
  var statusEl = $('status'), noticeEl = $('notice'), themeToggle = $('themeToggle');
  var wheelView = $('wheelView'), pickedView = $('pickedView'), promptView = $('promptView');
  var rotor = $('rotor'), canvas = $('wheelCanvas'), ctx = canvas.getContext('2d'), hub = $('hub');
  var legendEl = $('legend');
  var pickedAvSlot = $('pickedAvSlot'), pickedNmSlot = $('pickedNmSlot'), pickedCaption = $('pickedCaption');
  var truthBtn = $('truthBtn'), dareBtn = $('dareBtn');
  var promptAvSlot = $('promptAvSlot'), promptNmSlot = $('promptNmSlot'), promptBadge = $('promptBadge'), promptText = $('promptText'), nextBtn = $('nextBtn');
  var logEl = $('log');

  var COLORS = ['#1890ff', '#52c41a', '#faad14', '#ff4d4f', '#722ed1', '#fa8c16', '#13c2c2', '#eb2f96'];

  // ---- State ----
  var me = null;
  var participants = [];
  var hostId = null;
  var hostClaimTs = null;
  var displayMode = 'NORMAL';
  var ready = false;
  var knownIds = {};

  var order = [];          // ids in wheel order (sorted, stable)
  var played = [];         // ids already picked this cycle (host-maintained, broadcast to all)
  var phase = 'IDLE';      // IDLE | SPINNING | PICKED | PROMPT
  var targetId = null;
  var localRotation = 0;
  var spinTimeoutHandle = null;
  var audioCtx = null;
  var THEME_KEY = 'tod_wheel_theme';
  var theme = 'light';

  try {
    if (window.localStorage && localStorage.getItem(THEME_KEY) === 'dark') theme = 'dark';
  } catch (e) {}

  function isDark() { return theme === 'dark'; }

  function applyTheme(next, persist) {
    theme = next === 'dark' ? 'dark' : 'light';
    if (isDark()) document.documentElement.setAttribute('data-theme', 'dark');
    else document.documentElement.removeAttribute('data-theme');
    var label = isDark() ? 'Switch to light theme' : 'Switch to dark theme';
    themeToggle.setAttribute('aria-label', label);
    themeToggle.setAttribute('title', label);
    themeToggle.setAttribute('aria-pressed', isDark() ? 'true' : 'false');
    if (persist) {
      try {
        if (window.localStorage) localStorage.setItem(THEME_KEY, theme);
      } catch (e) {}
    }
    drawWheel();
    renderLegend();
    if (phase === 'PICKED' && targetId) fillNameSlot(pickedNmSlot, targetId);
    else if (phase === 'PROMPT' && targetId) fillNameSlot(promptNmSlot, targetId);
  }

  // ---- Helpers ----
  function isHost() { return !!(me && hostId && me.id === hostId); }
  function isTarget() { return !!(me && targetId && me.id === targetId); }

  function claimWins(candId, candTs, curId, curTs) {
    if (!curId) return true;
    var cTs = typeof candTs === 'number' ? candTs : Number.MAX_SAFE_INTEGER;
    var eTs = typeof curTs === 'number' ? curTs : Number.MAX_SAFE_INTEGER;
    if (cTs !== eTs) return cTs < eTs;
    return candId < curId;
  }

  function updateNotice() {
    if (!ready) return;
    if (!hostId) {
      noticeEl.textContent = 'Click START to become the host and spin the wheel.';
    } else if (isHost()) {
      noticeEl.textContent = order.length < 2 ? 'Need at least 2 people in the room to spin.' : '';
    } else {
      noticeEl.textContent = 'Only the game host can spin the wheel.';
    }
  }

  function log(text) {
    var li = document.createElement('li');
    li.textContent = text;
    logEl.insertBefore(li, logEl.firstChild);
    while (logEl.children.length > 5) logEl.removeChild(logEl.lastChild);
  }

  function post(msg) { window.parent.postMessage(msg, PARENT_ORIGIN); }
  function allOtherIds() { return participants.map(function (p) { return p.id; }).filter(function (id) { return me && id !== me.id; }); }
  function sendTo(ids, data) { if (ids && ids.length) post({ cmd: 'MESSAGE', protocol: 'TCP', to: ids.join('|'), data: data }); }
  function broadcast(data) { sendTo(allOtherIds(), data); }

  function profileUrl(type, id, extra) {
    return PARENT_ORIGIN + '/external-app-client.html?type=' + type + '&id=' + encodeURIComponent(id) + (extra || '');
  }
  function makeFrame(url, w, h) {
    var f = document.createElement('iframe');
    f.src = url;
    f.setAttribute('sandbox', 'allow-scripts allow-same-origin');
    f.setAttribute('scrolling', 'no');
    f.style.width = w + 'px'; f.style.height = h + 'px';
    return f;
  }
  function fillAvatarSlot(slot, id, size) {
    slot.textContent = '';
    slot.appendChild(makeFrame(profileUrl('avatar', id, '&width=' + size + 'px&height=' + size + 'px'), size, size));
  }
  function fillNameSlot(slot, id, extra) {
    var nameColor = isDark() ? '%23f0f0f0' : '%23262626';
    slot.textContent = '';
    slot.appendChild(makeFrame(profileUrl('name', id,
      '&fontSize=13px&color=' + nameColor + '&fontFamily=sans-serif&whiteSpace=nowrap&overflow=hidden&textOverflow=ellipsis&width=' +
      (slot.offsetWidth || 110) + 'px' + (extra || '')), slot.offsetWidth || 110, slot.offsetHeight || 18));
  }

  // ---- Wheel drawing ----
  function currentOrder() {
    // Stable, deterministic ordering so the wheel doesn't jump around on unrelated updates.
    return participants.map(function (p) { return p.id; }).slice().sort();
  }

  function drawWheel() {
    var n = order.length;
    var cx = 136, cy = 136, r = 136;
    ctx.clearRect(0, 0, 272, 272);
    if (n === 0) return;
    var seg = (Math.PI * 2) / n;
    for (var i = 0; i < n; i++) {
      var start = -Math.PI / 2 + i * seg;
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.arc(cx, cy, r, start, start + seg);
      ctx.closePath();
      ctx.fillStyle = COLORS[i % COLORS.length];
      ctx.globalAlpha = played.indexOf(order[i]) !== -1 ? 0.25 : 1;
      ctx.fill();
      ctx.globalAlpha = 1;
      ctx.strokeStyle = isDark() ? '#1f1f1f' : '#ffffff';
      ctx.lineWidth = 2;
      ctx.stroke();
    }
    // avatar overlays
    rotor.querySelectorAll('.av-overlay').forEach(function (el) { el.remove(); });
    var segDeg = 360 / n;
    order.forEach(function (id, i) {
      var centerDeg = i * segDeg + segDeg / 2;
      var rad = (centerDeg * Math.PI) / 180;
      var ar = 95;
      var x = cx + ar * Math.sin(rad) - 17;
      var y = cy - ar * Math.cos(rad) - 17;
      var wrap = document.createElement('div');
      wrap.className = 'av-overlay' + (played.indexOf(id) !== -1 ? ' played' : '');
      wrap.style.left = x + 'px';
      wrap.style.top = y + 'px';
      wrap.appendChild(makeFrame(profileUrl('avatar', id, '&width=34px&height=34px'), 34, 34));
      rotor.appendChild(wrap);
    });
  }

  function renderLegend() {
    legendEl.textContent = '';
    order.forEach(function (id, i) {
      var row = document.createElement('div');
      row.className = 'leg-row' + (played.indexOf(id) !== -1 ? ' played' : '');
      var sw = document.createElement('span'); sw.className = 'swatch'; sw.style.background = COLORS[i % COLORS.length];
      row.appendChild(sw);
      var nm = document.createElement('span'); nm.className = 'nm';
      row.appendChild(nm);
      if (me && id === me.id) { var tag = document.createElement('span'); tag.className = 'tag'; tag.textContent = '(you)'; row.appendChild(tag); }
      if (id === hostId) { var tag2 = document.createElement('span'); tag2.className = 'tag host'; tag2.textContent = '★ host'; row.appendChild(tag2); }
      legendEl.appendChild(row);
      fillNameSlot(nm, id);
    });
  }

  function updateHub() {
    var canClaim = ready && !hostId && phase === 'IDLE';
    var eligible = order.length >= 2 && phase === 'IDLE';
    hub.classList.toggle('ready', canClaim || (isHost() && eligible));
    hub.textContent = '';
    if (!hostId) {
      hub.appendChild(document.createTextNode('START'));
    } else if (isHost()) {
      if (order.length < 2) {
        hub.appendChild(document.createTextNode('NEED 2+'));
      } else if (phase !== 'IDLE') {
        hub.appendChild(document.createTextNode(phase === 'SPINNING' ? '...' : 'WAIT'));
      } else {
        hub.appendChild(document.createTextNode('SPIN'));
      }
    } else {
      var lock = document.createElement('span'); lock.className = 'lock'; lock.textContent = '🔒';
      hub.appendChild(lock);
    }
  }

  function syncRosterUI() {
    order = currentOrder();
    drawWheel();
    renderLegend();
    updateHub();
    updateNotice();
  }

  // ---- Host game logic ----
  function applyHostClaim(newHostId, ts) {
    var changed = hostId !== newHostId;
    hostId = newHostId;
    hostClaimTs = typeof ts === 'number' ? ts : null;
    if (changed) {
      nextBtn.disabled = !isHost();
      syncRosterUI();
    }
  }

  function claimHost() {
    if (!ready || !me || hostId) return;
    var ts = Date.now();
    var payload = { type: 'CLAIM_HOST', hostId: me.id, ts: ts };
    hostId = me.id;
    hostClaimTs = ts;
    nextBtn.disabled = false;
    broadcast(payload);
    hostMaybeAutosendRoster();
    log('You started the game as host.');
  }

  function hostMaybeAutosendRoster() {
    if (!isHost()) return;
    order = currentOrder();
    played = played.filter(function (id) { return order.indexOf(id) !== -1; });
    broadcast({ type: 'ROSTER', hostId: hostId, hostClaimTs: hostClaimTs, order: order, played: played, phase: phase, targetId: targetId });
    syncRosterUI();
  }

  function hostSpin() {
    if (!isHost() || phase !== 'IDLE') return;
    // Always rebuild the wheel from who is in the room right now, not a cached list,
    // so anyone who left since the last spin is dropped and anyone new is included.
    order = currentOrder();
    played = played.filter(function (id) { return order.indexOf(id) !== -1; });
    if (order.length < 2) { syncRosterUI(); return; }
    var eligible = order.filter(function (id) { return played.indexOf(id) === -1; });
    if (!eligible.length) { played = []; eligible = order.slice(); log('New round! Everyone is back in.'); }
    var winner = eligible[Math.floor(Math.random() * eligible.length)];
    played.push(winner);

    var n = order.length, idx = order.indexOf(winner), segDeg = 360 / n;
    var segCenter = idx * segDeg + segDeg / 2;
    var jitter = (Math.random() * 0.6 - 0.3) * segDeg;
    var landingAngle = (360 - segCenter + jitter + 360) % 360;

    var payload = { type: 'SPIN', hostId: hostId, order: order, played: played, targetId: winner, landingAngle: landingAngle, durationMs: SPIN_MS };
    broadcast(payload);
    applySpin(payload);
  }

  function hostNextRound() {
    if (!isHost() || phase !== 'PROMPT') return;
    phase = 'IDLE'; targetId = null;
    broadcast({ type: 'ROSTER', hostId: hostId, hostClaimTs: hostClaimTs, order: order, played: played, phase: phase, targetId: targetId });
    showWheelView();
  }

  // ---- Shared state application (host + guests run the same code) ----
  function showWheelView() {
    wheelView.classList.remove('hidden');
    pickedView.classList.add('hidden');
    promptView.classList.add('hidden');
    syncRosterUI();
  }

  function applySpin(payload) {
    order = payload.order; played = payload.played; targetId = payload.targetId;
    phase = 'SPINNING';
    drawWheel(); renderLegend(); updateHub();

    var n = order.length, segFull = Math.floor(localRotation / 360) * 360;
    var target = segFull + BASE_SPINS * 360 + payload.landingAngle;
    if (target <= localRotation) target += 360;
    rotor.style.transition = 'transform ' + payload.durationMs + 'ms cubic-bezier(0.12,0.67,0.25,1.02)';
    requestAnimationFrame(function () { rotor.style.transform = 'rotate(' + target + 'deg)'; });
    localRotation = target;

    if (spinTimeoutHandle) clearTimeout(spinTimeoutHandle);
    spinTimeoutHandle = setTimeout(function () { landOnTarget(); }, payload.durationMs + 150);
  }

  function landOnTarget() {
    phase = 'PICKED';
    beep();
    wheelView.classList.add('hidden');
    pickedView.classList.remove('hidden');
    promptView.classList.add('hidden');
    fillAvatarSlot(pickedAvSlot, targetId, 40);
    fillNameSlot(pickedNmSlot, targetId);
    pickedCaption.textContent = isTarget() ? 'Choose your fate!' : 'is choosing truth or dare...';
    truthBtn.disabled = !isTarget();
    dareBtn.disabled = !isTarget();
    log((me && targetId === me.id ? 'You were' : 'A participant was') + ' picked!');
  }

  function chooseCategory(cat) {
    if (!isTarget() || phase !== 'PICKED') return;
    var bank = cat === 'TRUTH' ? TRUTHS : DARES;
    var text = bank[Math.floor(Math.random() * bank.length)];
    var payload = { type: 'PROMPT', category: cat, text: text, targetId: targetId };
    broadcast(payload);
    applyPrompt(payload);
  }

  function applyPrompt(payload) {
    phase = 'PROMPT'; targetId = payload.targetId;
    pickedView.classList.add('hidden');
    promptView.classList.remove('hidden');
    fillAvatarSlot(promptAvSlot, targetId, 32);
    fillNameSlot(promptNmSlot, targetId);
    promptBadge.textContent = payload.category;
    promptBadge.className = payload.category;
    promptText.textContent = payload.text;
    nextBtn.disabled = !isHost();
  }

  function stateSnapshot() {
    return { type: 'STATE', hostId: hostId, hostClaimTs: hostClaimTs, order: order, played: played, phase: phase, targetId: targetId };
  }

  function applyState(s) {
    if (typeof s.hostId === 'string' && s.hostId) {
      hostId = s.hostId;
      hostClaimTs = typeof s.hostClaimTs === 'number' ? s.hostClaimTs : null;
    }
    order = s.order || []; played = s.played || []; phase = s.phase || 'IDLE'; targetId = s.targetId || null;
    if (phase === 'IDLE') showWheelView();
    else if (phase === 'PICKED') { wheelView.classList.add('hidden'); pickedView.classList.remove('hidden'); promptView.classList.add('hidden');
      fillAvatarSlot(pickedAvSlot, targetId, 40); fillNameSlot(pickedNmSlot, targetId);
      pickedCaption.textContent = isTarget() ? 'Choose your fate!' : 'is choosing truth or dare...';
      truthBtn.disabled = !isTarget(); dareBtn.disabled = !isTarget();
      updateNotice();
    } else if (phase === 'PROMPT') { wheelView.classList.add('hidden'); pickedView.classList.add('hidden'); promptView.classList.remove('hidden');
      nextBtn.disabled = !isHost();
      updateNotice();
    } else if (phase === 'SPINNING') { showWheelView(); } // simplest safe fallback for a rare mid-spin join
  }

  // ---- Message handling ----
  function onPeer(from, data) {
    if (!ready || typeof from !== 'string' || !data || typeof data !== 'object') return;
    switch (data.type) {
      case 'CLAIM_HOST':
        if (data.hostId === from) {
          if (claimWins(data.hostId, data.ts, hostId, hostClaimTs)) {
            var prevHost = hostId;
            applyHostClaim(data.hostId, data.ts);
            if (prevHost !== data.hostId) log('A participant became the host.');
          } else if (isHost()) {
            sendTo([from], stateSnapshot());
          }
        }
        break;
      case 'ROSTER':
        var rosterHostChanged = false;
        if (data.hostId === from && (!hostId || claimWins(data.hostId, data.hostClaimTs, hostId, hostClaimTs))) {
          rosterHostChanged = hostId !== data.hostId;
          hostId = data.hostId;
          hostClaimTs = typeof data.hostClaimTs === 'number' ? data.hostClaimTs : hostClaimTs;
        }
        if (hostId && from === hostId) {
          order = data.order; played = data.played; phase = data.phase; targetId = data.targetId;
          if (phase === 'IDLE') showWheelView();
          else if (rosterHostChanged) { nextBtn.disabled = !isHost(); renderLegend(); updateNotice(); }
        }
        break;
      case 'SPIN':
        if (hostId && from === hostId) applySpin(data);
        break;
      case 'PROMPT':
        applyPrompt(data);
        break;
      case 'SYNC':
        if (isHost()) sendTo([from], stateSnapshot());
        break;
      case 'STATE':
        if (data.hostId === from && (!hostId || from === hostId || claimWins(data.hostId, data.hostClaimTs, hostId, hostClaimTs))) {
          applyState(data);
        }
        break;
    }
  }

  function onParticipantList(list) {
    if (!Array.isArray(list)) return;
    participants = list.filter(function (p) { return p && typeof p.id === 'string'; });

    if (hostId && participants.length > 0 && !participants.some(function (p) { return p.id === hostId; })) {
      hostId = null;
      hostClaimTs = null;
      if (spinTimeoutHandle) { clearTimeout(spinTimeoutHandle); spinTimeoutHandle = null; }
      phase = 'IDLE';
      targetId = null;
      log('Host left. Click START to host.');
      if (ready) showWheelView();
    } else if (ready && isHost()) {
      var fresh = participants.map(function (p) { return p.id; }).filter(function (id) { return id !== me.id && !knownIds[id]; });
      hostMaybeAutosendRoster();
      if (fresh.length) sendTo(fresh, stateSnapshot());
    } else if (ready) {
      syncRosterUI();
    }
    knownIds = {};
    participants.forEach(function (p) { knownIds[p.id] = true; });
  }

  function onDisplayMode(mode) {
    displayMode = mode === 'MINIMIZED' ? 'MINIMIZED' : 'NORMAL';
    document.body.classList.toggle('minimized', displayMode === 'MINIMIZED');
  }

  function onReady() {
    if (ready) return;
    ready = true;
    statusEl.textContent = 'connected';
    statusEl.className = 'status ok';
    participants.forEach(function (p) { knownIds[p.id] = true; });

    syncRosterUI();
    broadcast({ type: 'SYNC' });
  }

  function beep() {
    if (displayMode === 'MINIMIZED') return;
    try {
      if (!audioCtx) audioCtx = new (window.AudioContext || window.webkitAudioContext)();
      var o = audioCtx.createOscillator(), g = audioCtx.createGain();
      o.type = 'triangle'; o.frequency.value = 660;
      g.gain.value = 0.06;
      o.connect(g); g.connect(audioCtx.destination);
      o.start(); o.stop(audioCtx.currentTime + 0.4);
    } catch (e) {}
  }

  window.addEventListener('message', function (event) {
    if (event.source !== window.parent) return;
    if (event.origin !== PARENT_ORIGIN) return;
    var message = event.data;
    if (!message || typeof message !== 'object') return;
    switch (message.cmd) {
      case 'ME': if (message.data && typeof message.data.id === 'string') me = message.data; break;
      case 'PARTICIPANT_LIST': onParticipantList(message.data); break;
      case 'DISPLAY_MODE': onDisplayMode(message.data); break;
      case 'READY': onReady(); break;
      case 'MESSAGE': onPeer(message.from, message.data); break;
    }
  });

  // ---- UI events ----
  themeToggle.addEventListener('click', function () { applyTheme(isDark() ? 'light' : 'dark', true); });
  hub.addEventListener('click', function () {
    if (!ready) return;
    if (!hostId) claimHost();
    else hostSpin();
  });
  truthBtn.addEventListener('click', function () { chooseCategory('TRUTH'); });
  dareBtn.addEventListener('click', function () { chooseCategory('DARE'); });
  nextBtn.addEventListener('click', function () { if (ready) hostNextRound(); });

  // ---- Boot ----
  applyTheme(theme, false);
  if (window.parent === window) {
    statusEl.textContent = 'standalone';
    noticeEl.textContent = 'This app runs inside a Free4Talk room. Open it from the App Store.';
  } else {
    post({ cmd: 'READY' });
  }
})();
