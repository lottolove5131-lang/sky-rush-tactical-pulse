(() => {
  const canvas = document.getElementById('gameCanvas');
  const ctx = canvas.getContext('2d');
  const W = canvas.width;
  const H = canvas.height;

  const ui = {
    score: document.getElementById('scoreVal'),
    phase: document.getElementById('phaseVal'),
    combo: document.getElementById('comboVal'),
    react: document.getElementById('reactVal'),
    time: document.getElementById('timeVal'),
    startOverlay: document.getElementById('startOverlay'),
    resultOverlay: document.getElementById('resultOverlay'),
    startBtn: document.getElementById('startBtn'),
    replayBtn: document.getElementById('replayBtn'),
    saveScoreBtn: document.getElementById('saveScoreBtn'),
    initialsInput: document.getElementById('initialsInput'),
    tierBadge: document.getElementById('tierBadge'),
    finalScoreText: document.getElementById('finalScoreText'),
    finalAcc: document.getElementById('finalAcc'),
    finalCombo: document.getElementById('finalCombo'),
    finalReact: document.getElementById('finalReact'),
    leaderboardList: document.getElementById('leaderboardList'),
    resetBoardBtn: document.getElementById('resetBoardBtn'),
    soundBtn: document.getElementById('soundBtn'),
    spectatorBtn: document.getElementById('spectatorBtn'),
    attractBtn: document.getElementById('attractBtn'),
    modeState: document.getElementById('modeState'),
    hitMissVal: document.getElementById('hitMissVal'),
    smiteVal: document.getElementById('smiteVal'),
    streakVal: document.getElementById('streakVal'),
    feverBar: document.getElementById('feverBar')
  };

  const STORAGE_KEY = 'c9_skyrush_board_v1';
  const DEFAULT_BOARD = [
    { tag: 'BLB', score: 6850, acc: 94 },
    { tag: 'ZVN', score: 6120, acc: 91 },
    { tag: 'OXY', score: 5490, acc: 89 },
    { tag: 'JTB', score: 4820, acc: 86 },
    { tag: 'C9F', score: 4150, acc: 82 }
  ];

  let audioCtx = null;
  let sfxEnabled = true;

  function beep(freq, dur, type = 'triangle', vol = 0.14) {
    if (!sfxEnabled) return;
    try {
      if (!audioCtx) audioCtx = new (window.AudioContext || window.webkitAudioContext)();
      const osc = audioCtx.createOscillator();
      const gain = audioCtx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, audioCtx.currentTime);
      gain.gain.setValueAtTime(vol, audioCtx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + dur);
      osc.connect(gain);
      gain.connect(audioCtx.destination);
      osc.start();
      osc.stop(audioCtx.currentTime + dur);
    } catch {}
  }

  function loadBoard() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed) && parsed.length) return parsed;
      }
    } catch {}
    return [...DEFAULT_BOARD];
  }

  function saveBoard(entries) {
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(entries.slice(0, 8))); } catch {}
  }

  function renderBoard() {
    const entries = loadBoard().sort((a, b) => b.score - a.score).slice(0, 8);
    ui.leaderboardList.innerHTML = entries.map((e, i) =>
      `<li class="${i === 0 ? 'top1' : ''}"><span class="lb-rank">#${i + 1}</span><span class="lb-tag">${e.tag}</span><span class="lb-score">${e.score.toLocaleString()}</span></li>`
    ).join('');
  }

  const state = {
    mode: 'idle',
    timeLeft: 45,
    score: 0,
    combo: 1,
    maxCombo: 1,
    streak: 0,
    peakStreak: 0,
    hits: 0,
    misses: 0,
    smiteSteals: 0,
    reactions: [],
    targets: [],
    particles: [],
    floaters: [],
    spawnTimer: 0,
    smite: { active: false, hp: 2600, maxHp: 2600, threshold: 900, speed: 680, name: 'BARON NASHOR', cooldown: 0 },
    idleSince: performance.now(),
    botCooldown: 0,
    savedThisRound: false,
    lastFrame: performance.now()
  };

  function currentPhase() {
    if (state.timeLeft > 30) return 1;
    if (state.timeLeft > 15) return 2;
    return 3;
  }

  function phaseLabel(p) {
    if (p === 1) return '01 FLICK PULSE';
    if (p === 2) return '02 SMITE LOCK';
    return '03 OVERDRIVE 2X';
  }

  function spawnParticles(x, y, color, count = 16) {
    for (let i = 0; i < count; i++) {
      const ang = (Math.PI * 2 * i) / count + Math.random() * 0.4;
      const spd = 90 + Math.random() * 210;
      state.particles.push({
        x, y,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd,
        life: 0.45 + Math.random() * 0.25,
        maxLife: 0.7,
        size: 3 + Math.random() * 4,
        color
      });
    }
  }

  function addFloater(x, y, text, color) {
    state.floaters.push({ x, y, text, color, life: 0.85, maxLife: 0.85 });
  }

  function spawnTarget(phase) {
    const pad = 76;
    const x = pad + Math.random() * (W - pad * 2);
    const y = pad + 40 + Math.random() * (H - pad * 2 - 40);
    const r = Math.random();
    let kind = 'cyan';
    if (r > 0.82) kind = 'gold';
    else if (r < (phase === 3 ? 0.24 : 0.18)) kind = 'decoy';
    const radius = kind === 'gold' ? 28 : kind === 'decoy' ? 32 : 36;
    const ttl = phase === 3 ? 1.25 : kind === 'gold' ? 1.35 : 1.75;
    state.targets.push({
      x, y, radius, kind,
      born: performance.now(),
      ttl,
      age: 0,
      vx: phase === 3 ? (Math.random() - 0.5) * 110 : 0,
      vy: phase === 3 ? (Math.random() - 0.5) * 90 : 0
    });
  }

  function resetSmiteEncounter() {
    const bosses = [
      { name: 'BARON NASHOR', maxHp: 2800, threshold: 900, speed: 760 },
      { name: 'ELDER DRAGON', maxHp: 2400, threshold: 780, speed: 840 },
      { name: 'RIFT HERALD', maxHp: 2200, threshold: 720, speed: 700 }
    ];
    const pick = bosses[Math.floor(Math.random() * bosses.length)];
    state.smite = { active: true, hp: pick.maxHp, maxHp: pick.maxHp, threshold: pick.threshold, speed: pick.speed, name: pick.name, cooldown: 0 };
  }

  function startRun(isAttract = false) {
    state.mode = isAttract ? 'attract' : 'playing';
    state.timeLeft = 45;
    state.score = 0;
    state.combo = 1;
    state.maxCombo = 1;
    state.streak = 0;
    state.peakStreak = 0;
    state.hits = 0;
    state.misses = 0;
    state.smiteSteals = 0;
    state.reactions = [];
    state.targets = [];
    state.particles = [];
    state.floaters = [];
    state.spawnTimer = 0.2;
    state.savedThisRound = false;
    state.smite.active = false;
    ui.startOverlay.classList.remove('visible');
    ui.resultOverlay.classList.remove('visible');
    ui.modeState.textContent = isAttract ? 'ATTRACT DEMO' : 'LIVE MATCH';
    if (!isAttract) beep(520, 0.14, 'sine', 0.15);
  }

  function finishRun() {
    if (state.mode === 'attract') {
      state.mode = 'idle';
      state.idleSince = performance.now();
      ui.startOverlay.classList.add('visible');
      ui.modeState.textContent = 'STANDBY';
      return;
    }
    state.mode = 'result';
    state.idleSince = performance.now();
    const total = state.hits + state.misses;
    const acc = total > 0 ? Math.round((state.hits / total) * 100) : 0;
    const avgMs = state.reactions.length
      ? Math.round(state.reactions.reduce((a, b) => a + b, 0) / state.reactions.length)
      : 0;
    let tier = 'ROOKIE PULSE';
    if (state.score >= 6000) tier = 'CHALLENGER MVP';
    else if (state.score >= 4200) tier = 'PRO TIER';
    else if (state.score >= 2400) tier = 'CONTENDER';
    ui.tierBadge.textContent = tier;
    ui.finalScoreText.textContent = `${state.score.toLocaleString()} PTS`;
    ui.finalAcc.textContent = `${acc}%`;
    ui.finalCombo.textContent = `x${state.maxCombo}`;
    ui.finalReact.textContent = avgMs ? `${avgMs} ms` : '-- ms';
    ui.saveScoreBtn.disabled = false;
    ui.saveScoreBtn.textContent = 'SAVE TO BOARD';
    ui.resultOverlay.classList.add('visible');
    ui.modeState.textContent = 'FINISHED';
    beep(660, 0.18, 'triangle', 0.16);
    setTimeout(() => beep(880, 0.24, 'triangle', 0.16), 140);
  }

  function registerHit(points, x, y, color, label, reactionMs) {
    state.hits += 1;
    state.streak += 1;
    state.peakStreak = Math.max(state.peakStreak, state.streak);
    state.combo = Math.min(8, 1 + Math.floor(state.streak / 3));
    state.maxCombo = Math.max(state.maxCombo, state.combo);
    const mult = currentPhase() === 3 ? 2 : 1;
    const gained = points * state.combo * mult;
    state.score += gained;
    if (reactionMs && reactionMs > 60 && reactionMs < 2500) state.reactions.push(reactionMs);
    spawnParticles(x, y, color, 18);
    addFloater(x, y - 14, `${label} +${gained}`, color);
    beep(460 + state.combo * 75, 0.09, 'triangle', 0.13);
  }

  function registerMiss(x, y, label = 'MISS') {
    state.misses += 1;
    state.streak = 0;
    state.combo = 1;
    state.score = Math.max(0, state.score - 120);
    spawnParticles(x, y, '#ff3b82', 12);
    addFloater(x, y - 14, `${label} -120`, '#ff3b82');
    beep(170, 0.15, 'sawtooth', 0.12);
  }

  function triggerSmiteAction() {
    if (!state.smite.active || state.smite.cooldown > 0) return;
    const s = state.smite;
    const cx = W / 2;
    const cy = H / 2 - 20;
    if (s.hp <= s.threshold && s.hp > 0) {
      state.smiteSteals += 1;
      const bonus = s.hp < s.threshold * 0.45 ? 480 : 340;
      registerHit(bonus, cx, cy, '#ffc845', 'PERFECT SMITE!', 240);
      s.cooldown = 0.55;
      s.hp = 0;
    } else {
      registerMiss(cx, cy, s.hp > s.threshold ? 'TOO EARLY' : 'LATE');
      s.cooldown = 0.55;
    }
  }

  function handlePointer(cx, cy) {
    if (state.mode === 'attract') {
      startRun(false);
      return;
    }
    if (state.mode !== 'playing') return;
    state.idleSince = performance.now();

    const p = currentPhase();
    if (p === 2) {
      triggerSmiteAction();
      return;
    }

    for (let i = state.targets.length - 1; i >= 0; i--) {
      const t = state.targets[i];
      const dist = Math.hypot(cx - t.x, cy - t.y);
      if (dist <= t.radius + 10) {
        const reactMs = Math.round(performance.now() - t.born);
        state.targets.splice(i, 1);
        if (t.kind === 'decoy') {
          registerMiss(t.x, t.y, 'DECOY!');
        } else if (t.kind === 'gold') {
          registerHit(260, t.x, t.y, '#ffc845', 'CRIT', reactMs);
        } else {
          registerHit(140, t.x, t.y, '#00aeef', 'HIT', reactMs);
        }
        return;
      }
    }
    registerMiss(cx, cy, 'MISS');
  }

  function update(dt) {
    const now = performance.now();

    if (state.mode === 'idle' && now - state.idleSince > 12000) {
      startRun(true);
    }

    if (state.mode === 'playing' || state.mode === 'attract') {
      state.timeLeft = Math.max(0, state.timeLeft - dt);
      const p = currentPhase();

      if (p === 2) {
        state.targets = [];
        if (!state.smite.active) resetSmiteEncounter();
        if (state.smite.cooldown > 0) {
          state.smite.cooldown -= dt;
          if (state.smite.cooldown <= 0) resetSmiteEncounter();
        } else {
          const jitter = 0.85 + Math.sin(now * 0.012) * 0.28;
          state.smite.hp = Math.max(0, state.smite.hp - state.smite.speed * jitter * dt);
          if (state.mode === 'attract' && state.smite.hp <= state.smite.threshold * 0.72) {
            triggerSmiteAction();
          }
          if (state.smite.hp <= 0) {
            registerMiss(W / 2, H / 2 - 20, 'STOLEN BY ENEMY');
            state.smite.cooldown = 0.55;
          }
        }
      } else {
        state.smite.active = false;
        state.spawnTimer -= dt;
        const interval = p === 3 ? 0.44 : 0.62;
        if (state.spawnTimer <= 0 && state.targets.length < (p === 3 ? 7 : 5)) {
          spawnTarget(p);
          state.spawnTimer = interval;
        }
        for (let i = state.targets.length - 1; i >= 0; i--) {
          const t = state.targets[i];
          t.age += dt;
          t.x += t.vx * dt;
          t.y += t.vy * dt;
          if (t.x < 60 || t.x > W - 60) t.vx *= -1;
          if (t.y < 90 || t.y > H - 60) t.vy *= -1;
          if (t.age >= t.ttl) {
            if (t.kind !== 'decoy') {
              state.misses += 1;
              state.streak = 0;
              state.combo = 1;
            }
            state.targets.splice(i, 1);
          }
        }
        if (state.mode === 'attract') {
          state.botCooldown -= dt;
          if (state.botCooldown <= 0) {
            const valid = state.targets.find(t => t.kind !== 'decoy' && t.age > 0.25);
            if (valid) {
              const idx = state.targets.indexOf(valid);
              state.targets.splice(idx, 1);
              registerHit(valid.kind === 'gold' ? 260 : 140, valid.x, valid.y, valid.kind === 'gold' ? '#ffc845' : '#00aeef', 'BOT HIT', 270);
              state.botCooldown = 0.38;
            }
          }
        }
      }

      if (state.timeLeft <= 0) finishRun();
    }

    for (let i = state.particles.length - 1; i >= 0; i--) {
      const pt = state.particles[i];
      pt.x += pt.vx * dt;
      pt.y += pt.vy * dt;
      pt.life -= dt;
      if (pt.life <= 0) state.particles.splice(i, 1);
    }
    for (let i = state.floaters.length - 1; i >= 0; i--) {
      const fl = state.floaters[i];
      fl.y -= 48 * dt;
      fl.life -= dt;
      if (fl.life <= 0) state.floaters.splice(i, 1);
    }

    ui.score.textContent = state.score.toLocaleString();
    ui.combo.textContent = `x${state.combo}`;
    ui.time.textContent = `${state.timeLeft.toFixed(1)}s`;
    ui.phase.textContent = (state.mode === 'playing' || state.mode === 'attract') ? phaseLabel(currentPhase()) : 'READY';
    const avgMs = state.reactions.length
      ? Math.round(state.reactions.reduce((a, b) => a + b, 0) / state.reactions.length)
      : 0;
    ui.react.textContent = avgMs ? `${avgMs} ms` : '-- ms';
    ui.hitMissVal.textContent = `${state.hits} / ${state.misses}`;
    ui.smiteVal.textContent = `${state.smiteSteals}`;
    ui.streakVal.textContent = `${state.peakStreak}`;
    ui.feverBar.style.width = `${Math.min(100, (state.streak / 12) * 100)}%`;
  }

  function drawGrid() {
    ctx.fillStyle = '#060c18';
    ctx.fillRect(0, 0, W, H);
    ctx.strokeStyle = 'rgba(0, 174, 239, 0.08)';
    ctx.lineWidth = 1;
    for (let x = 0; x < W; x += 48) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, H);
      ctx.stroke();
    }
    for (let y = 0; y < H; y += 48) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(W, y);
      ctx.stroke();
    }
  }

  function drawSmiteArena() {
    const s = state.smite;
    const barW = 620;
    const barH = 54;
    const bx = (W - barW) / 2;
    const by = H / 2 - 27;

    ctx.textAlign = 'center';
    ctx.fillStyle = '#5ce1ff';
    ctx.font = '800 18px Segoe UI, sans-serif';
    ctx.fillText('OBJECTIVE SMITE LOCK — PRESS SPACE OR TAP IN GOLDEN ZONE', W / 2, by - 64);

    ctx.fillStyle = '#ffffff';
    ctx.font = '900 34px Segoe UI, sans-serif';
    ctx.fillText(s.name, W / 2, by - 24);

    ctx.fillStyle = '#0e1b31';
    ctx.fillRect(bx, by, barW, barH);

    const ratio = Math.max(0, s.hp / s.maxHp);
    const threshRatio = s.threshold / s.maxHp;

    ctx.fillStyle = 'rgba(255, 200, 69, 0.25)';
    ctx.fillRect(bx, by, barW * threshRatio, barH);

    ctx.fillStyle = s.hp <= s.threshold ? '#ffc845' : '#00aeef';
    ctx.fillRect(bx, by, barW * ratio, barH);

    ctx.strokeStyle = '#ffc845';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(bx + barW * threshRatio, by - 10);
    ctx.lineTo(bx + barW * threshRatio, by + barH + 10);
    ctx.stroke();

    ctx.strokeStyle = 'rgba(255, 255, 255, 0.35)';
    ctx.lineWidth = 2;
    ctx.strokeRect(bx, by, barW, barH);

    ctx.fillStyle = '#ffffff';
    ctx.font = '900 22px Segoe UI, sans-serif';
    ctx.fillText(`${Math.ceil(s.hp)} / ${s.maxHp} HP`, W / 2, by + 35);

    ctx.fillStyle = '#ffc845';
    ctx.font = '800 15px Segoe UI, sans-serif';
    ctx.fillText(`SMITE EXECUTE ZONE <= ${s.threshold} HP`, bx + barW * threshRatio, by + barH + 30);
  }

  function render() {
    drawGrid();

    if (state.mode === 'attract') {
      ctx.fillStyle = 'rgba(0, 174, 239, 0.18)';
      ctx.fillRect(0, 0, W, 38);
      ctx.fillStyle = '#5ce1ff';
      ctx.font = '800 14px Segoe UI, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('BOOTH ATTRACT DEMO ACTIVE — CLICK OR TAP ANYWHERE TO PLAY NOW', W / 2, 24);
    }

    if ((state.mode === 'playing' || state.mode === 'attract') && currentPhase() === 2) {
      drawSmiteArena();
    } else {
      for (const t of state.targets) {
        const lifeRatio = 1 - t.age / t.ttl;
        const color = t.kind === 'gold' ? '#ffc845' : t.kind === 'decoy' ? '#ff3b82' : '#00aeef';
        ctx.save();
        ctx.beginPath();
        ctx.arc(t.x, t.y, t.radius + 12 * lifeRatio, 0, Math.PI * 2);
        ctx.strokeStyle = color;
        ctx.globalAlpha = 0.45;
        ctx.lineWidth = 3;
        ctx.stroke();

        ctx.globalAlpha = 1;
        ctx.beginPath();
        ctx.arc(t.x, t.y, t.radius, 0, Math.PI * 2);
        ctx.fillStyle = color;
        ctx.fill();

        ctx.beginPath();
        ctx.arc(t.x, t.y, t.radius * 0.45, 0, Math.PI * 2);
        ctx.fillStyle = '#050b16';
        ctx.fill();

        ctx.fillStyle = '#ffffff';
        ctx.font = '900 14px Segoe UI, sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(t.kind === 'decoy' ? 'X' : t.kind === 'gold' ? '2X' : '+', t.x, t.y);
        ctx.restore();
      }
    }

    for (const pt of state.particles) {
      ctx.save();
      ctx.globalAlpha = Math.max(0, pt.life / pt.maxLife);
      ctx.fillStyle = pt.color;
      ctx.fillRect(pt.x, pt.y, pt.size, pt.size);
      ctx.restore();
    }

    for (const fl of state.floaters) {
      ctx.save();
      ctx.globalAlpha = Math.max(0, fl.life / fl.maxLife);
      ctx.fillStyle = fl.color;
      ctx.font = '900 20px Segoe UI, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(fl.text, fl.x, fl.y);
      ctx.restore();
    }
  }

  function loop(now) {
    const dt = Math.min(0.05, (now - state.lastFrame) / 1000);
    state.lastFrame = now;
    update(dt);
    render();
    requestAnimationFrame(loop);
  }

  canvas.addEventListener('pointerdown', (e) => {
    const rect = canvas.getBoundingClientRect();
    const cx = ((e.clientX - rect.left) / rect.width) * W;
    const cy = ((e.clientY - rect.top) / rect.height) * H;
    handlePointer(cx, cy);
  });

  window.addEventListener('keydown', (e) => {
    if (e.code === 'Space') {
      if (state.mode === 'playing' && currentPhase() === 2) {
        e.preventDefault();
        triggerSmiteAction();
      } else if (state.mode === 'attract') {
        e.preventDefault();
        startRun(false);
      }
    }
  });

  ui.startBtn.addEventListener('click', () => startRun(false));
  ui.replayBtn.addEventListener('click', () => startRun(false));
  ui.attractBtn.addEventListener('click', () => startRun(true));
  ui.soundBtn.addEventListener('click', () => {
    sfxEnabled = !sfxEnabled;
    ui.soundBtn.textContent = sfxEnabled ? 'SFX: ON' : 'SFX: OFF';
    ui.soundBtn.classList.toggle('active', sfxEnabled);
  });
  ui.spectatorBtn.addEventListener('click', () => {
    document.body.classList.toggle('spectator');
    ui.spectatorBtn.classList.toggle('active', document.body.classList.contains('spectator'));
  });
  ui.saveScoreBtn.addEventListener('click', () => {
    if (state.savedThisRound) return;
    const tag = (ui.initialsInput.value || 'C9X').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 3) || 'C9X';
    const board = loadBoard();
    const total = state.hits + state.misses;
    board.push({ tag, score: state.score, acc: total ? Math.round((state.hits / total) * 100) : 0 });
    saveBoard(board);
    renderBoard();
    state.savedThisRound = true;
    ui.saveScoreBtn.disabled = true;
    ui.saveScoreBtn.textContent = 'SAVED!';
  });
  ui.resetBoardBtn.addEventListener('click', () => {
    saveBoard(DEFAULT_BOARD);
    renderBoard();
  });

  renderBoard();
  requestAnimationFrame(loop);
})();
