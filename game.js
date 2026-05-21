(() => {
  const ROUNDS     = 10;
  const CHOICES    = 6;
  const ROUND_TIME = 15;

  // t=seconds: what happens at each checkpoint
  const SCHEDULE = [
    { t: 0,  blur: 8, points: 10 },
    { t: 3,  removeWrong: true, points: 8 },
    { t: 6,  blur: 4, points: 6 },
    { t: 9,  removeWrong: true, points: 4 },
    { t: 12, blur: 2, points: 2 },
    { t: 15, points: 0, timeout: true },
  ];

  const grades = [
    [90, "Perfect! You know your matchbooks! 🏆"],
    [70, "Excellent! A true NYC insider. 🌟"],
    [50, "Not bad! You've eaten around town. 🍽️"],
    [30, "Room to explore more restaurants. 🗺️"],
    [0,  "Time to get out more! 🚶"],
  ];

  let state = {};
  let timerInterval = null;
  let currentPoints = 10;
  let scheduleIdx   = 0;
  let roundStart    = 0;
  let answered      = false;

  // ── DOM refs ──────────────────────────────────────────
  const screens    = { start: $("screen-start"), game: $("screen-game"), end: $("screen-end") };
  const scoreEl    = $("score");
  const roundEl    = $("round-num");
  const progressEl = $("progress-fill");
  const imgEl      = $("matchbook-img");
  const frameEl    = $("img-frame");
  const choicesEl  = $("choices");
  const feedbackEl = $("feedback");
  const nextBtn    = $("btn-next");
  const finalScore = $("final-score");
  const finalGrade = $("final-grade");
  const recapEl    = $("round-recap");
  const timerFillEl = $("timer-fill");
  const timerSecsEl = $("timer-secs");
  const timerPtsEl  = $("timer-pts");
  const timerBarEl  = $("timer-bar");

  function $(id) { return document.getElementById(id); }

  // ── Theme switcher ────────────────────────────────────
  document.querySelectorAll(".style-btn").forEach(btn => {
    btn.addEventListener("click", () => {
      document.body.className = btn.dataset.theme;
      document.querySelectorAll(".style-btn").forEach(b => b.classList.remove("active"));
      btn.classList.add("active");
    });
  });

  // ── Start ─────────────────────────────────────────────
  $("btn-start").addEventListener("click", startGame);
  $("btn-restart").addEventListener("click", startGame);
  nextBtn.addEventListener("click", nextRound);

  function startGame() {
    stopTimer();
    const seen = new Set();
    const unique = shuffle([...RESTAURANTS]).filter(r => {
      const base = baseName(r.name);
      if (seen.has(base)) return false;
      seen.add(base);
      return true;
    });
    state = { round: 0, score: 0, deck: unique.slice(0, ROUNDS), results: [] };
    show("game");
    nextRound();
  }

  // ── Round logic ───────────────────────────────────────
  function nextRound() {
    stopTimer();
    if (state.round >= ROUNDS) { endGame(); return; }

    answered = false;
    const correct = state.deck[state.round];
    const decoys  = pickDecoys(correct, CHOICES - 1);
    const choices  = shuffle([correct, ...decoys]);

    roundEl.textContent    = state.round + 1;
    scoreEl.textContent    = state.score;
    progressEl.style.width = `${(state.round / ROUNDS) * 100}%`;

    imgEl.src = "";
    imgEl.src = correct.image;

    frameEl.querySelectorAll(".name-mask").forEach(el => el.remove());
    (NAME_MASKS[correct.image] || []).forEach(m => {
      const div = document.createElement("div");
      div.className = "name-mask";
      div.style.left              = m.x + "%";
      div.style.top               = m.y + "%";
      div.style.width             = m.w + "%";
      div.style.height            = m.h + "%";
      div.style.backdropFilter       = "blur(8px)";
      div.style.webkitBackdropFilter = "blur(8px)";
      frameEl.appendChild(div);
    });

    feedbackEl.className = "feedback hidden";
    nextBtn.classList.add("hidden");

    choicesEl.innerHTML = "";
    choices.forEach(r => {
      const btn = document.createElement("button");
      btn.className   = "choice-btn";
      btn.textContent = baseName(r.name);
      btn.dataset.isCorrect = (baseName(r.name) === baseName(correct.name)) ? "1" : "0";
      btn.addEventListener("click", () => handleAnswer(btn, r, correct));
      choicesEl.appendChild(btn);
    });

    startTimer(correct);
  }

  // ── Timer ─────────────────────────────────────────────
  function startTimer(correct) {
    currentPoints = 10;
    scheduleIdx   = 1; // t=0 event already applied above
    roundStart    = Date.now();

    timerFillEl.style.width = "100%";
    timerSecsEl.textContent = ROUND_TIME;
    timerPtsEl.textContent  = currentPoints;
    timerBarEl.classList.remove("urgent");

    timerInterval = setInterval(() => {
      const elapsed   = (Date.now() - roundStart) / 1000;
      const remaining = Math.max(0, ROUND_TIME - elapsed);

      timerFillEl.style.width = `${(remaining / ROUND_TIME) * 100}%`;
      timerSecsEl.textContent = Math.ceil(remaining);
      timerBarEl.classList.toggle("urgent", remaining <= 5);

      while (scheduleIdx < SCHEDULE.length && elapsed >= SCHEDULE[scheduleIdx].t) {
        const ev = SCHEDULE[scheduleIdx];
        if (ev.blur        !== undefined) setMaskBlur(ev.blur);
        if (ev.points      !== undefined) { currentPoints = ev.points; timerPtsEl.textContent = ev.points || "no"; }
        if (ev.removeWrong)               removeWrongAnswer();
        if (ev.timeout)                   { clearInterval(timerInterval); timerInterval = null; handleTimeout(correct); }
        scheduleIdx++;
      }
    }, 50);
  }

  function stopTimer() {
    if (timerInterval) { clearInterval(timerInterval); timerInterval = null; }
  }

  function setMaskBlur(px) {
    frameEl.querySelectorAll(".name-mask").forEach(m => {
      m.style.backdropFilter       = `blur(${px}px)`;
      m.style.webkitBackdropFilter = `blur(${px}px)`;
    });
  }

  function removeWrongAnswer() {
    const candidates = [...choicesEl.querySelectorAll(".choice-btn")]
      .filter(b => !b.disabled && !b.classList.contains("eliminated") && b.dataset.isCorrect !== "1");
    if (!candidates.length) return;
    const target = candidates[Math.floor(Math.random() * candidates.length)];
    target.classList.add("eliminated");
    setTimeout(() => { target.disabled = true; }, 350);
  }

  function handleAnswer(clickedBtn, chosen, correct) {
    if (answered) return;
    answered = true;
    stopTimer();
    frameEl.querySelectorAll(".name-mask").forEach(el => el.remove());

    const hit = baseName(chosen.name) === baseName(correct.name);
    const pts = hit ? currentPoints : 0;

    choicesEl.querySelectorAll(".choice-btn").forEach(b => {
      b.disabled = true;
      if (b.dataset.isCorrect === "1") b.classList.add("correct");
    });

    if (hit) {
      state.score += pts;
      feedbackEl.textContent = randomFrom([`+${pts} pts! 🎉`, `Correct! +${pts} 🔥`, `Nice one! +${pts} ✅`]);
      feedbackEl.className   = "feedback correct-msg";
    } else {
      clickedBtn.classList.add("wrong");
      feedbackEl.textContent = `Not quite — that's ${baseName(correct.name)}`;
      feedbackEl.className   = "feedback wrong-msg";
    }

    state.results.push(hit);
    state.round++;
    scoreEl.textContent = state.score;
    nextBtn.textContent = state.round >= ROUNDS ? "See Results →" : "Next →";
    nextBtn.classList.remove("hidden");
  }

  function handleTimeout(correct) {
    if (answered) return;
    answered = true;
    frameEl.querySelectorAll(".name-mask").forEach(el => el.remove());

    choicesEl.querySelectorAll(".choice-btn").forEach(b => {
      b.disabled = true;
      if (b.dataset.isCorrect === "1") b.classList.add("correct");
    });

    feedbackEl.textContent = `Time's up! That was ${baseName(correct.name)}`;
    feedbackEl.className   = "feedback wrong-msg";

    state.results.push(false);
    state.round++;
    scoreEl.textContent = state.score;
    nextBtn.textContent = state.round >= ROUNDS ? "See Results →" : "Next →";
    nextBtn.classList.remove("hidden");
  }

  // ── End game ──────────────────────────────────────────
  function endGame() {
    stopTimer();
    progressEl.style.width = "100%";
    finalScore.textContent = state.score;

    const grade = grades.find(([min]) => state.score >= min);
    finalGrade.textContent = grade ? grade[1] : "";

    recapEl.innerHTML = "";
    state.results.forEach((hit, i) => {
      const dot = document.createElement("div");
      dot.className   = `recap-dot ${hit ? "hit" : "miss"}`;
      dot.textContent = hit ? "✓" : "✗";
      dot.title       = `Round ${i + 1}`;
      recapEl.appendChild(dot);
    });

    show("end");
  }

  // ── Helpers ───────────────────────────────────────────
  function show(name) {
    Object.values(screens).forEach(s => s.classList.remove("active"));
    screens[name].classList.add("active");
  }

  function shuffle(arr) {
    for (let i = arr.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [arr[i], arr[j]] = [arr[j], arr[i]];
    }
    return arr;
  }

  function pickDecoys(correct, n) {
    const correctBase = baseName(correct.name);
    const seen = new Set([correctBase]);
    const pool = shuffle(RESTAURANTS.filter(r => baseName(r.name) !== correctBase));
    const decoys = [];
    for (const r of pool) {
      const base = baseName(r.name);
      if (!seen.has(base)) { seen.add(base); decoys.push(r); }
      if (decoys.length === n) break;
    }
    return decoys;
  }

  function randomFrom(arr) { return arr[Math.floor(Math.random() * arr.length)]; }

  function baseName(name) { return name.replace(/\s+#\d+$/, ""); }
})();
