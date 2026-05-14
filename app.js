/* ═══════════════════════════════════════════════
   QUERY — app.js
   Core engine: XP, ranks, timer, progress, UI
═══════════════════════════════════════════════ */

// ── Rank definitions ──────────────────────────
const RANKS = [
  { name: "Recruit",          min: 0,     max: 499   },
  { name: "Analyst",          min: 500,   max: 1499  },
  { name: "Associate",        min: 1500,  max: 2999  },
  { name: "Operative",        min: 3000,  max: 5999  },
  { name: "Senior Operative", min: 6000,  max: 9999  },
  { name: "Field Commander",  min: 10000, max: Infinity }
];

// ── XP rewards ────────────────────────────────
const XP_REWARDS = {
  CORRECT_CARD:      15,
  WRONG_CARD:         3,
  QUIZ_PASS:        100,
  QUIZ_PERFECT:     250,
  LECTURE_COMPLETE: 200
};

// ── Storage keys ──────────────────────────────
const STORAGE_KEYS = {
  XP:              'query_xp',
  MISSION:         'query_currentMission',
  PROGRESS:        'query_missionProgress',
  STREAK:          'query_streakCount',
  LAST_SESSION:    'query_lastSession'
};

// ── State ─────────────────────────────────────
const State = {
  xp: 0,
  currentMission: 1,
  missionProgress: [],   // array of { id, stars, status, cardsCorrect, cardsTotal, quizScore }
  streakCount: 0,
  lastSession: null,

  load() {
    this.xp             = parseInt(localStorage.getItem(STORAGE_KEYS.XP) || '0', 10);
    this.currentMission = parseInt(localStorage.getItem(STORAGE_KEYS.MISSION) || '1', 10);
    this.streakCount    = parseInt(localStorage.getItem(STORAGE_KEYS.STREAK) || '0', 10);
    this.lastSession    = localStorage.getItem(STORAGE_KEYS.LAST_SESSION);

    const raw = localStorage.getItem(STORAGE_KEYS.PROGRESS);
    if (raw) {
      try { this.missionProgress = JSON.parse(raw); } catch { this.missionProgress = []; }
    }

    // Ensure all 10 missions have a progress entry
    for (let i = 1; i <= 10; i++) {
      if (!this.missionProgress.find(m => m.id === i)) {
        this.missionProgress.push({
          id: i,
          stars: 0,
          status: i === 1 ? 'in-progress' : 'locked',
          cardsCorrect: 0,
          cardsTotal: 0,
          quizScore: null
        });
      }
    }

    this._updateStreak();
    this.save();
  },

  save() {
    localStorage.setItem(STORAGE_KEYS.XP,           this.xp.toString());
    localStorage.setItem(STORAGE_KEYS.MISSION,      this.currentMission.toString());
    localStorage.setItem(STORAGE_KEYS.PROGRESS,     JSON.stringify(this.missionProgress));
    localStorage.setItem(STORAGE_KEYS.STREAK,       this.streakCount.toString());
    localStorage.setItem(STORAGE_KEYS.LAST_SESSION, new Date().toISOString());
  },

  getMissionProgress(id) {
    return this.missionProgress.find(m => m.id === id);
  },

  addXP(amount) {
    const oldRank = getRank(this.xp);
    this.xp += amount;
    const newRank = getRank(this.xp);
    this.save();
    updateXPUI();
    if (oldRank.name !== newRank.name) {
      showRankUp(newRank.name);
    }
    return amount;
  },

  completeMission(id) {
    const prog = this.getMissionProgress(id);
    if (!prog) return;
    prog.status = 'complete';

    // Unlock next mission
    const next = this.missionProgress.find(m => m.id === id + 1);
    if (next && next.status === 'locked') {
      next.status = 'in-progress';
      this.currentMission = id + 1;
    }

    this.addXP(XP_REWARDS.LECTURE_COMPLETE);
    this.save();
  },

  _updateStreak() {
    if (!this.lastSession) return;
    const last = new Date(this.lastSession);
    const now  = new Date();
    const diffDays = Math.floor((now - last) / 86400000);
    if (diffDays === 1) {
      this.streakCount++;
    } else if (diffDays > 1) {
      this.streakCount = 1;
    }
  }
};

// ── Rank helpers ──────────────────────────────
function getRank(xp) {
  for (let i = RANKS.length - 1; i >= 0; i--) {
    if (xp >= RANKS[i].min) return RANKS[i];
  }
  return RANKS[0];
}

function getRankProgress(xp) {
  const rank = getRank(xp);
  if (rank.max === Infinity) return { pct: 100, xpInRank: xp - rank.min, xpNeeded: 0, next: null };
  const xpInRank  = xp - rank.min;
  const xpNeeded  = rank.max - rank.min + 1;
  const pct       = Math.min(100, Math.round((xpInRank / xpNeeded) * 100));
  const nextRank  = RANKS[RANKS.indexOf(rank) + 1] || null;
  return { pct, xpInRank, xpNeeded, next: nextRank };
}

// ── Countdown timer ───────────────────────────
function getNextSunday2359() {
  const now = new Date();
  // Target: Sunday 23:59:00 Cairo time (UTC+2)
  // We work in UTC and offset
  const cairoOffset = 2 * 60; // minutes
  const nowUTC = now.getTime() + now.getTimezoneOffset() * 60000;
  const nowCairo = new Date(nowUTC + cairoOffset * 60000);

  const day = nowCairo.getDay(); // 0=Sun
  let daysUntilSunday = (7 - day) % 7;
  if (daysUntilSunday === 0) {
    // It's Sunday — check if we're past 23:59
    const h = nowCairo.getHours(), m = nowCairo.getMinutes();
    if (h * 60 + m >= 23 * 60 + 59) daysUntilSunday = 7;
  }

  const target = new Date(nowCairo);
  target.setDate(target.getDate() + daysUntilSunday);
  target.setHours(23, 59, 0, 0);

  // Convert back to UTC ms
  return target.getTime() - cairoOffset * 60000;
}

function updateCountdown() {
  const now    = Date.now();
  const target = getNextSunday2359();
  let diff     = Math.max(0, Math.floor((target - now) / 1000));

  const days    = Math.floor(diff / 86400); diff -= days * 86400;
  const hours   = Math.floor(diff / 3600);  diff -= hours * 3600;
  const minutes = Math.floor(diff / 60);    diff -= minutes * 60;
  const seconds = diff;

  const pad = n => String(n).padStart(2, '0');

  const elDays = document.getElementById('cd-days');
  const elHrs  = document.getElementById('cd-hours');
  const elMins = document.getElementById('cd-minutes');
  const elSecs = document.getElementById('cd-seconds');

  if (elDays)  elDays.textContent  = pad(days);
  if (elHrs)   elHrs.textContent   = pad(hours);
  if (elMins)  elMins.textContent  = pad(minutes);
  if (elSecs)  elSecs.textContent  = pad(seconds);
}

// ── UI updaters ───────────────────────────────
function updateXPUI() {
  const rank     = getRank(State.xp);
  const progress = getRankProgress(State.xp);

  // Header badge
  document.querySelectorAll('.rank-badge').forEach(el => {
    el.textContent = rank.name;
  });

  // Header XP bar
  document.querySelectorAll('.xp-bar-fill').forEach(el => {
    el.style.width = progress.pct + '%';
  });

  // Header XP number
  document.querySelectorAll('.xp-number').forEach(el => {
    el.textContent = State.xp.toLocaleString() + ' XP';
  });

  // War room rank bar
  const rankBarFill = document.getElementById('rank-bar-fill');
  if (rankBarFill) rankBarFill.style.width = progress.pct + '%';

  const rankCurrent = document.getElementById('rank-current');
  if (rankCurrent) rankCurrent.textContent = rank.name;

  const rankNext = document.getElementById('rank-next');
  if (rankNext) {
    rankNext.textContent = progress.next ? '→ ' + progress.next.name : 'MAX RANK';
  }

  const rankXpDetail = document.getElementById('rank-xp-detail');
  if (rankXpDetail) {
    if (progress.next) {
      rankXpDetail.textContent =
        `${State.xp.toLocaleString()} XP  ·  ${(progress.xpNeeded - progress.xpInRank).toLocaleString()} to next rank`;
    } else {
      rankXpDetail.textContent = `${State.xp.toLocaleString()} XP  ·  Maximum rank achieved`;
    }
  }

  // Countdown rank line
  const rankLine = document.getElementById('countdown-rank');
  if (rankLine) rankLine.innerHTML = `Current rank: <span>${rank.name}</span>`;

  // War room stat cards
  const statXP = document.getElementById('stat-xp');
  if (statXP) statXP.textContent = State.xp.toLocaleString();

  const statStreak = document.getElementById('stat-streak');
  if (statStreak) statStreak.textContent = State.streakCount;

  const completed = State.missionProgress.filter(m => m.status === 'complete').length;
  const statMissions = document.getElementById('stat-missions');
  if (statMissions) statMissions.textContent = completed + '/10';

  const totalCards = State.missionProgress.reduce((s, m) => s + (m.cardsCorrect || 0), 0);
  const statCards = document.getElementById('stat-cards');
  if (statCards) statCards.textContent = totalCards;
}

function showRankUp(rankName) {
  const toast = document.getElementById('xp-toast');
  if (!toast) return;
  toast.textContent = `RANK UP — ${rankName.toUpperCase()}`;
  toast.classList.add('show');
  setTimeout(() => toast.classList.remove('show'), 3000);
}

function showXPToast(amount) {
  const toast = document.getElementById('xp-toast');
  if (!toast) return;
  toast.textContent = `+${amount} XP`;
  toast.classList.remove('show');
  void toast.offsetWidth; // reflow
  toast.classList.add('show');
  setTimeout(() => toast.classList.remove('show'), 1800);
}

// ── Mission map rendering ─────────────────────
function renderMissionMap() {
  const grid = document.getElementById('mission-grid');
  if (!grid || typeof missions === 'undefined') return;

  grid.innerHTML = '';

  missions.forEach(mission => {
    const prog = State.getMissionProgress(mission.id);
    const status = prog ? prog.status : (mission.unlocked ? 'in-progress' : 'locked');
    const stars  = prog ? prog.stars : 0;

    const tile = document.createElement('a');
    tile.className = 'mission-tile' + (status === 'locked' ? ' locked' : '');
    tile.href = status !== 'locked' ? `flashcards.html?mission=${mission.id}` : '#';

    if (status === 'locked') {
      tile.addEventListener('click', e => e.preventDefault());
    }

    const statusLabel = status === 'in-progress' ? 'IN PROGRESS'
                      : status === 'complete'    ? 'COMPLETE'
                      : 'LOCKED';

    tile.innerHTML = `
      <div class="mission-tile-top">
        <span class="mission-number mono">MISSION ${String(mission.id).padStart(2,'0')}</span>
        <div class="mission-stars">
          <div class="star-dot ${stars >= 1 ? 'filled' : ''}"></div>
          <div class="star-dot ${stars >= 2 ? 'filled' : ''}"></div>
          <div class="star-dot ${stars >= 3 ? 'filled' : ''}"></div>
        </div>
      </div>
      <div class="mission-title">${mission.title}</div>
      <span class="status-tag ${status}">${statusLabel}</span>
    `;

    grid.appendChild(tile);
  });
}

// ── Continue button ───────────────────────────
function updateContinueBtn() {
  const btn   = document.getElementById('continue-btn');
  const label = document.getElementById('continue-label');
  if (!btn || typeof missions === 'undefined') return;

  const mission = missions.find(m => m.id === State.currentMission);
  if (mission) {
    btn.href = `flashcards.html?mission=${mission.id}`;
    if (label) label.textContent = `Mission ${mission.id}: ${mission.title}`;
  }
}

// ── War room mission log ──────────────────────
function renderMissionLog() {
  const tbody = document.getElementById('mission-log-body');
  if (!tbody || typeof missions === 'undefined') return;

  tbody.innerHTML = '';

  missions.forEach(mission => {
    const prog   = State.getMissionProgress(mission.id);
    const status = prog ? prog.status : 'locked';
    const stars  = prog ? prog.stars : 0;

    const statusLabel = status === 'in-progress' ? 'IN PROGRESS'
                      : status === 'complete'    ? 'COMPLETE'
                      : 'LOCKED';

    const row = document.createElement('div');
    row.className = 'mission-log-row';
    row.innerHTML = `
      <span class="log-num mono">${String(mission.id).padStart(2,'0')}</span>
      <span class="log-title">${mission.title}</span>
      <div class="log-stars">
        <div class="log-star ${stars >= 1 ? 'filled' : ''}"></div>
        <div class="log-star ${stars >= 2 ? 'filled' : ''}"></div>
        <div class="log-star ${stars >= 3 ? 'filled' : ''}"></div>
      </div>
      <div class="log-status">
        <span class="status-tag ${status}">${statusLabel}</span>
      </div>
    `;
    tbody.appendChild(row);
  });
}

// ── Flashcard engine ──────────────────────────
let fcState = {
  missionId: 1,
  cards: [],
  index: 0,
  flipped: false,
  correct: 0,
  wrong: 0
};

function initFlashcards() {
  const params    = new URLSearchParams(window.location.search);
  const missionId = parseInt(params.get('mission') || '1', 10);
  const mission   = typeof missions !== 'undefined' ? missions.find(m => m.id === missionId) : null;

  if (!mission || mission.flashcards.length === 0) {
    const section = document.getElementById('flashcard-section');
    if (section) {
      section.innerHTML = `
        <div class="section-header"><span class="section-title">Mission ${missionId}</span><div class="section-line"></div></div>
        <div class="glass-card" style="padding:48px;text-align:center;">
          <p class="muted mono" style="font-size:0.8rem;letter-spacing:0.1em;">NO CONTENT LOADED FOR THIS MISSION YET.</p>
          <a href="index.html" class="continue-btn" style="margin-top:24px;display:inline-flex;">← BACK TO MISSIONS</a>
        </div>`;
    }
    return;
  }

  fcState.missionId = missionId;
  fcState.cards     = [...mission.flashcards];
  fcState.index     = 0;
  fcState.flipped   = false;
  fcState.correct   = 0;
  fcState.wrong     = 0;

  // Update mission title
  const titleEl = document.getElementById('fc-mission-title');
  if (titleEl) titleEl.textContent = mission.title;

  renderFlashcard();
}

function renderFlashcard() {
  const card = fcState.cards[fcState.index];
  if (!card) { showFlashcardComplete(); return; }

  const total   = fcState.cards.length;
  const current = fcState.index + 1;

  const counterEl = document.getElementById('fc-counter');
  if (counterEl) counterEl.innerHTML =
    `<span>CARD ${current} / ${total}</span><span>${fcState.correct} CORRECT · ${fcState.wrong} MISSED</span>`;

  const progressEl = document.getElementById('fc-progress');
  if (progressEl) progressEl.style.width = ((current - 1) / total * 100) + '%';

  const qEl = document.getElementById('fc-question');
  const aEl = document.getElementById('fc-answer');
  if (qEl) qEl.textContent = card.q;
  if (aEl) aEl.textContent = card.a;

  // Reset flip
  const inner = document.getElementById('fc-inner');
  if (inner) {
    inner.classList.remove('flipped');
    fcState.flipped = false;
  }

  // Hide controls until flipped
  const controls = document.getElementById('fc-controls');
  if (controls) controls.style.opacity = '0';
}

function flipCard() {
  const inner = document.getElementById('fc-inner');
  if (!inner) return;

  if (!fcState.flipped) {
    inner.classList.add('flipped');
    fcState.flipped = true;
    const controls = document.getElementById('fc-controls');
    if (controls) {
      controls.style.opacity = '1';
      controls.style.transition = 'opacity 300ms ease';
    }
  }
}

function markCard(result) {
  if (!fcState.flipped) return;

  if (result === 'correct') {
    fcState.correct++;
    State.addXP(XP_REWARDS.CORRECT_CARD);
    showXPToast(XP_REWARDS.CORRECT_CARD);
  } else if (result === 'wrong') {
    fcState.wrong++;
    State.addXP(XP_REWARDS.WRONG_CARD);
    showXPToast(XP_REWARDS.WRONG_CARD);
  }

  fcState.index++;
  renderFlashcard();
}

function showFlashcardComplete() {
  const section = document.getElementById('flashcard-section');
  if (!section) return;

  const total   = fcState.cards.length;
  const correct = fcState.correct;
  const pct     = Math.round((correct / total) * 100);

  // Update mission progress stars
  const prog = State.getMissionProgress(fcState.missionId);
  if (prog) {
    prog.cardsCorrect = correct;
    prog.cardsTotal   = total;
    const stars = pct >= 90 ? 3 : pct >= 60 ? 2 : 1;
    prog.stars  = Math.max(prog.stars, stars);
    State.save();
  }

  section.innerHTML = `
    <div class="section-header">
      <span class="section-title">Session Complete</span>
      <div class="section-line"></div>
    </div>
    <div class="quiz-score-card">
      <div class="score-big">${pct}%</div>
      <div class="score-label">Cards Correct — ${correct} / ${total}</div>
      <div class="score-xp-earned">+${correct * XP_REWARDS.CORRECT_CARD + fcState.wrong * XP_REWARDS.WRONG_CARD} XP EARNED THIS SESSION</div>
      <div class="score-actions">
        <a href="fieldtest.html?mission=${fcState.missionId}" class="continue-btn">FIELD TEST →</a>
        <a href="index.html" class="quiz-btn">BACK TO MISSIONS</a>
      </div>
    </div>`;
}

// ── Quiz engine ───────────────────────────────
let quizState = {
  missionId: 1,
  questions: [],
  index: 0,
  answers: [],
  answered: false,
  score: 0
};

function initQuiz() {
  const params    = new URLSearchParams(window.location.search);
  const missionId = parseInt(params.get('mission') || '1', 10);
  const mission   = typeof missions !== 'undefined' ? missions.find(m => m.id === missionId) : null;

  if (!mission || mission.quizQuestions.length === 0) {
    const section = document.getElementById('quiz-section');
    if (section) {
      section.innerHTML = `
        <div class="section-header"><span class="section-title">Field Test ${missionId}</span><div class="section-line"></div></div>
        <div class="glass-card" style="padding:48px;text-align:center;">
          <p class="muted mono" style="font-size:0.8rem;letter-spacing:0.1em;">NO QUESTIONS LOADED FOR THIS MISSION YET.</p>
          <a href="index.html" class="continue-btn" style="margin-top:24px;display:inline-flex;">← BACK TO MISSIONS</a>
        </div>`;
    }
    return;
  }

  quizState.missionId = missionId;
  quizState.questions = [...mission.quizQuestions];
  quizState.index     = 0;
  quizState.answers   = new Array(mission.quizQuestions.length).fill(null);
  quizState.answered  = false;
  quizState.score     = 0;

  const titleEl = document.getElementById('quiz-mission-title');
  if (titleEl) titleEl.textContent = mission.title;

  renderQuizQuestion();
}

function renderQuizQuestion() {
  const q     = quizState.questions[quizState.index];
  const total = quizState.questions.length;
  const i     = quizState.index;

  const numEl = document.getElementById('quiz-q-number');
  if (numEl) numEl.textContent = `Question ${i + 1} of ${total}`;

  const textEl = document.getElementById('quiz-q-text');
  if (textEl) textEl.textContent = q.q;

  const optionsEl = document.getElementById('quiz-options');
  if (optionsEl) {
    optionsEl.innerHTML = '';
    const keys = ['A', 'B', 'C', 'D'];
    q.options.forEach((opt, idx) => {
      const btn = document.createElement('button');
      btn.className = 'quiz-option';
      btn.innerHTML = `<span class="option-key">${keys[idx]}</span>${opt}`;
      btn.addEventListener('click', () => selectOption(idx));
      optionsEl.appendChild(btn);
    });
  }

  const expEl = document.getElementById('quiz-explanation');
  if (expEl) { expEl.textContent = q.explanation; expEl.classList.remove('visible'); }

  quizState.answered = false;

  const progressEl = document.getElementById('quiz-progress');
  if (progressEl) progressEl.style.width = (i / total * 100) + '%';

  const nextBtn = document.getElementById('quiz-next-btn');
  if (nextBtn) {
    nextBtn.textContent = i === total - 1 ? 'SUBMIT' : 'NEXT →';
    nextBtn.disabled = true;
  }
}

function selectOption(idx) {
  if (quizState.answered) return;
  quizState.answered = true;
  quizState.answers[quizState.index] = idx;

  const q       = quizState.questions[quizState.index];
  const options = document.querySelectorAll('.quiz-option');

  options.forEach((btn, i) => {
    btn.disabled = true;
    if (i === q.correct) btn.classList.add('correct');
    else if (i === idx && idx !== q.correct) btn.classList.add('incorrect');
  });

  const expEl = document.getElementById('quiz-explanation');
  if (expEl) expEl.classList.add('visible');

  const nextBtn = document.getElementById('quiz-next-btn');
  if (nextBtn) nextBtn.disabled = false;
}

function nextQuestion() {
  if (!quizState.answered) return;

  quizState.index++;
  if (quizState.index >= quizState.questions.length) {
    showQuizResults();
  } else {
    renderQuizQuestion();
  }
}

function showQuizResults() {
  const correct = quizState.answers.filter(
    (ans, i) => ans === quizState.questions[i].correct
  ).length;
  const total = quizState.questions.length;
  const pct   = Math.round((correct / total) * 100);

  let xpEarned = 0;
  if (pct === 100) {
    xpEarned = XP_REWARDS.QUIZ_PERFECT;
  } else if (pct >= 70) {
    xpEarned = XP_REWARDS.QUIZ_PASS;
  }

  if (xpEarned > 0) State.addXP(xpEarned);

  // Update mission progress
  const prog = State.getMissionProgress(quizState.missionId);
  if (prog) {
    prog.quizScore = pct;
    const stars = pct === 100 ? 3 : pct >= 70 ? 2 : 1;
    prog.stars   = Math.max(prog.stars, stars);
    if (pct >= 70 && prog.status !== 'complete') {
      State.completeMission(quizState.missionId);
    }
    State.save();
  }

  const section = document.getElementById('quiz-section');
  if (!section) return;

  const colorClass = pct === 100 ? 'success' : pct >= 70 ? 'accent' : 'danger';
  const colorVar   = pct === 100 ? 'var(--success)' : pct >= 70 ? 'var(--accent)' : 'var(--danger)';

  section.innerHTML = `
    <div class="section-header">
      <span class="section-title">Field Test Complete</span>
      <div class="section-line"></div>
    </div>
    <div class="quiz-score-card">
      <div class="score-big" style="color:${colorVar}">${pct}%</div>
      <div class="score-label">${correct} / ${total} CORRECT</div>
      ${xpEarned > 0 ? `<div class="score-xp-earned">+${xpEarned} XP EARNED</div>` : '<div class="score-xp-earned" style="color:var(--muted)">SCORE BELOW 70% — NO BONUS XP</div>'}
      <div class="score-actions">
        <a href="flashcards.html?mission=${quizState.missionId}" class="quiz-btn">REVIEW CARDS</a>
        <a href="index.html" class="continue-btn">BACK TO MISSIONS</a>
      </div>
    </div>`;
}

// ── Page init ─────────────────────────────────
function initPage() {
  State.load();
  updateXPUI();

  // Mark active nav link
  const path = window.location.pathname.split('/').pop() || 'index.html';
  document.querySelectorAll('.nav-link').forEach(link => {
    const href = link.getAttribute('href');
    if (href && href.includes(path)) link.classList.add('active');
  });

  // Countdown (index page)
  if (document.getElementById('cd-days')) {
    updateCountdown();
    setInterval(updateCountdown, 1000);
  }

  // Mission map (index page)
  if (document.getElementById('mission-grid')) {
    renderMissionMap();
    updateContinueBtn();
  }

  // Flashcards page
  if (document.getElementById('fc-inner')) {
    initFlashcards();
    const wrapper = document.getElementById('fc-wrapper');
    if (wrapper) wrapper.addEventListener('click', flipCard);
  }

  // Quiz page
  if (document.getElementById('quiz-options')) {
    initQuiz();
    const nextBtn = document.getElementById('quiz-next-btn');
    if (nextBtn) nextBtn.addEventListener('click', nextQuestion);
  }

  // War room
  if (document.getElementById('mission-log-body')) {
    renderMissionLog();
  }
}

document.addEventListener('DOMContentLoaded', initPage);
