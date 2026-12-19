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

  var order = [];          // ids in wheel order (sorted, stable, deduplicated)
  var played = [];         // ids already picked this cycle (host-maintained, broadcast to all)
  var phase = 'IDLE';      // IDLE | SPINNING | PICKED | PROMPT
  var targetId = null;
  var currentPrompt = null; // { category, text } for late-joiner STATE sync
  var localRotation = 0;
  var spinTimeoutHandle = null;
  var audioCtx = null;
  var THEME_KEY = 'tod_wheel_theme';
  var theme = 'light';
  var WHEEL_SIZE = 272;
  var avOverlays = {};     // id -> .av-overlay element (reused across updates)
  var legendRows = {};     // id -> .leg-row element (reused across updates)
  var canvasDpr = 0;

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
    drawWheelCanvas();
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

  function sameArray(a, b) {
    if (a.length !== b.length) return false;
    for (var i = 0; i < a.length; i++) if (a[i] !== b[i]) return false;
    return true;
  }

  function clearSpinTimer() {
    if (spinTimeoutHandle) { clearTimeout(spinTimeoutHandle); spinTimeoutHandle = null; }
  }

  function makePlayedSet() {
    var set = {};
    for (var i = 0; i < played.length; i++) set[played[i]] = true;
    return set;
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
    f.style.width = w ? w + 'px' : '100%';
    f.style.height = h ? h + 'px' : '100%';
    return f;
  }
  function fillAvatarSlot(slot, id, size) {
    if (slot.dataset && slot.dataset.id === id) return;
    slot.textContent = '';
    slot.appendChild(makeFrame(profileUrl('avatar', id, '&width=' + size + 'px&height=' + size + 'px'), size, size));
    if (slot.dataset) slot.dataset.id = id;
  }
  function nameFrameUrl(id, width) {
    // Always request dark text on a transparent background; dark mode inverts via CSS filter
    // so names stay crisp and visible even if Free4Talk ignores the color parameter.
    return profileUrl('name', id,
      '&fontSize=13px&color=%23262626&fontFamily=sans-serif&whiteSpace=nowrap&overflow=hidden&textOverflow=ellipsis&width=' +
      width + 'px');
  }
  function fillNameSlot(slot, id) {
    var w = slot.offsetWidth || 110;
    var h = slot.offsetHeight || 18;
    if (slot.dataset && slot.dataset.id === id) return;
    slot.textContent = '';
    slot.appendChild(makeFrame(nameFrameUrl(id, w), w, h));
    if (slot.dataset) slot.dataset.id = id;
  }

  // ---- Wheel drawing ----
  function currentOrder() {
    // Stable, deterministic, deduplicated ordering including me and every active member (host included).
    var seen = {};
    var ids = [];
    if (me && typeof me.id === 'string' && me.id.length > 0) {
      seen[me.id] = true;
      ids.push(me.id);
    }
    for (var i = 0; i < participants.length; i++) {
      var id = participants[i].id;
      if (id.length > 0 && !seen[id]) { seen[id] = true; ids.push(id); }
    }
    return ids.sort();
  }

  function ensureCanvasSize() {
    var dpr = Math.min(window.devicePixelRatio || 1, 2);
    if (canvasDpr === dpr) return;
    canvasDpr = dpr;
    canvas.width = WHEEL_SIZE * dpr;
    canvas.height = WHEEL_SIZE * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  function drawWheelCanvas() {
    ensureCanvasSize();
    var n = order.length;
    var cx = WHEEL_SIZE / 2, cy = WHEEL_SIZE / 2, r = WHEEL_SIZE / 2;
    ctx.clearRect(0, 0, WHEEL_SIZE, WHEEL_SIZE);
    if (n === 0) return;
    var seg = (Math.PI * 2) / n;
    var playedSet = makePlayedSet();
    var divider = isDark() ? '#1f1f1f' : '#ffffff';
    for (var i = 0; i < n; i++) {
      var start = -Math.PI / 2 + i * seg;
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.arc(cx, cy, r, start, start + seg);
      ctx.closePath();
      ctx.fillStyle = COLORS[i % COLORS.length];
      ctx.globalAlpha = playedSet[order[i]] ? 0.25 : 1;
      ctx.fill();
      ctx.globalAlpha = 1;
      ctx.strokeStyle = divider;
      ctx.lineWidth = n > 16 ? 1 : 2;
      ctx.stroke();
    }
  }

  function drawWheel() {
    drawWheelCanvas();
    var n = order.length;
    var active = {};
    var playedSet = makePlayedSet();
    var ar = n > 16 ? 104 : 95;
    var segDeg = n ? 360 / n : 0;
    // Scale avatar size down automatically in large rooms so every icon stays visible and separated.
    var avSize = n ? Math.max(18, Math.min(34, Math.floor((2 * Math.PI * ar) / n) - 4)) : 34;

    for (var i = 0; i < n; i++) {
      var id = order[i];
      active[id] = true;
      var centerDeg = i * segDeg + segDeg / 2;
      var rad = (centerDeg * Math.PI) / 180;
      var leftPct = 50 + (ar / (WHEEL_SIZE / 2)) * 50 * Math.sin(rad);
      var topPct = 50 - (ar / (WHEEL_SIZE / 2)) * 50 * Math.cos(rad);
      var wrap = avOverlays[id];
      if (!wrap) {
        wrap = document.createElement('div');
        wrap.appendChild(makeFrame(profileUrl('avatar', id, '&width=34px&height=34px'), 0, 0));
        avOverlays[id] = wrap;
        rotor.appendChild(wrap);
      }
      wrap.className = 'av-overlay' + (playedSet[id] ? ' played' : '');
      wrap.style.left = leftPct + '%';
      wrap.style.top = topPct + '%';
      wrap.style.setProperty('--av-size', avSize + 'px');
      wrap.style.setProperty('--av-scale', (avSize / 34).toFixed(3));
    }

    Object.keys(avOverlays).forEach(function (id) {
      if (!active[id]) {
        avOverlays[id].remove();
        delete avOverlays[id];
      }
    });
  }

  function setRowTag(row, cls, text, show) {
    var existing = row.querySelector('.' + cls);
    if (show && !existing) {
      var tag = document.createElement('span');
      tag.className = 'tag ' + cls;
      tag.textContent = text;
      row.appendChild(tag);
    } else if (!show && existing) {
      existing.remove();
    }
  }

  function renderLegend() {
    var active = {};
    var playedSet = makePlayedSet();

    for (var i = 0; i < order.length; i++) {
      var id = order[i];
      active[id] = true;
      var row = legendRows[id];
      if (!row) {
        row = document.createElement('div');
        var sw = document.createElement('span');
        sw.className = 'swatch';
        row.appendChild(sw);
        var nm = document.createElement('span');
        nm.className = 'nm';
        row.appendChild(nm);
        legendRows[id] = row;
        fillNameSlot(nm, id);
      }
      row.className = 'leg-row' + (playedSet[id] ? ' played' : '');
      row.querySelector('.swatch').style.background = COLORS[i % COLORS.length];
      setRowTag(row, 'you', '(you)', !!(me && id === me.id));
      setRowTag(row, 'host', '★ host', id === hostId);
      // Re-append only when DOM position differs to preserve iframe state.
      if (legendEl.children[i] !== row) {
        legendEl.insertBefore(row, legendEl.children[i] || null);
      }
    }

    Object.keys(legendRows).forEach(function (id) {
      if (!active[id]) {
        legendRows[id].remove();
        delete legendRows[id];
      }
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
    phase = 'IDLE'; targetId = null; currentPrompt = null;
    broadcast({ type: 'ROSTER', hostId: hostId, hostClaimTs: hostClaimTs, order: order, played: played, phase: phase, targetId: targetId });
    showWheelView();
  }

  // ---- Shared state application (host + guests run the same code) ----
  function showWheelView() {
    clearSpinTimer();
    wheelView.classList.remove('hidden');
    pickedView.classList.add('hidden');
    promptView.classList.add('hidden');
    syncRosterUI();
  }

  function applySpin(payload) {
    order = payload.order; played = payload.played; targetId = payload.targetId; currentPrompt = null;
    phase = 'SPINNING';
    drawWheel(); renderLegend(); updateHub(); updateNotice();

    var segFull = Math.floor(localRotation / 360) * 360;
    var target = segFull + BASE_SPINS * 360 + payload.landingAngle;
    if (target <= localRotation) target += 360;
    rotor.style.transition = 'transform ' + payload.durationMs + 'ms cubic-bezier(0.12,0.67,0.25,1.02)';
    requestAnimationFrame(function () { rotor.style.transform = 'rotate(' + target + 'deg)'; });
    localRotation = target;

    clearSpinTimer();
    spinTimeoutHandle = setTimeout(function () { landOnTarget(); }, payload.durationMs + 150);
  }

  function showPickedView() {
    clearSpinTimer();
    wheelView.classList.add('hidden');
    pickedView.classList.remove('hidden');
    promptView.classList.add('hidden');
    fillAvatarSlot(pickedAvSlot, targetId, 40);
    fillNameSlot(pickedNmSlot, targetId);
    pickedCaption.textContent = isTarget() ? 'Choose your fate!' : 'is choosing truth or dare...';
    truthBtn.disabled = !isTarget();
    dareBtn.disabled = !isTarget();
    updateNotice();
  }

  function landOnTarget() {
    phase = 'PICKED';
    beep();
    showPickedView();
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
    clearSpinTimer();
    phase = 'PROMPT'; targetId = payload.targetId;
    currentPrompt = { category: payload.category, text: payload.text };
    wheelView.classList.add('hidden');
    pickedView.classList.add('hidden');
    promptView.classList.remove('hidden');
    fillAvatarSlot(promptAvSlot, targetId, 32);
    fillNameSlot(promptNmSlot, targetId);
    promptBadge.textContent = payload.category;
    promptBadge.className = payload.category;
    promptText.textContent = payload.text;
    nextBtn.disabled = !isHost();
    updateNotice();
  }

  function stateSnapshot() {
    var snap = { type: 'STATE', hostId: hostId, hostClaimTs: hostClaimTs, order: order, played: played, phase: phase, targetId: targetId };
    if (phase === 'PROMPT' && currentPrompt) snap.prompt = currentPrompt;
    return snap;
  }

  function applyState(s) {
    if (typeof s.hostId === 'string' && s.hostId) {
      hostId = s.hostId;
      hostClaimTs = typeof s.hostClaimTs === 'number' ? s.hostClaimTs : null;
    }
    order = Array.isArray(s.order) ? s.order : [];
    played = Array.isArray(s.played) ? s.played : [];
    phase = s.phase || 'IDLE';
    targetId = s.targetId || null;
    currentPrompt = s.prompt || null;
    if (phase === 'IDLE') showWheelView();
    else if (phase === 'PICKED' && targetId) showPickedView();
    else if (phase === 'PROMPT' && targetId && currentPrompt) applyPrompt({ targetId: targetId, category: currentPrompt.category, text: currentPrompt.text });
    else if (phase === 'PROMPT') {
      wheelView.classList.add('hidden'); pickedView.classList.add('hidden'); promptView.classList.remove('hidden');
      nextBtn.disabled = !isHost(); updateNotice();
    } else { showWheelView(); } // safe fallback for a mid-spin join or incomplete snapshot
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
          order = Array.isArray(data.order) ? data.order : order;
          played = Array.isArray(data.played) ? data.played : played;
          phase = data.phase || phase;
          targetId = data.targetId || null;
          if (phase === 'IDLE') { currentPrompt = null; showWheelView(); }
          else if (rosterHostChanged) { nextBtn.disabled = !isHost(); renderLegend(); updateNotice(); }
        }
        break;
      case 'SPIN':
        if (hostId && from === hostId) applySpin(data);
        break;
      case 'PROMPT':
        if (data.targetId === from && (phase === 'PICKED' || phase === 'SPINNING') && (!targetId || targetId === from)) {
          applyPrompt(data);
        }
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
    participants = list.filter(function (p) { return p && typeof p.id === 'string' && p.id.length > 0; });
    var nextOrder = currentOrder();
    var rosterChanged = !sameArray(order, nextOrder);

    if (ready && hostId && nextOrder.indexOf(hostId) === -1) {
      hostId = null;
      hostClaimTs = null;
      phase = 'IDLE';
      targetId = null;
      currentPrompt = null;
      log('Host left. Click START to host.');
      showWheelView();
    } else if (ready && isHost()) {
      var fresh = participants.map(function (p) { return p.id; }).filter(function (id) { return id !== me.id && !knownIds[id]; });
      if ((phase === 'PICKED' || phase === 'PROMPT') && targetId && nextOrder.indexOf(targetId) === -1) {
        phase = 'IDLE'; targetId = null; currentPrompt = null;
        order = nextOrder;
        played = played.filter(function (id) { return order.indexOf(id) !== -1; });
        log('Picked player left. Returning to wheel.');
        broadcast({ type: 'ROSTER', hostId: hostId, hostClaimTs: hostClaimTs, order: order, played: played, phase: phase, targetId: targetId });
        showWheelView();
      } else if (rosterChanged) {
        hostMaybeAutosendRoster();
      }
      if (fresh.length) sendTo(fresh, stateSnapshot());
    } else if (ready && rosterChanged) {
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
      if (audioCtx.state === 'suspended' && audioCtx.resume) audioCtx.resume();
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
      case 'ME':
        if (message.data && typeof message.data.id === 'string' && message.data.id.length > 0) {
          me = message.data;
          if (ready) syncRosterUI();
        }
        break;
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
