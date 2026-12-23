(function () {
  'use strict';

  var PARENT_ORIGIN = 'https://www.free4talk.com';
  var BASE_SPINS = 5;
  var SPIN_MS = 3600;
  var MAX_TIMER_MINUTES = 30;
  var DEFAULT_TIMER_MINUTES = 2;

  var TRUTHS = [
    "What's the most ridiculous lie you've ever told someone?",
    "Have you ever pretended to understand something when you actually had no idea?",
    "What's one thing you secretly judge people for?",
    "If you could read someone's mind for 10 minutes, whose mind would you choose?",
    "What's the weirdest thing you've ever searched on Google?",
    "Have you ever stalked someone's social media and accidentally liked an old post?",
    "What's something you find attractive that most people don't?",
    "What's the biggest misconception people have about you?",
    "If your life were a movie, what would its title be?",
    "What's one embarrassing memory that randomly visits your mind at night?",
    "Have you ever had a crush on someone you shouldn't have?",
    "What's something you would never admit to your friends?",
    "If you could disappear for a month without telling anyone, where would you go?",
    "What's the pettiest reason you've ever disliked someone?",
    "Have you ever rehearsed an imaginary argument in your head and won?",
    "What's one thing you wish people would stop asking you?",
    "If you could know one truth about your future, what would you ask?",
    "What's the most childish thing you still enjoy doing?",
    "Have you ever acted busy just to avoid talking to someone?",
    "What's a secret opinion you have that might surprise everyone here?"
  ];

  var DARES = [
     "Describe your personality as if you were introducing a completely different person.",
     "Sing the chorus of your favourite song.",
     "Explain how to make tea like you're presenting a scientific experiment.",
     "Talk for one minute without using the word 'I'.",
     "Imitate a robot having an existential crisis.",
     "Make up a completely ridiculous conspiracy theory about cats.",
     "Say the alphabet backwards as far as you can.",
     "Give everyone in the room a funny nickname.",
     "Describe yourself using exactly five words.",
     "Pretend you're a news reporter announcing that aliens have landed in your neighbourhood.",
     "Tell a short horror story in 30 seconds.",
     "Speak like a medieval king for the next 2 minutes.",
     "Make up a rap using three words chosen by the room.",
     "Try to convince everyone that pineapple belongs in every food.",
     "Explain your daily routine like you're describing an action movie.",
     "Say a tongue twister three times without messing up.",
     "Create a funny motivational speech for someone who just woke up.",
     "Talk like an angry teacher explaining why homework exists.",
     "Invent a new word and convince everyone it should be added to the dictionary.",
     "Tell a completely fictional story about how you became famous."
  ];

  // ---- Content policy for custom questions ----
  // A word/phrase filter: it blocks the common cases but cannot understand meaning.
  var QUESTION_MIN = 8, QUESTION_MAX = 200, MAX_CUSTOM = 50;
  var BLOCKED = [
    ['sexual or adult (18+)', [
      'sex', 'sexy', 'sexual', 'sexually', 'sexting', 'porn\\w*', 'nudes?', 'nudity', 'naked', 'undress\\w*', 'strip', 'stripping', 'stripper',
      '(take|remove) (off )?(your|ur) (clothes|shirt|pants|top|bra|underwear)', 'underwear', 'bra', 'panties',
      'boobs?', 'breasts?', 'nipples?', 'penis', 'vagina', 'dicks?', 'cocks?', 'pussy', 'genitals?', 'private parts?',
      'horny', 'orgasm\\w*', 'masturbat\\w*', 'condoms?', 'virgin\\w*', 'kinky?', 'fetish\\w*', 'erotic\\w*', 'seduc\\w*',
      'make out', 'making out', 'hook ?up', 'one night stand', 'turn(s|ed)? (you )?on', 'blow ?job', 'hand ?job', 'nsfw', 'onlyfans', 'intercourse'
    ]],
    ['offensive, hateful, harassing or discriminatory', [
      'fuck\\w*', 'motherfuck\\w*', 'shit\\w*', 'bitch\\w*', 'bastards?', 'assholes?', 'cunts?', 'sluts?', 'whores?', 'wtf', 'stfu',
      'nigg(er|a)s?', 'fagg?(ot)?s?', 'retard\\w*', 'trann(y|ie)s?', 'chinks?', 'spics?', 'kikes?', 'pakis?',
      'ugliest', 'fattest', 'dumbest', 'stupidest',
      '(insult|bully|harass|humiliate|embarrass|mock|curse|abuse) (someone|somebody|everyone|anyone|a|an|the|another|him|her|them|your)',
      '(hate|worst|inferior|superior) (race|religion|caste|gender|country|nationality)', '(race|religion|caste|gender) .{0,20}(worst|inferior|stupid|dumb)',
      'racist joke', 'sexist joke', 'nazi\\w*', 'hitler', 'terrorist\\w*'
    ]],
    ['illegal or harmful', [
      'kill (yourself|urself|someone|somebody|him|her|them|a person)', 'suicid\\w*', 'self ?harm\\w*', '(cut|hurt|burn|choke|starve) (yourself|urself|someone|somebody)',
      '(hit|punch|slap|kick|stab|shoot) (someone|somebody|yourself|urself|a person|him|her|them)',
      'murder\\w*', 'weapons?', 'guns?', 'knife', 'knives', 'bombs?', 'explosives?',
      'drugs?', 'cocaine', 'heroin', 'meth', 'weed', 'marijuana', 'cannabis', 'yaba', 'vape', 'vaping', 'cigarettes?', 'smoke', 'smoking',
      'alcohol\\w*', 'beer', 'vodka', 'whisk(e)?y', 'drunk',
      'steal\\w*', 'shoplift\\w*', 'rob(bing|bery)?', 'hack\\w*', 'fraud', 'scam\\w*', 'blackmail\\w*', 'break into',
      '(hold|stop) your breath', 'swallow', 'eat (soap|detergent|bleach)', 'bleach'
    ]],
    ['private information', [
      'passwords?', 'otp', 'pin (code|number)', '(credit|debit|bank) (card|account)',
      '(your|ur) (home |house |exact )?address', '(phone|mobile|whatsapp) number'
    ]]
  ].map(function (group) {
    return { label: group[0], re: new RegExp('(^| )(' + group[1].join('|') + ')( |$)') };
  });

  function normalizeForFilter(text) {
    var t = text.toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f]/g, '').replace(/[\u2018\u2019']/g, '');
    // Undo simple disguises such as s3x, p0rn or @ss, only inside words.
    var map = { '0': 'o', '1': 'i', '3': 'e', '4': 'a', '5': 's', '7': 't', '@': 'a', '$': 's', '!': 'i', '*': '' };
    t = t.replace(/\S+/g, function (w) {
      if (!/[a-z]/.test(w)) return w;
      w = w.replace(/^[^a-z0-9@$]+|[^a-z0-9@$]+$/g, '');
      return w.replace(/[013457@$!*]/g, function (ch) { return map[ch]; });
    });
    t = t.replace(/[^a-z0-9]+/g, ' ').trim();
    // Join spaced-out letters: "s e x" -> "sex".
    return t.replace(/\b(?:[a-z] ){2,}[a-z]\b/g, function (m) { return m.replace(/ /g, ''); });
  }

  function cleanQuestion(text) { return String(text).replace(/\s+/g, ' ').trim(); }

  // Returns an error message, or '' when the question is allowed.
  function checkQuestion(text) {
    var q = cleanQuestion(text);
    if (q.length < QUESTION_MIN) return 'Write at least ' + QUESTION_MIN + ' characters.';
    if (q.length > QUESTION_MAX) return 'Keep it under ' + QUESTION_MAX + ' characters.';
    // Printable ASCII, curly quotes, dashes and emoji: other scripts cannot be filtered.
    if (/[^\x20-\x7e\u2018\u2019\u201c\u201d\u2013\u2014\u2026\u{1F300}-\u{1FAFF}]/u.test(q)) return 'Please write in English so it can be checked.';
    if (/(https?:|www\.|\b[\w-]+\.(com|net|org|io|xyz|me|ly|gg)\b|\S+@\S+\.\S+|\d[\d\s-]{6,}\d)/i.test(q)) return 'Links, emails and phone numbers are not allowed.';
    var n = normalizeForFilter(q);
    var squeezed = n.replace(/([a-z])\1{2,}/g, '$1'); // "seeex" -> "sex"
    for (var i = 0; i < BLOCKED.length; i++) {
      if (BLOCKED[i].re.test(n) || BLOCKED[i].re.test(squeezed)) return 'Not allowed: ' + BLOCKED[i].label + ' content.';
    }
    return '';
  }

  // Every list from storage or from the network passes through the same filter.
  function sanitizeQuestions(q) {
    var out = { TRUTH: [], DARE: [] };
    ['TRUTH', 'DARE'].forEach(function (cat) {
      var list = q && Array.isArray(q[cat]) ? q[cat] : [];
      for (var i = 0; i < list.length && out[cat].length < MAX_CUSTOM; i++) {
        if (typeof list[i] !== 'string' || checkQuestion(list[i])) continue;
        var text = cleanQuestion(list[i]);
        if (out[cat].indexOf(text) === -1) out[cat].push(text);
      }
    });
    return out;
  }

  // ---- DOM ----
  var $ = function (id) { return document.getElementById(id); };
  var noticeEl = $('notice'), themeToggle = $('themeToggle');
  var wheelView = $('wheelView'), pickedView = $('pickedView'), promptView = $('promptView');
  var rotor = $('rotor'), canvas = $('wheelCanvas'), ctx = canvas.getContext('2d'), hub = $('hub');
  var hostControls = $('hostControls'), randomQToggle = $('randomQToggle');
  var settingsToggle = $('settingsToggle'), customToggle = $('customToggle'), customView = $('customView');
  var customForm = $('customForm'), customInput = $('customInput'), customStatus = $('customStatus'), customList = $('customList');
  var customTruthTab = $('customTruthTab'), customDareTab = $('customDareTab');
  var timerToggle = $('timerToggle'), timerMinutesRow = $('timerMinutesRow'), timerMinutesInput = $('timerMinutesInput');
  var legendEl = $('legend');
  var pickedAvSlot = $('pickedAvSlot'), pickedNmSlot = $('pickedNmSlot'), pickedCaption = $('pickedCaption');
  var truthBtn = $('truthBtn'), dareBtn = $('dareBtn');
  var promptAvSlot = $('promptAvSlot'), promptNmSlot = $('promptNmSlot'), promptBadge = $('promptBadge'), promptText = $('promptText'), nextBtn = $('nextBtn');
  var taskTimerEl = $('taskTimer'), taskTimerTimeEl = $('taskTimerTime'), taskTimerStatusEl = $('taskTimerStatus'), taskTimerBarEl = $('taskTimerBar');
  var skipBtn = $('skipBtn'), pickWaitEl = $('pickWait');
  var scoringToggle = $('scoringToggle'), gameTimerToggle = $('gameTimerToggle');
  var gameMinutesRow = $('gameMinutesRow'), gameMinutesInput = $('gameMinutesInput');
  var gameClock = $('gameClock'), gameClockTime = $('gameClockTime');
  var scoreboardToggle = $('scoreboardToggle'), scoreboardView = $('scoreboardView'), scoreboardRows = $('scoreboardRows'), newGameBtn = $('newGameBtn'), scoreActions = document.querySelector('.score-actions');
  var ratingBox = $('ratingBox'), ratingChoices = $('ratingChoices'), submitRatingBtn = $('submitRatingBtn'), ratingStatus = $('ratingStatus');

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
  var randomQuestions = true;
  var timerMinutes = 0;    // 0 = off, 1..30 minutes (this doubles as the on/off state)
  var lastTimerMinutes = DEFAULT_TIMER_MINUTES; // remembers the chosen duration while the switch is off (host-local only)
  var taskTimerHandle = null;
  var taskTimerDurationMs = 0;
  var taskTimerEndAt = null;
  var taskTimerExpiredNotified = false;
  var PICK_WAIT_MS = 30000;
  var pickWaitHandle = null;
  var pickWaitEndAt = null;
  var choiceStreaks = {}; // player id -> { category, count }
  var streakRuleEnabled = true;
  var scoringEnabled = true;
  var gameDurationMinutes = 0;
  var lastGameDurationMinutes = 30;
  var gameEndsAt = null;
  var gameTimerHandle = null;
  var gameEnded = false;
  var currentRoundId = null;
  var roundVotes = {}; // round id -> voter id -> rating; host authoritative
  var playerScores = {}; // player id -> { sum, count }
  var selectedRating = 0;
  var openPanel = null;    // null | 'scores' | 'settings' | 'custom' (only one at a time)
  var customCategory = 'TRUTH';
  var customEnabled = true;  // independent of randomQuestions (built-in bank)
  var QUESTIONS_KEY = 'tod_wheel_questions';
  var myQuestions = { TRUTH: [], DARE: [] };   // this browser's saved list, used when hosting
  var roomQuestions = { TRUTH: [], DARE: [] }; // the current host's list, shared with the room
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
  try {
    myQuestions = sanitizeQuestions(JSON.parse(localStorage.getItem(QUESTIONS_KEY)));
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

  function clampTimerMinutes(val) {
    var n = parseInt(val, 10);
    if (isNaN(n) || n <= 0) return 0;
    if (n > MAX_TIMER_MINUTES) return MAX_TIMER_MINUTES;
    return n;
  }

  function clampGameMinutes(val) {
    var n = parseInt(val, 10);
    if (isNaN(n) || n <= 0) return 0;
    return Math.min(240, n);
  }

  function formatTimeMs(ms) {
    var totalSeconds = Math.max(0, Math.ceil(ms / 1000));
    var mins = Math.floor(totalSeconds / 60);
    var secs = totalSeconds % 60;
    return (mins < 10 ? '0' : '') + mins + ':' + (secs < 10 ? '0' : '') + secs;
  }

  function stopTaskTimerInterval() {
    if (taskTimerHandle) {
      clearInterval(taskTimerHandle);
      taskTimerHandle = null;
    }
  }

  function clearTaskTimer() {
    stopTaskTimerInterval();
    taskTimerDurationMs = 0;
    taskTimerEndAt = null;
    taskTimerExpiredNotified = false;
    taskTimerEl.classList.add('hidden');
    taskTimerEl.classList.remove('urgent', 'done');
    taskTimerTimeEl.textContent = '00:00';
    taskTimerStatusEl.textContent = '';
    taskTimerBarEl.style.width = '100%';
  }

  function renderTaskTimer() {
    if (!taskTimerDurationMs || taskTimerEndAt === null) return;
    var remaining = Math.max(0, taskTimerEndAt - Date.now());
    var pct = Math.max(0, Math.min(100, (remaining / taskTimerDurationMs) * 100));
    taskTimerTimeEl.textContent = formatTimeMs(remaining);
    taskTimerBarEl.style.width = pct.toFixed(2) + '%';
    if (remaining <= 0) {
      taskTimerEl.classList.remove('urgent');
      taskTimerEl.classList.add('done');
      taskTimerStatusEl.textContent = "Time's up!";
      stopTaskTimerInterval();
      if (!taskTimerExpiredNotified) {
        taskTimerExpiredNotified = true;
        beepTimeUp();
        if (isHost() && phase === 'PROMPT') setTimeout(function () { if (isHost() && phase === 'PROMPT') hostNextRound(); }, 1200);
      }
    } else if (remaining <= 10000) {
      taskTimerEl.classList.remove('done');
      taskTimerEl.classList.add('urgent');
      taskTimerStatusEl.textContent = '';
    } else {
      taskTimerEl.classList.remove('urgent', 'done');
      taskTimerStatusEl.textContent = '';
    }
  }

  function startTaskTimer(durationMs, remainingMs) {
    stopTaskTimerInterval();
    var maxMs = MAX_TIMER_MINUTES * 60 * 1000;
    var dur = typeof durationMs === 'number' && !isNaN(durationMs) ? Math.min(maxMs, Math.max(0, durationMs)) : 0;
    if (dur <= 0) {
      clearTaskTimer();
      return;
    }
    var rem = typeof remainingMs === 'number' && !isNaN(remainingMs) ? Math.min(dur, Math.max(0, remainingMs)) : dur;
    taskTimerDurationMs = dur;
    taskTimerEndAt = Date.now() + rem;
    taskTimerExpiredNotified = rem <= 0;
    taskTimerEl.classList.remove('hidden');
    renderTaskTimer();
    if (rem > 0) {
      taskTimerHandle = setInterval(renderTaskTimer, 250);
    }
  }

  function updateHostControls() {
    var host = isHost();
    randomQToggle.checked = randomQuestions;
    $('streakRuleToggle').checked = streakRuleEnabled;
    skipBtn.classList.toggle('hidden', !host || phase !== 'PICKED' || !pickWaitEndAt || Date.now() < pickWaitEndAt);
    pickWaitEl.classList.toggle('hidden', !host || phase !== 'PICKED');
    var timerOn = timerMinutes > 0;
    timerToggle.checked = timerOn;
    timerMinutesRow.classList.toggle('hidden', !timerOn);
    if (document.activeElement !== timerMinutesInput) {
      timerMinutesInput.value = String(timerOn ? timerMinutes : lastTimerMinutes);
    }
    scoringToggle.checked = scoringEnabled;
    gameTimerToggle.checked = gameDurationMinutes > 0;
    gameMinutesRow.classList.toggle('hidden', gameDurationMinutes <= 0);
    if (document.activeElement !== gameMinutesInput) gameMinutesInput.value = String(gameDurationMinutes || lastGameDurationMinutes);
    newGameBtn.classList.toggle('hidden', !host || !gameEnded);
    updateScoreUI();
  }

  function applySettings(s) {
    if (!s || typeof s !== 'object') return;
    if (typeof s.randomQuestions === 'boolean') randomQuestions = s.randomQuestions;
    if (typeof s.streakRuleEnabled === 'boolean') streakRuleEnabled = s.streakRuleEnabled;
    if (s.choiceStreaks && typeof s.choiceStreaks === 'object') choiceStreaks = s.choiceStreaks;
    if (typeof s.scoringEnabled === 'boolean') scoringEnabled = s.scoringEnabled;
    if (s.gameDurationMinutes !== undefined) {
      gameDurationMinutes = clampGameMinutes(s.gameDurationMinutes);
      if (gameDurationMinutes > 0) lastGameDurationMinutes = gameDurationMinutes;
    }
    if (s.gameEndsAt !== undefined) gameEndsAt = typeof s.gameEndsAt === 'number' ? s.gameEndsAt : null;
    if (typeof s.gameEnded === 'boolean') gameEnded = s.gameEnded;
    if (s.timerMinutes !== undefined && s.timerMinutes !== null) {
      timerMinutes = clampTimerMinutes(s.timerMinutes);
      if (timerMinutes > 0) lastTimerMinutes = timerMinutes;
    }
    updateHostControls();
    renderGameClock();
  }

  function hostHasRatedCurrentRound() {
    if (!hostId || !currentRoundId || !targetId || hostId === targetId) return true;
    return !!(roundVotes[currentRoundId] && roundVotes[currentRoundId][hostId] !== undefined);
  }

  function updateScoreUI() {
    renderPanels();
    ratingBox.classList.toggle('hidden', !scoringEnabled || phase !== 'PROMPT' || !me || isTarget());
    var alreadyVoted = !!(currentRoundId && roundVotes[currentRoundId] && me && roundVotes[currentRoundId][me.id] !== undefined);
    submitRatingBtn.disabled = selectedRating < 1 || alreadyVoted;
    if (alreadyVoted) ratingStatus.textContent = 'You have already rated this performance.';
    else if (isHost() && scoringEnabled && phase === 'PROMPT' && !isTarget()) ratingStatus.textContent = 'Host: submit your rating before moving to the next round.';
    renderScoreboard();
    updateNotice();
    if (isHost() && phase === 'PROMPT') nextBtn.disabled = !hostHasRatedCurrentRound();
    if (!scoringEnabled) { ratingStatus.textContent = ''; if (isHost() && phase === 'PROMPT') nextBtn.disabled = false; }
  }

  function renderPanels() {
    var host = isHost();
    if (openPanel === 'scores' && !scoringEnabled) openPanel = null;
    [[scoreboardToggle, scoreboardView, 'scores', scoringEnabled],
     [settingsToggle, hostControls, 'settings', host],
     [customToggle, customView, 'custom', host]].forEach(function (p) {
      var open = p[3] && openPanel === p[2];
      p[0].classList.toggle('hidden', !p[3]);
      p[0].setAttribute('aria-expanded', open ? 'true' : 'false');
      p[1].classList.toggle('hidden', !open);
    });
    renderCustomMode();
  }

  // Explains what will appear when the built-in bank is off.
  function renderCustomMode() {
    $('customEnabledToggle').checked = customEnabled;
    var hint = '';
    if (!customEnabled) hint = 'Custom questions are off.';
    else if (!randomQuestions) {
      var missing = [];
      if (!roomQuestions.TRUTH.length) missing.push('truths');
      if (!roomQuestions.DARE.length) missing.push('dares');
      hint = missing.length
        ? 'Random questions are off and there are no custom ' + missing.join(' or ') + ' yet.'
        : 'Only your custom questions will appear.';
    } else hint = 'Mixed with the built-in random questions.';
    $('customModeHint').textContent = hint;
    $('customModeHint').classList.remove('hidden');
  }

  // Built-in and custom questions are switched independently, and mix when both are on.
  function questionPool(cat) {
    var pool = randomQuestions ? (cat === 'TRUTH' ? TRUTHS : DARES).slice() : [];
    return customEnabled ? pool.concat(roomQuestions[cat]) : pool;
  }

  function togglePanel(name) {
    openPanel = openPanel === name ? null : name;
    updateScoreUI();
  }

  // ---- Custom questions ----
  function setCustomStatus(text, isError) {
    customStatus.textContent = text;
    customStatus.classList.toggle('error', !!isError);
  }

  function renderCustomQuestions() {
    $('truthCount').textContent = roomQuestions.TRUTH.length;
    $('dareCount').textContent = roomQuestions.DARE.length;
    customTruthTab.setAttribute('aria-pressed', customCategory === 'TRUTH' ? 'true' : 'false');
    customDareTab.setAttribute('aria-pressed', customCategory === 'DARE' ? 'true' : 'false');
    customInput.placeholder = customCategory === 'TRUTH' ? 'Type a truth question' : 'Type a dare';
    customList.textContent = '';
    roomQuestions[customCategory].forEach(function (text, index) {
      var li = document.createElement('li');
      var span = document.createElement('span'); span.textContent = text;
      var del = document.createElement('button'); del.type = 'button'; del.textContent = 'Delete';
      del.addEventListener('click', function () {
        if (!isHost()) return;
        roomQuestions[customCategory].splice(index, 1);
        setCustomStatus('Deleted.');
        saveQuestions();
      });
      li.appendChild(span); li.appendChild(del); customList.appendChild(li);
    });
    renderCustomMode();
  }

  function saveQuestions() {
    myQuestions = sanitizeQuestions(roomQuestions);
    try { localStorage.setItem(QUESTIONS_KEY, JSON.stringify(myQuestions)); } catch (e) {}
    renderCustomQuestions();
    hostBroadcastQuestions();
  }

  function hostBroadcastQuestions() {
    if (isHost()) broadcast({ type: 'CUSTOM_QUESTIONS', hostId: hostId, customQuestions: roomQuestions, customEnabled: customEnabled });
  }

  function setRoomQuestions(q, enabled) {
    customEnabled = enabled !== false;
    roomQuestions = sanitizeQuestions(q);
    renderCustomQuestions();
  }

  function addCustomQuestion() {
    if (!isHost()) return;
    var text = cleanQuestion(customInput.value);
    var error = checkQuestion(text);
    var bank = customCategory === 'TRUTH' ? TRUTHS : DARES;
    var exists = bank.concat(roomQuestions[customCategory]).some(function (q) { return q.toLowerCase() === text.toLowerCase(); });
    if (!error && exists) error = 'That question is already in the list.';
    if (!error && roomQuestions[customCategory].length >= MAX_CUSTOM) error = 'Limit reached: ' + MAX_CUSTOM + ' per type.';
    if (error) { setCustomStatus(error, true); return; }
    roomQuestions[customCategory].push(text);
    customInput.value = '';
    setCustomStatus('Added.');
    saveQuestions();
  }

  function renderScoreboard() {
    if (!scoreboardRows) return;
    scoreboardRows.textContent = '';
    var ids = order.slice();
    ids.sort(function (a, b) {
      var sa = playerScores[a] || { sum: 0, count: 0 };
      var sb = playerScores[b] || { sum: 0, count: 0 };
      var aa = sa.count ? sa.sum / sa.count : 0;
      var ab = sb.count ? sb.sum / sb.count : 0;
      return ab - aa || a.localeCompare(b);
    });
    if (!ids.length) { scoreboardRows.textContent = 'No players yet.'; return; }
    ids.forEach(function (id, index) {
      var score = playerScores[id] || { sum: 0, count: 0 };
      var row = document.createElement('div'); row.className = 'score-row';
      var rank = document.createElement('strong'); rank.className = 'score-rank';
      rank.textContent = index === 0 ? '♛' : (index === 1 ? '🥈' : (index === 2 ? '🥉' : '#' + (index + 1)));
      var avatar = document.createElement('span'); avatar.className = 'score-avatar';
      fillAvatarSlot(avatar, id, 34);
      var name = document.createElement('span'); name.className = 'score-name'; fillNameSlot(name, id);
      var details = document.createElement('span'); details.className = 'score-details';
      var value = document.createElement('strong'); value.className = 'score-value';
      value.textContent = score.count ? (score.sum / score.count).toFixed(1) + ' / 10' : '—';
      var votes = document.createElement('span'); votes.className = 'score-votes'; votes.textContent = score.count + ' vote' + (score.count === 1 ? '' : 's');
      details.appendChild(value); details.appendChild(votes);
      if (index === 0) row.classList.add('score-row-first');
      else if (index === 1) row.classList.add('score-row-second');
      else if (index === 2) row.classList.add('score-row-third');
      row.appendChild(rank); row.appendChild(avatar); row.appendChild(name); row.appendChild(details); scoreboardRows.appendChild(row);
    });
  }

  function startGameClock() {
    if (!isHost() || gameDurationMinutes <= 0 || gameEndsAt || gameEnded) return;
    gameEndsAt = Date.now() + gameDurationMinutes * 60000;
    broadcast({ type: 'GAME_START', hostId: hostId, gameEndsAt: gameEndsAt });
    renderGameClock();
  }

  function renderGameClock() {
    if (!gameEndsAt || gameEnded) { gameClock.classList.add('hidden'); if (gameTimerHandle) clearInterval(gameTimerHandle); gameTimerHandle = null; return; }
    gameClock.classList.remove('hidden');
    var remaining = Math.max(0, gameEndsAt - Date.now());
    gameClockTime.textContent = formatTimeMs(remaining);
    if (remaining <= 0 && isHost()) { hostEndGame(); return; }
    if (!gameTimerHandle) gameTimerHandle = setInterval(renderGameClock, 500);
  }

  function hostEndGame() {
    if (!isHost() || gameEnded) return;
    gameEnded = true; gameEndsAt = null;
    if (gameTimerHandle) clearInterval(gameTimerHandle); gameTimerHandle = null;
    gameClock.classList.add('hidden');
    phase = 'IDLE'; targetId = null; currentPrompt = null; currentRoundId = null;
    clearPickWait(); clearTaskTimer(); clearSpinTimer();
    broadcast({ type: 'GAME_END', hostId: hostId, playerScores: playerScores, roundVotes: roundVotes });
    showWheelView();
    openPanel = 'scores';
    updateHostControls();
    updateScoreUI();
    noticeEl.textContent = 'Game time is over. Final scoreboard is ready.';
  }

  function hostStartNewGame() {
    if (!isHost() || !gameEnded) return;
    playerScores = {}; roundVotes = {}; gameEnded = false; gameEndsAt = null;
    phase = 'IDLE'; targetId = null; currentPrompt = null; currentRoundId = null; played = [];
    openPanel = null;
    broadcast({ type: 'NEW_GAME', hostId: hostId, playerScores: playerScores, roundVotes: roundVotes, gameEnded: false });
    showWheelView(); updateHostControls();
  }

  function hostAcceptVote(voterId, roundId, rating) {
    if (!isHost() || !scoringEnabled || phase !== 'PROMPT' || !targetId || !roundId || roundId !== currentRoundId || voterId === targetId) return false;
    var n = Number(rating);
    if (!Number.isInteger(n) || n < 1 || n > 10) return false;
    if (!roundVotes[roundId]) roundVotes[roundId] = {};
    if (roundVotes[roundId][voterId] !== undefined) return false;
    roundVotes[roundId][voterId] = n;
    if (!playerScores[targetId]) playerScores[targetId] = { sum: 0, count: 0 };
    playerScores[targetId].sum += n; playerScores[targetId].count += 1;
    broadcast({ type: 'SCORES', hostId: hostId, playerScores: playerScores, roundVotes: roundVotes, roundId: roundId });
    applyScores(playerScores, roundVotes);
    return true;
  }

  function applyScores(scores, votes) {
    if (scores && typeof scores === 'object') playerScores = scores;
    if (votes && typeof votes === 'object') roundVotes = votes;
    updateScoreUI();
  }

  function submitRating() {
    if (!scoringEnabled || !me || !currentRoundId || !targetId || isTarget() || selectedRating < 1) return;
    if (roundVotes[currentRoundId] && roundVotes[currentRoundId][me.id] !== undefined) return;
    if (isHost()) {
      var ok = hostAcceptVote(me.id, currentRoundId, selectedRating);
      ratingStatus.textContent = ok ? 'Your rating was submitted.' : 'Your rating could not be submitted.';
    } else {
      broadcast({ type: 'VOTE', roundId: currentRoundId, rating: selectedRating });
      ratingStatus.textContent = 'Rating submitted.';
      submitRatingBtn.disabled = true;
    }
  }

  function resetRating() {
    selectedRating = 0;
    Array.prototype.forEach.call(ratingChoices.children, function (el) { el.classList.remove('selected'); });
  }

  function buildRatingChoices() {
    ratingChoices.textContent = '';
    for (var i = 1; i <= 10; i++) {
      (function (value) {
        var b = document.createElement('button'); b.type = 'button'; b.className = 'rating-choice'; b.textContent = String(value);
        b.addEventListener('click', function () {
          selectedRating = value;
          Array.prototype.forEach.call(ratingChoices.children, function (el) { el.classList.toggle('selected', Number(el.textContent) === value); });
          updateScoreUI();
        });
        ratingChoices.appendChild(b);
      })(i);
    }
  }

  function claimWins(candId, candTs, curId, curTs) {
    if (!curId) return true;
    var cTs = typeof candTs === 'number' ? candTs : Number.MAX_SAFE_INTEGER;
    var eTs = typeof curTs === 'number' ? curTs : Number.MAX_SAFE_INTEGER;
    if (cTs !== eTs) return cTs < eTs;
    return candId < curId;
  }

  // Live count for the current performance: everyone except the player being rated can vote.
  function voteTally() {
    if (!scoringEnabled || gameEnded || phase !== 'PROMPT' || !currentRoundId || !targetId) return null;
    var voters = order.filter(function (id) { return id !== targetId; });
    if (!voters.length) return null;
    var votes = roundVotes[currentRoundId] || {};
    var done = voters.filter(function (id) { return votes[id] !== undefined; }).length;
    return { done: done, total: voters.length, all: done === voters.length };
  }

  function updateNotice() {
    if (!ready) return;
    var tally = voteTally();
    noticeEl.classList.toggle('voting', !!tally);
    noticeEl.classList.toggle('all-voted', !!(tally && tally.all));
    noticeEl.classList.toggle('blink', !!(tally && tally.all && isHost()));
    if (tally) {
      var text = !tally.all ? 'Votes: ' + tally.done + ' of ' + tally.total + ' players'
        : 'All ' + tally.total + ' vote' + (tally.total === 1 ? '' : 's') + ' in! ' +
          (isHost() ? 'Tap "Next Round".' : 'Waiting for the host.');
      if (noticeEl.textContent !== text) noticeEl.textContent = text;
    } else if (!hostId) {
      noticeEl.textContent = 'Click START to become the host and spin the wheel.';
    } else if (isHost()) {
      noticeEl.textContent = order.length < 2 ? 'Need at least 2 people in the room to spin.' : '';
    } else {
      showHostNotice();
    }
  }

  function showHostNotice() {
    var current = noticeEl.querySelector('.host-name');
    if (current && current.dataset.id === hostId) return; // keep the loaded name frame
    noticeEl.textContent = 'Host: ';
    var name = document.createElement('span');
    name.className = 'host-name';
    name.dataset.id = hostId;
    name.appendChild(makeFrame(nameFrameUrl(hostId, 100), 100, 18));
    noticeEl.appendChild(name);
    noticeEl.appendChild(document.createTextNode(' can spin the wheel.'));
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
    var eligible = order.length >= 2 && phase === 'IDLE' && !gameEnded;
    hub.classList.toggle('ready', canClaim || (isHost() && eligible));
    hub.textContent = '';
    if (!hostId) {
      hub.appendChild(document.createTextNode('START'));
    } else if (isHost()) {
      if (order.length < 2) {
        hub.appendChild(document.createTextNode('NEED 2+'));
      } else if (phase !== 'IDLE') {
        hub.appendChild(document.createTextNode(phase === 'SPINNING' ? '...' : 'WAIT'));
      } else if (gameEnded) {
        hub.appendChild(document.createTextNode('ENDED'));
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
    updateHostControls();
    updateNotice();
  }

  function clearPickWait() {
    if (pickWaitHandle) { clearTimeout(pickWaitHandle); pickWaitHandle = null; }
    pickWaitEndAt = null;
    if (skipBtn) skipBtn.classList.add('hidden');
    if (pickWaitEl) pickWaitEl.classList.add('hidden');
  }

  function startPickWait() {
    clearPickWait();
    if (!isHost()) return;
    pickWaitEndAt = Date.now() + PICK_WAIT_MS;
    pickWaitEl.textContent = 'Skip available in 30 seconds';
    pickWaitEl.classList.remove('hidden');
    skipBtn.classList.add('hidden');
    pickWaitHandle = setTimeout(function () {
      pickWaitHandle = null;
      if (isHost() && phase === 'PICKED' && pickWaitEndAt && Date.now() >= pickWaitEndAt) {
        pickWaitEl.textContent = 'Player has not responded.';
        skipBtn.classList.remove('hidden');
      }
    }, PICK_WAIT_MS);
  }

  function requiredCategory(id) {
    if (!streakRuleEnabled) return null;
    var streak = choiceStreaks[id];
    return streak && streak.count >= 3 ? (streak.category === 'TRUTH' ? 'DARE' : 'TRUTH') : null;
  }

  function updateChoiceButtons() {
    var forced = requiredCategory(targetId);
    var eligible = isTarget() && phase === 'PICKED';
    truthBtn.disabled = !eligible || forced === 'DARE';
    dareBtn.disabled = !eligible || forced === 'TRUTH';
    if (forced) pickedCaption.textContent = eligible
      ? 'You chose ' + (forced === 'DARE' ? 'Truth' : 'Dare') + ' three times in a row. This turn: ' + forced + '.'
      : 'This player must choose ' + forced + '.';
  }

  function hostRecordChoice(id, category) {
    if (!isHost() || !id || (category !== 'TRUTH' && category !== 'DARE')) return;
    var old = choiceStreaks[id];
    choiceStreaks[id] = { category: category, count: old && old.category === category ? Math.min(3, old.count + 1) : 1 };
    broadcast({ type: 'CHOICE_STATS', hostId: hostId, choiceStreaks: choiceStreaks });
    updateChoiceButtons();
  }

  function hostSkipPicked() {
    if (!isHost() || phase !== 'PICKED' || !pickWaitEndAt || Date.now() < pickWaitEndAt) return;
    clearPickWait();
    phase = 'IDLE'; targetId = null; currentPrompt = null;
    broadcast({ type: 'ROSTER', hostId: hostId, hostClaimTs: hostClaimTs, order: order, played: played,
      phase: phase, targetId: null, randomQuestions: randomQuestions, streakRuleEnabled: streakRuleEnabled,
      choiceStreaks: choiceStreaks, timerMinutes: timerMinutes });
    showWheelView();
  }

  // ---- Host game logic ----
  function applyHostClaim(newHostId, ts) {
    var changed = hostId !== newHostId;
    hostId = newHostId;
    hostClaimTs = typeof ts === 'number' ? ts : null;
    if (changed) {
      setRoomQuestions(null);
      nextBtn.disabled = !isHost();
    nextBtn.classList.toggle('hidden', !isHost());
      syncRosterUI();
    }
  }

  // Free4Talk marks the participant who opened the app with role "OWNER".
  function ownerId() {
    if (me && me.role === 'OWNER') return me.id;
    for (var i = 0; i < participants.length; i++) if (participants[i].role === 'OWNER') return participants[i].id;
    return null;
  }

  // The owner is the host automatically. Claim time 0 beats any START-button claim.
  function adoptOwner() {
    var owner = ownerId();
    if (!ready || !me || !owner || hostId === owner) return;
    if (owner === me.id) { becomeHost(0); return; }
    applyHostClaim(owner, 0);
  }

  // Fallback only: START is offered when no owner is in the room (e.g. the owner left).
  function claimHost() {
    if (!ready || !me || hostId || ownerId()) return;
    becomeHost(Date.now());
  }

  function becomeHost(ts) {
    var payload = { type: 'CLAIM_HOST', hostId: me.id, ts: ts };
    hostId = me.id;
    hostClaimTs = ts;
    nextBtn.disabled = false;
    openPanel = 'settings';
    setRoomQuestions(myQuestions);
    broadcast(payload);
    hostMaybeAutosendRoster();
    hostBroadcastQuestions();
  }

  function hostBroadcastSettings() {
    if (!isHost()) return;
    broadcast({
      type: 'SETTINGS',
      hostId: hostId,
      hostClaimTs: hostClaimTs,
      randomQuestions: randomQuestions,
      timerMinutes: timerMinutes,
      streakRuleEnabled: streakRuleEnabled,
      choiceStreaks: choiceStreaks,
      scoringEnabled: scoringEnabled,
      gameDurationMinutes: gameDurationMinutes,
      gameEndsAt: gameEndsAt,
      gameEnded: gameEnded
    });
  }

  function hostMaybeAutosendRoster() {
    if (!isHost()) return;
    order = currentOrder();
    played = played.filter(function (id) { return order.indexOf(id) !== -1; });
    broadcast({
      type: 'ROSTER',
      hostId: hostId,
      hostClaimTs: hostClaimTs,
      order: order,
      played: played,
      phase: phase,
      targetId: targetId,
      randomQuestions: randomQuestions,
      timerMinutes: timerMinutes,
      streakRuleEnabled: streakRuleEnabled,
      choiceStreaks: choiceStreaks, scoringEnabled: scoringEnabled, gameDurationMinutes: gameDurationMinutes
    });
    syncRosterUI();
  }

  function hostSpin() {
    if (!isHost() || phase !== 'IDLE' || gameEnded) return;
    // Always rebuild the wheel from who is in the room right now, not a cached list,
    // so anyone who left since the last spin is dropped and anyone new is included.
    order = currentOrder();
    played = played.filter(function (id) { return order.indexOf(id) !== -1; });
    if (order.length < 2) { syncRosterUI(); return; }
    var eligible = order.filter(function (id) { return played.indexOf(id) === -1; });
    if (!eligible.length) { played = []; eligible = order.slice(); }
    var winner = eligible[Math.floor(Math.random() * eligible.length)];
    played.push(winner);

    var n = order.length, idx = order.indexOf(winner), segDeg = 360 / n;
    var segCenter = idx * segDeg + segDeg / 2;
    var jitter = (Math.random() * 0.6 - 0.3) * segDeg;
    var landingAngle = (360 - segCenter + jitter + 360) % 360;

    if (gameEnded) return;
    startGameClock();
    currentRoundId = String(Date.now()) + '-' + String(Math.floor(Math.random() * 1000000));
    var payload = {
      type: 'SPIN',
      hostId: hostId,
      order: order,
      played: played,
      targetId: winner,
      landingAngle: landingAngle,
      durationMs: SPIN_MS,
      randomQuestions: randomQuestions,
      timerMinutes: timerMinutes,
      streakRuleEnabled: streakRuleEnabled,
      choiceStreaks: choiceStreaks, scoringEnabled: scoringEnabled, gameDurationMinutes: gameDurationMinutes,
      roundId: currentRoundId
    };
    broadcast(payload);
    applySpin(payload);
  }

  function hostNextRound() {
    if (!isHost() || phase !== 'PROMPT') return;
    if (scoringEnabled && !hostHasRatedCurrentRound()) {
      ratingStatus.textContent = 'Please submit your rating before starting the next round.';
      updateScoreUI();
      return;
    }
    phase = 'IDLE'; targetId = null; currentPrompt = null; currentRoundId = null; resetRating();
    clearTaskTimer();
    broadcast({
      type: 'ROSTER',
      hostId: hostId,
      hostClaimTs: hostClaimTs,
      order: order,
      played: played,
      phase: phase,
      targetId: targetId,
      randomQuestions: randomQuestions,
      timerMinutes: timerMinutes,
      streakRuleEnabled: streakRuleEnabled,
      choiceStreaks: choiceStreaks, scoringEnabled: scoringEnabled, gameDurationMinutes: gameDurationMinutes
    });
    showWheelView();
  }

  // ---- Shared state application (host + guests run the same code) ----
  function showWheelView() {
    clearPickWait();
    clearSpinTimer();
    clearTaskTimer();
    wheelView.classList.remove('hidden');
    pickedView.classList.add('hidden');
    promptView.classList.add('hidden');
    syncRosterUI();
    if (gameEnded && scoringEnabled && !openPanel) { openPanel = 'scores'; updateScoreUI(); }
  }

  function applySpin(payload) {
    clearTaskTimer();
    applySettings(payload);
    order = payload.order; played = payload.played; targetId = payload.targetId; currentPrompt = null;
    currentRoundId = payload.roundId || currentRoundId; resetRating();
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
    clearTaskTimer();
    wheelView.classList.add('hidden');
    pickedView.classList.remove('hidden');
    promptView.classList.add('hidden');
    fillAvatarSlot(pickedAvSlot, targetId, 40);
    fillNameSlot(pickedNmSlot, targetId);
    pickedCaption.textContent = isTarget() ? 'Choose your fate!' : 'is choosing truth or dare...';
    updateChoiceButtons();
    if (isHost()) startPickWait();
    updateHostControls();
    updateNotice();
  }

  function landOnTarget() {
    phase = 'PICKED';
    beep();
    showPickedView();
  }

  function chooseCategory(cat) {
    if (!isTarget() || phase !== 'PICKED') return;
    var forced = requiredCategory(targetId);
    if (forced && cat !== forced) return;
    var bank = questionPool(cat);
    var text = bank.length ? bank[Math.floor(Math.random() * bank.length)] : '';
    var payload = { type: 'PROMPT', category: cat, text: text, targetId: targetId, roundId: currentRoundId };
    if (isHost()) hostRecordChoice(targetId, cat);
    broadcast(payload);
    applyPrompt(payload);
  }

  function applyPrompt(payload) {
    clearPickWait();
    clearSpinTimer();
    phase = 'PROMPT'; targetId = payload.targetId;
    if (payload.roundId) currentRoundId = payload.roundId;
    resetRating();
    // The chooser already applied the question switches when picking the text.
    var showText = typeof payload.text === 'string' && payload.text.trim().length > 0 ? payload.text : '';
    currentPrompt = { category: payload.category, text: showText };
    wheelView.classList.add('hidden');
    pickedView.classList.add('hidden');
    promptView.classList.remove('hidden');
    fillAvatarSlot(promptAvSlot, targetId, 32);
    fillNameSlot(promptNmSlot, targetId);
    promptBadge.textContent = payload.category;
    promptBadge.className = payload.category;
    promptText.textContent = showText;
    nextBtn.disabled = !isHost();
    nextBtn.classList.toggle('hidden', !isHost());
    ratingStatus.textContent = '';
    if (typeof payload.timerDurationMs === 'number' && payload.timerDurationMs > 0) {
      startTaskTimer(payload.timerDurationMs, payload.timerRemainingMs);
    } else {
      var durMs = timerMinutes * 60 * 1000;
      startTaskTimer(durMs, durMs);
    }
    updateScoreUI();
    updateNotice();
  }

  function stateSnapshot() {
    var snap = {
      type: 'STATE',
      hostId: hostId,
      hostClaimTs: hostClaimTs,
      order: order,
      played: played,
      phase: phase,
      targetId: targetId,
      randomQuestions: randomQuestions,
      timerMinutes: timerMinutes,
      streakRuleEnabled: streakRuleEnabled,
      choiceStreaks: choiceStreaks, scoringEnabled: scoringEnabled, gameDurationMinutes: gameDurationMinutes,
      gameEndsAt: gameEndsAt, gameEnded: gameEnded, currentRoundId: currentRoundId,
      playerScores: playerScores, roundVotes: roundVotes,
      customQuestions: roomQuestions, customEnabled: customEnabled
    };
    if (phase === 'PROMPT' && currentPrompt) snap.prompt = currentPrompt;
    if (phase === 'PROMPT' && taskTimerDurationMs > 0 && taskTimerEndAt !== null) {
      snap.timerDurationMs = taskTimerDurationMs;
      snap.timerRemainingMs = Math.max(0, taskTimerEndAt - Date.now());
    }
    return snap;
  }

  function applyState(s) {
    if (typeof s.hostId === 'string' && s.hostId) {
      hostId = s.hostId;
      hostClaimTs = typeof s.hostClaimTs === 'number' ? s.hostClaimTs : null;
    }
    applySettings(s);
    setRoomQuestions(s.customQuestions, s.customEnabled);
    order = Array.isArray(s.order) ? s.order : [];
    played = Array.isArray(s.played) ? s.played : [];
    phase = s.phase || 'IDLE';
    targetId = s.targetId || null;
    currentPrompt = s.prompt || null;
    currentRoundId = s.currentRoundId || null;
    gameEndsAt = typeof s.gameEndsAt === 'number' ? s.gameEndsAt : null;
    gameEnded = !!s.gameEnded;
    applyScores(s.playerScores || {}, s.roundVotes || {});
    if (gameEndsAt && !gameEnded) renderGameClock(); else renderGameClock();
    if (phase === 'IDLE') showWheelView();
    else if (phase === 'PICKED' && targetId) showPickedView();
    else if (phase === 'PROMPT' && targetId && currentPrompt) {
      applyPrompt({
        targetId: targetId,
        category: currentPrompt.category,
        text: currentPrompt.text,
        roundId: currentRoundId,
        timerDurationMs: s.timerDurationMs,
        timerRemainingMs: s.timerRemainingMs
      });
    } else if (phase === 'PROMPT') {
      wheelView.classList.add('hidden'); pickedView.classList.add('hidden'); promptView.classList.remove('hidden');
      nextBtn.disabled = !isHost();
    nextBtn.classList.toggle('hidden', !isHost());
      if (typeof s.timerDurationMs === 'number' && s.timerDurationMs > 0) {
        startTaskTimer(s.timerDurationMs, s.timerRemainingMs);
      } else {
        clearTaskTimer();
      }
      updateNotice();
    } else { showWheelView(); } // safe fallback for a mid-spin join or incomplete snapshot
  }

  // ---- Message handling ----
  function onPeer(from, data) {
    if (!ready || typeof from !== 'string' || !data || typeof data !== 'object') return;
    switch (data.type) {
      case 'CLAIM_HOST':
        if (data.hostId === from) {
          if (claimWins(data.hostId, data.ts, hostId, hostClaimTs)) {
            applyHostClaim(data.hostId, data.ts);
          } else if (isHost()) {
            sendTo([from], stateSnapshot());
          }
        }
        break;
      case 'SETTINGS':
        if (hostId && from === hostId) {
          applySettings(data);
        }
        break;
      case 'ROSTER':
        var rosterHostChanged = false;
        if (data.hostId === from && (!hostId || claimWins(data.hostId, data.hostClaimTs, hostId, hostClaimTs))) {
          rosterHostChanged = hostId !== data.hostId;
          if (rosterHostChanged) setRoomQuestions(null);
          hostId = data.hostId;
          hostClaimTs = typeof data.hostClaimTs === 'number' ? data.hostClaimTs : hostClaimTs;
        }
        if (hostId && from === hostId) {
          applySettings(data);
          order = Array.isArray(data.order) ? data.order : order;
          played = Array.isArray(data.played) ? data.played : played;
          phase = data.phase || phase;
          targetId = data.targetId || null;
          if (phase === 'IDLE') { currentPrompt = null; showWheelView(); }
          else if (rosterHostChanged) { nextBtn.disabled = !isHost();
    nextBtn.classList.toggle('hidden', !isHost()); updateHostControls(); renderLegend(); updateNotice(); }
        }
        break;
      case 'CUSTOM_QUESTIONS':
        if (hostId && from === hostId && data.hostId === hostId) setRoomQuestions(data.customQuestions, data.customEnabled);
        break;
      case 'SPIN':
        if (hostId && from === hostId) applySpin(data);
        break;
      case 'PROMPT':
        if (data.targetId === from && (phase === 'PICKED' || phase === 'SPINNING') && (!targetId || targetId === from)) {
          if (isHost()) {
            var forcedChoice = requiredCategory(data.targetId);
            if (forcedChoice && data.category !== forcedChoice) break;
            hostRecordChoice(data.targetId, data.category);
          }
          applyPrompt(data);
        }
        break;
      case 'CHOICE_STATS':
        if (hostId && from === hostId && data.hostId === hostId && data.choiceStreaks) {
          choiceStreaks = data.choiceStreaks;
          updateChoiceButtons();
        }
        break;
      case 'VOTE':
        if (isHost()) hostAcceptVote(from, data.roundId, data.rating);
        break;
      case 'SCORES':
        if (hostId && from === hostId && data.hostId === hostId) applyScores(data.playerScores, data.roundVotes);
        break;
      case 'GAME_START':
        if (hostId && from === hostId && typeof data.gameEndsAt === 'number') { gameEndsAt = data.gameEndsAt; gameEnded = false; renderGameClock(); }
        break;
      case 'GAME_END':
        if (hostId && from === hostId) {
          gameEnded = true; gameEndsAt = null; phase = 'IDLE'; targetId = null; currentPrompt = null; currentRoundId = null;
          if (gameTimerHandle) clearInterval(gameTimerHandle); gameTimerHandle = null; gameClock.classList.add('hidden');
          applyScores(data.playerScores, data.roundVotes); clearTaskTimer(); clearPickWait();
          openPanel = scoringEnabled ? 'scores' : null; showWheelView(); updateHostControls(); updateScoreUI();
          noticeEl.textContent = 'Game time is over. Final scoreboard is ready.';
        }
        break;
      case 'NEW_GAME':
        if (hostId && from === hostId) {
          gameEnded = false; gameEndsAt = null; playerScores = {}; roundVotes = {}; currentRoundId = null; played = []; phase = 'IDLE'; targetId = null; currentPrompt = null; openPanel = null;
          if (gameTimerHandle) clearInterval(gameTimerHandle); gameTimerHandle = null; gameClock.classList.add('hidden');
          showWheelView(); updateHostControls();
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
    adoptOwner();
    var nextOrder = currentOrder();
    var rosterChanged = !sameArray(order, nextOrder);

    if (ready && hostId && nextOrder.indexOf(hostId) === -1) {
      hostId = null;
      hostClaimTs = null;
      setRoomQuestions(null);
      phase = 'IDLE';
      targetId = null;
      currentPrompt = null;
      clearTaskTimer();
      showWheelView();
    } else if (ready && isHost()) {
      var fresh = participants.map(function (p) { return p.id; }).filter(function (id) { return id !== me.id && !knownIds[id]; });
      if ((phase === 'PICKED' || phase === 'PROMPT') && targetId && nextOrder.indexOf(targetId) === -1) {
        phase = 'IDLE'; targetId = null; currentPrompt = null;
        clearTaskTimer();
        order = nextOrder;
        played = played.filter(function (id) { return order.indexOf(id) !== -1; });
        broadcast({
          type: 'ROSTER',
          hostId: hostId,
          hostClaimTs: hostClaimTs,
          order: order,
          played: played,
          phase: phase,
          targetId: targetId,
          randomQuestions: randomQuestions,
          timerMinutes: timerMinutes,
      streakRuleEnabled: streakRuleEnabled,
      choiceStreaks: choiceStreaks
        });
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
    participants.forEach(function (p) { knownIds[p.id] = true; });

    syncRosterUI();
    adoptOwner();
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

  function beepTimeUp() {
    if (displayMode === 'MINIMIZED') return;
    try {
      if (!audioCtx) audioCtx = new (window.AudioContext || window.webkitAudioContext)();
      if (audioCtx.state === 'suspended' && audioCtx.resume) audioCtx.resume();
      var now = audioCtx.currentTime;
      [880, 660].forEach(function (freq, idx) {
        var o = audioCtx.createOscillator(), g = audioCtx.createGain();
        o.type = 'sine'; o.frequency.value = freq;
        g.gain.value = 0.08;
        o.connect(g); g.connect(audioCtx.destination);
        var start = now + idx * 0.22;
        o.start(start); o.stop(start + 0.18);
      });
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
          if (ready) { adoptOwner(); syncRosterUI(); }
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
  randomQToggle.addEventListener('change', function () {
    if (!isHost()) { randomQToggle.checked = randomQuestions; return; }
    randomQuestions = !!randomQToggle.checked;
    hostBroadcastSettings();
    renderPanels();
  });
  $('streakRuleToggle').addEventListener('change', function () {
    if (!isHost()) { $('streakRuleToggle').checked = streakRuleEnabled; return; }
    streakRuleEnabled = !!$('streakRuleToggle').checked;
    hostBroadcastSettings();
    updateChoiceButtons();
  });
  skipBtn.addEventListener('click', hostSkipPicked);
  scoringToggle.addEventListener('change', function () {
    if (!isHost()) { scoringToggle.checked = scoringEnabled; return; }
    scoringEnabled = !!scoringToggle.checked; hostBroadcastSettings(); updateScoreUI();
  });
  gameTimerToggle.addEventListener('change', function () {
    if (!isHost()) { gameTimerToggle.checked = gameDurationMinutes > 0; return; }
    gameDurationMinutes = gameTimerToggle.checked ? (lastGameDurationMinutes || 30) : 0;
    if (!gameDurationMinutes) { gameEndsAt = null; if (gameTimerHandle) clearInterval(gameTimerHandle); gameTimerHandle = null; }
    updateHostControls(); hostBroadcastSettings(); renderGameClock();
  });
  gameMinutesInput.addEventListener('change', function () {
    var n = clampGameMinutes(gameMinutesInput.value); if (n <= 0) n = lastGameDurationMinutes || 30;
    gameMinutesInput.value = String(n); if (!isHost()) return;
    lastGameDurationMinutes = n;
    if (gameDurationMinutes > 0) gameDurationMinutes = n;
    if (gameEndsAt && gameDurationMinutes > 0) gameEndsAt = Date.now() + n * 60000;
    hostBroadcastSettings(); updateHostControls(); renderGameClock();
  });
  scoreboardToggle.addEventListener('click', function () { if (scoringEnabled) togglePanel('scores'); });
  settingsToggle.addEventListener('click', function () { if (isHost()) togglePanel('settings'); });
  customToggle.addEventListener('click', function () { if (isHost()) togglePanel('custom'); });
  [[customTruthTab, 'TRUTH'], [customDareTab, 'DARE']].forEach(function (tab) {
    tab[0].addEventListener('click', function () { customCategory = tab[1]; setCustomStatus(''); renderCustomQuestions(); });
  });
  $('customEnabledToggle').addEventListener('change', function () {
    if (!isHost()) { renderCustomMode(); return; }
    customEnabled = !!$('customEnabledToggle').checked;
    renderCustomMode();
    hostBroadcastQuestions();
  });
  customForm.addEventListener('submit', function (e) { e.preventDefault(); addCustomQuestion(); });
  customInput.addEventListener('keydown', function (e) {
    if (e.key === 'Enter' && !e.shiftKey && !e.isComposing) { e.preventDefault(); addCustomQuestion(); }
  });
  submitRatingBtn.addEventListener('click', submitRating);
  newGameBtn.addEventListener('click', hostStartNewGame);
  buildRatingChoices();
  timerToggle.addEventListener('change', function () {
    if (!isHost()) { timerToggle.checked = timerMinutes > 0; return; }
    if (timerToggle.checked) {
      timerMinutes = lastTimerMinutes > 0 ? lastTimerMinutes : DEFAULT_TIMER_MINUTES;
    } else {
      if (timerMinutes > 0) lastTimerMinutes = timerMinutes;
      timerMinutes = 0;
    }
    updateHostControls();
    hostBroadcastSettings();
  });
  timerMinutesInput.addEventListener('input', function () {
    if (!isHost()) { timerMinutesInput.value = String(timerMinutes || lastTimerMinutes); return; }
    var raw = timerMinutesInput.value.trim();
    var parsed = raw === '' ? NaN : parseInt(raw, 10);
    var clamped = isNaN(parsed) ? 0 : clampTimerMinutes(parsed);
    // The number field is only visible while the switch is on, so 0/blank here
    // just means "not a valid number yet" rather than turning the timer off.
    if (clamped > 0) {
      timerMinutes = clamped;
      lastTimerMinutes = clamped;
      hostBroadcastSettings();
    }
  });
  timerMinutesInput.addEventListener('change', function () {
    var clamped = clampTimerMinutes(timerMinutesInput.value);
    if (clamped <= 0) clamped = lastTimerMinutes > 0 ? lastTimerMinutes : DEFAULT_TIMER_MINUTES;
    timerMinutesInput.value = String(clamped);
    if (isHost()) {
      timerMinutes = clamped;
      lastTimerMinutes = clamped;
      hostBroadcastSettings();
    }
  });
  timerMinutesInput.addEventListener('blur', function () {
    timerMinutesInput.value = String(timerMinutes > 0 ? timerMinutes : lastTimerMinutes);
  });
  truthBtn.addEventListener('click', function () { chooseCategory('TRUTH'); });
  dareBtn.addEventListener('click', function () { chooseCategory('DARE'); });
  nextBtn.addEventListener('click', function () { if (ready) hostNextRound(); });

  // ---- Boot ----
  applyTheme(theme, false);
  renderCustomQuestions();
  updateHostControls();
  if (window.parent === window) {
    noticeEl.textContent = 'This app runs inside a Free4Talk room. Open it from the App Store.';
  } else {
    post({ cmd: 'READY' });
  }
})();
