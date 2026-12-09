'use strict';
/* ============================================================
   Cloud9 Aim Rush — game logic (vanilla JS, no dependencies)
   60-second aim/reaction mini game for event booths.

   Rules:
   - Blue targets: click to score. Smaller target = more points.
   - Combo: consecutive hits build a score multiplier (up to x5).
   - Red "trap" targets: clicking one costs points and breaks combo.
   - Clicking empty space breaks the combo.
   - Difficulty ramps: targets live shorter and spawn faster over time.
   ============================================================ */
(() => {
  // ---------------- Configuration ----------------
  const GAME_SECONDS = 60;
  const TRAP_PENALTY = 50;
  const LB_KEY = 'cloud9AimRushTop5';
  const MUTE_KEY = 'cloud9AimRushMuted';

  // Difficulty curves, interpolated by progress p in [0, 1].
  const lerp = (a, b, p) => a + (b - a) * p;
  const spawnIntervalAt = p => lerp(780, 360, p);   // ms between spawns
  const lifetimeAt      = p => lerp(1500, 620, p);  // ms a target stays up
  const maxTargetsAt    = p => (p < 0.25 ? 2 : p < 0.6 ? 3 : 4);
  const trapChanceAt    = (p, elapsed) => (elapsed < 8 ? 0 : 0.10 + p * 0.07);

  // Rank titles by final score (Valorant-flavoured).
  const RANKS = [
    [12500, 'RADIANT'], [10000, 'IMMORTAL'], [8000, 'DIAMOND'],
    [6000, 'PLATINUM'], [4500, 'GOLD'], [3000, 'SILVER'],
    [1500, 'BRONZE'], [0, 'ROOKIE'],
  ];
  const rankFor = score => RANKS.find(([min]) => score >= min)[1];

  // Combo -> multiplier: +0.5x every 8 combo, capped at x5.
  const multiplierFor = combo => Math.min(1 + Math.floor(combo / 8) * 0.5, 5);

  // ---------------- DOM ----------------
  const $ = id => document.getElementById(id);
  const screens = { start: $('screen-start'), game: $('screen-game'), end: $('screen-end') };
  const arena = $('arena');
  const hudScore = $('hud-score'), hudCombo = $('hud-combo'),
        hudMult = $('hud-mult'), hudTime = $('hud-time'),
        timeFill = $('timebar-fill');

  function showScreen(name) {
    Object.entries(screens).forEach(([k, el]) => el.classList.toggle('active', k === name));
  }

  // ---------------- Sound (WebAudio synth, no files) ----------------
  function loadMuted() {
    try { return localStorage.getItem(MUTE_KEY) === '1'; }
    catch { return false; }
  }

  const Sound = {
    ctx: null,
    muted: loadMuted(),
    ensure() {
      if (!this.ctx) {
        const AC = window.AudioContext || window.webkitAudioContext;
        if (AC) this.ctx = new AC();
      }
      if (this.ctx && this.ctx.state === 'suspended') this.ctx.resume();
    },
    tone(freq, dur = 0.08, type = 'square', vol = 0.12, delay = 0) {
      if (this.muted || !this.ctx) return;
      const t0 = this.ctx.currentTime + delay;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = type; osc.frequency.setValueAtTime(freq, t0);
      gain.gain.setValueAtTime(vol, t0);
      gain.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
      osc.connect(gain).connect(this.ctx.destination);
      osc.start(t0); osc.stop(t0 + dur + 0.02);
    },
    hit(combo) { this.tone(520 + Math.min(combo, 30) * 18, 0.07, 'square', 0.10); },
    miss()     { this.tone(160, 0.09, 'sawtooth', 0.05); },
    trap()     { this.tone(220, 0.16, 'sawtooth', 0.14); this.tone(147, 0.2, 'sawtooth', 0.12, 0.05); },
    tick()     { this.tone(880, 0.05, 'square', 0.08); },
    start()    { [440, 660, 880].forEach((f, i) => this.tone(f, 0.09, 'square', 0.1, i * 0.07)); },
    end()      { [880, 660, 990, 1320].forEach((f, i) => this.tone(f, 0.12, 'triangle', 0.12, i * 0.1)); },
  };

  // ---------------- Leaderboard (localStorage Top 5) ----------------
  function loadBoard() {
    try { return JSON.parse(localStorage.getItem(LB_KEY)) || []; }
    catch { return []; }
  }
  function renderBoard(listEl, highlightIdx = -1) {
    const board = loadBoard();
    listEl.innerHTML = '';
    if (!board.length) {
      const li = document.createElement('li');
      li.className = 'b-empty';
      li.textContent = 'No scores yet — be the first!';
      listEl.appendChild(li);
      return;
    }
    board.forEach((e, i) => {
      const li = document.createElement('li');
      if (i === highlightIdx) li.className = 'b-new';
      const name = document.createElement('span');
      name.className = 'b-name';
      name.textContent = `${i + 1}. ${e.name}`;
      const score = document.createElement('span');
      score.className = 'b-score';
      score.textContent = e.score.toLocaleString();
      li.append(name, score);
      listEl.appendChild(li);
    });
  }

  // ---------------- Game state ----------------
  let S = null; // active game state, null when not playing

  function newState() {
    return {
      score: 0, combo: 0, maxCombo: 0,
      hits: 0, shots: 0,
      startedAt: performance.now(),
      endsAt: performance.now() + GAME_SECONDS * 1000,
      spawnTimer: null, clockTimer: null,
      lastTickSecond: GAME_SECONDS,
      over: false,
    };
  }

  const progress = () =>
    Math.min(1, (performance.now() - S.startedAt) / (GAME_SECONDS * 1000));
  const aliveTargets = () => arena.querySelectorAll('.target:not(.hit)').length;

  // ---------------- Spawning ----------------
  function scheduleSpawn() {
    if (!S || S.over) return;
    S.spawnTimer = setTimeout(() => {
      spawnTarget();
      scheduleSpawn();
    }, spawnIntervalAt(progress()));
  }

  function spawnTarget() {
    if (!S || S.over || aliveTargets() >= maxTargetsAt(progress())) return;
    const p = progress();
    const elapsed = (performance.now() - S.startedAt) / 1000;
    const isTrap = Math.random() < trapChanceAt(p, elapsed);

    const size = Math.round(lerp(46, 100, Math.random())); // px diameter
    const rect = arena.getBoundingClientRect();
    const margin = 6;
    const x = margin + Math.random() * Math.max(1, rect.width - size - margin * 2);
    const y = margin + Math.random() * Math.max(1, rect.height - size - margin * 2);
    const lifetime = lifetimeAt(p) * (isTrap ? 0.85 : 1);

    const el = document.createElement('div');
    el.className = 'target' + (isTrap ? ' trap' : '');
    el.style.width = el.style.height = size + 'px';
    el.style.left = x + 'px';
    el.style.top = y + 'px';
    el.style.fontSize = size + 'px'; // scales the trap "x"
    el.style.animationDuration = `0.14s, ${lifetime}ms`;
    el.dataset.trap = isTrap ? '1' : '';
    el.dataset.size = size;

    // Expire quietly if never clicked (no combo penalty — booth friendly).
    const expiry = setTimeout(() => el.remove(), lifetime);
    el.addEventListener('pointerdown', ev => {
      clearTimeout(expiry);
      onTargetClicked(ev, el);
    });
    arena.appendChild(el);
  }

  // ---------------- Scoring ----------------
  function popup(x, y, text, bad = false) {
    const el = document.createElement('div');
    el.className = 'popup' + (bad ? ' bad' : '');
    el.textContent = text;
    el.style.left = x + 'px';
    el.style.top = y + 'px';
    arena.appendChild(el);
    setTimeout(() => el.remove(), 720);
  }

  function arenaPos(ev) {
    const r = arena.getBoundingClientRect();
    return { x: ev.clientX - r.left, y: ev.clientY - r.top };
  }

  function onTargetClicked(ev, el) {
    ev.stopPropagation();
    if (!S || S.over) return;
    S.shots++;
    const { x, y } = arenaPos(ev);
    const size = Number(el.dataset.size);

    if (el.dataset.trap) {
      // Trap: lose points, combo resets.
      S.score = Math.max(0, S.score - TRAP_PENALTY);
      S.combo = 0;
      popup(x, y, `-${TRAP_PENALTY}`, true);
      Sound.trap();
      el.remove();
    } else {
      S.hits++;
      S.combo++;
      S.maxCombo = Math.max(S.maxCombo, S.combo);
      const base = Math.round(170 - size * 1.1); // smaller target -> more points
      const gained = Math.round(base * multiplierFor(S.combo));
      S.score += gained;
      popup(x, y, `+${gained}`);
      Sound.hit(S.combo);
      el.classList.add('hit');
      setTimeout(() => el.remove(), 160);
    }
    updateHud();
  }

  // Clicking empty arena space: a miss — combo resets (no point loss).
  arena.addEventListener('pointerdown', ev => {
    if (!S || S.over || ev.target !== arena) return;
    S.shots++;
    if (S.combo > 0) {
      const { x, y } = arenaPos(ev);
      popup(x, y, 'MISS', true);
      Sound.miss();
    }
    S.combo = 0;
    updateHud();
  });

  function updateHud() {
    hudScore.textContent = S.score.toLocaleString();
    hudCombo.textContent = S.combo;
    hudMult.textContent = '×' + multiplierFor(S.combo).toFixed(1);
  }

  // ---------------- Clock ----------------
  function tickClock() {
    if (!S || S.over) return;
    const remainMs = S.endsAt - performance.now();
    const remain = Math.max(0, Math.ceil(remainMs / 1000));
    hudTime.textContent = remain;
    hudTime.classList.toggle('low', remain <= 5);
    timeFill.style.width = (remainMs / (GAME_SECONDS * 1000)) * 100 + '%';
    if (remain <= 5 && remain >= 1 && remain !== S.lastTickSecond) {
      S.lastTickSecond = remain;
      Sound.tick();
    }
    if (remainMs <= 0) endGame();
  }

  // ---------------- Game flow ----------------
  function startGame() {
    Sound.ensure();
    if (S) { clearTimeout(S.spawnTimer); clearInterval(S.clockTimer); }
    arena.querySelectorAll('.target, .popup').forEach(el => el.remove());
    S = newState();
    updateHud();
    hudTime.textContent = GAME_SECONDS;
    hudTime.classList.remove('low');
    timeFill.style.width = '100%';
    showScreen('game');
    Sound.start();
    // Opening burst so the arena is never empty at t=0.
    spawnTarget(); spawnTarget();
    scheduleSpawn();
    S.clockTimer = setInterval(tickClock, 100);
  }

  function endGame() {
    if (!S || S.over) return;
    S.over = true;
    clearTimeout(S.spawnTimer);
    clearInterval(S.clockTimer);
    Sound.end();

    const acc = S.shots ? Math.round((S.hits / S.shots) * 100) : 0;
    $('end-rank').textContent = rankFor(S.score);
    $('end-score').textContent = S.score.toLocaleString();
    $('stat-combo').textContent = S.maxCombo;
    $('stat-hits').textContent = S.hits;
    $('stat-acc').textContent = acc + '%';

    // Offer initials entry only if the score makes the Top 5.
    const board = loadBoard();
    const qualifies = S.score > 0 &&
      (board.length < 5 || S.score > board[board.length - 1].score);
    $('save-form').hidden = !qualifies;
    $('initials').value = '';
    renderBoard($('board-end'));
    showScreen('end');
    if (qualifies) $('initials').focus();
  }

  // ---------------- Events ----------------
  $('btn-start').addEventListener('click', startGame);
  $('btn-again').addEventListener('click', startGame);

  $('save-form').addEventListener('submit', ev => {
    ev.preventDefault();
    const name = ($('initials').value.trim() || 'ACE').toUpperCase().slice(0, 3);
    const board = loadBoard();
    board.push({ name, score: S.score, combo: S.maxCombo, date: new Date().toISOString() });
    board.sort((a, b) => b.score - a.score);
    const top = board.slice(0, 5);
    try { localStorage.setItem(LB_KEY, JSON.stringify(top)); } catch { /* storage unavailable */ }
    const idx = top.findIndex(e => e.score === S.score && e.name === name);
    $('save-form').hidden = true;
    renderBoard($('board-end'), idx);
  });

  const muteBtn = $('btn-mute');
  const syncMuteIcon = () => { muteBtn.textContent = Sound.muted ? '🔇' : '🔊'; };
  muteBtn.addEventListener('click', ev => {
    ev.stopPropagation();
    Sound.muted = !Sound.muted;
    try { localStorage.setItem(MUTE_KEY, Sound.muted ? '1' : '0'); } catch { /* ignore */ }
    syncMuteIcon();
  });
  syncMuteIcon();

  // Space starts / restarts from the start & end screens.
  document.addEventListener('keydown', ev => {
    if (ev.code !== 'Space') return;
    if (screens.game.classList.contains('active')) return;
    if (document.activeElement === $('initials')) return;
    ev.preventDefault();
    startGame();
  });

  // Initial paint.
  renderBoard($('board-start'));
})();
