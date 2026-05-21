(() => {
  const ROUNDS = 10;
  const CHOICES = 4;

  const grades = [
    [10, "Perfect! You know your matchbooks! 🏆"],
    [8,  "Excellent! A true NYC insider. 🌟"],
    [6,  "Not bad! You've eaten around town. 🍽️"],
    [4,  "Room to explore more restaurants. 🗺️"],
    [0,  "Time to get out more! 🚶"],
  ];

  let state = {};

  // ── DOM refs ──────────────────────────────────────────
  const screens    = { start: $("screen-start"), game: $("screen-game"), end: $("screen-end") };
  const scoreEl    = $("score");
  const roundEl    = $("round-num");
  const progressEl = $("progress-fill");
  const imgEl      = $("matchbook-img");
  const choicesEl  = $("choices");
  const feedbackEl = $("feedback");
  const nextBtn    = $("btn-next");
  const finalScore = $("final-score");
  const finalGrade = $("final-grade");
  const recapEl    = $("round-recap");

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
    state = {
      round: 0,
      score: 0,
      deck: shuffle([...RESTAURANTS]).slice(0, ROUNDS),
      results: [],
    };
    show("game");
    nextRound();
  }

  // ── Round logic ───────────────────────────────────────
  function nextRound() {
    if (state.round >= ROUNDS) { endGame(); return; }

    const correct = state.deck[state.round];
    const decoys  = pickDecoys(correct, CHOICES - 1);
    const choices  = shuffle([correct, ...decoys]);

    roundEl.textContent  = state.round + 1;
    scoreEl.textContent  = state.score;
    progressEl.style.width = `${(state.round / ROUNDS) * 100}%`;

    imgEl.src = "";
    imgEl.src = correct.image;

    feedbackEl.className = "feedback hidden";
    nextBtn.classList.add("hidden");

    choicesEl.innerHTML = "";
    choices.forEach(r => {
      const btn = document.createElement("button");
      btn.className  = "choice-btn";
      btn.textContent = r.name;
      btn.addEventListener("click", () => handleAnswer(btn, r, correct, choices));
      choicesEl.appendChild(btn);
    });
  }

  function handleAnswer(clickedBtn, chosen, correct, allChoices) {
    const hit = chosen.name === correct.name;

    document.querySelectorAll(".choice-btn").forEach(b => {
      b.disabled = true;
      if (b.textContent === correct.name) b.classList.add("correct");
    });

    if (hit) {
      state.score++;
      feedbackEl.textContent  = randomFrom(["Correct! 🎉", "Nice one! ✅", "You got it! 🔥", "Nailed it! 🎯"]);
      feedbackEl.className    = "feedback correct-msg";
    } else {
      clickedBtn.classList.add("wrong");
      feedbackEl.textContent  = `Not quite — that's ${correct.name}`;
      feedbackEl.className    = "feedback wrong-msg";
    }

    state.results.push(hit);
    state.round++;
    scoreEl.textContent = state.score;
    nextBtn.textContent = state.round >= ROUNDS ? "See Results →" : "Next Round →";
    nextBtn.classList.remove("hidden");
  }

  // ── End game ──────────────────────────────────────────
  function endGame() {
    progressEl.style.width = "100%";
    finalScore.textContent = state.score;

    const grade = grades.find(([min]) => state.score >= min);
    finalGrade.textContent = grade ? grade[1] : "";

    recapEl.innerHTML = "";
    state.results.forEach((hit, i) => {
      const dot = document.createElement("div");
      dot.className = `recap-dot ${hit ? "hit" : "miss"}`;
      dot.textContent = hit ? "✓" : "✗";
      dot.title = `Round ${i + 1}`;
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
    const pool = RESTAURANTS.filter(r => r.name !== correct.name);
    return shuffle(pool).slice(0, n);
  }

  function randomFrom(arr) { return arr[Math.floor(Math.random() * arr.length)]; }
})();
