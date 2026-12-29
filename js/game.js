(() => {
  "use strict";

  const canvas = document.getElementById("game-canvas");
  const ctx = canvas.getContext("2d");
  const WIDTH = 960;
  const HEIGHT = 600;
  const LEVEL1_REQUIRED_TRACKS = 3;
  const LEVEL2_REQUIRED_TRACKS = 3;
  const LEVEL2_TIME_LIMIT_SECONDS = 90;
  const LEVEL2_TRACK_WINDOW_SECONDS = 8;
  const LEVEL2_AI = Object.freeze({
    patrolSpeed: 70,
    stalkSpeed: 110,
    huntSpeed: 170,
    stalkRange: 610,
    huntRange: 280
  });
  const titleScreen = document.getElementById("title-screen");
  const gameDeck = document.getElementById("game-deck");
  const tutorialStepLabel = document.getElementById("tutorial-step-label");
  const tutorialTitle = document.getElementById("tutorial-title");
  const tutorialCopyDesktop = document.getElementById("tutorial-copy-desktop");
  const tutorialCopyMobile = document.getElementById("tutorial-copy-mobile");
  const tutorialBackButton = document.getElementById("tutorial-back");
  const startButton = document.getElementById("start-button");
  const endScreen = document.getElementById("end-screen");
  const endStamp = document.getElementById("end-stamp");
  const endOverline = document.getElementById("end-overline");
  const endTitle = document.getElementById("end-title");
  const endCopy = document.getElementById("end-copy");
  const endControlsNote = document.getElementById("end-controls-note");
  const continueButton = document.getElementById("continue-button");
  const replayButton = document.getElementById("replay-button");
  const pausedScreen = document.getElementById("paused-screen");
  const canvasWrap = document.querySelector(".canvas-wrap");
  const fragmentCount = document.getElementById("fragment-count");
  const progressLabel = document.getElementById("progress-label");
  const statusText = document.getElementById("status-text");
  const flashlightStatus = document.getElementById("flashlight-status");
  const objectiveText = document.getElementById("objective-text");
  const musicBoxProgress = document.getElementById("music-box-progress");
  const musicBoxCount = document.getElementById("music-box-count");
  const trackWindowReadout = document.getElementById("track-window-readout");
  const trackWindowValue = document.getElementById("track-window-value");
  const nightIndicator = document.querySelector(".night-indicator");
  const toast = document.getElementById("toast");
  const scoreValue = document.getElementById("score-value");
  const toyRoomName = document.getElementById("toy-room-name");
  const playerRoomName = document.getElementById("player-room-name");
  const trackerCells = Array.from(document.querySelectorAll("[data-tracker-room]"));
  const dollImage = new Image();
  dollImage.src = "images/possessed-toy.svg";
  const playerImage = new Image();
  playerImage.src = "images/player-character.svg";

  const ROOM = { left: 76, top: 63, right: 884, bottom: 542 };
  const DIVIDER = { x: 480, y: 302, thickness: 12, passageHalfWidth: 36 };
  const PLAYER_RADIUS = 11;
  const DOLL_RADIUS = 10;
  const VERTICAL_PASSAGES = [180, 424];
  const HORIZONTAL_PASSAGES = [270, 690];
  const ROOM_NAMES = {
    NW: "THE NURSERY",
    NE: "THE DOLL ROOM",
    SW: "THE PLAYROOM",
    SE: "MOTHER'S ROOM"
  };
  const TOY_MODE = Object.freeze({
    PATROL: "PATROL",
    STALK: "STALK",
    HUNT: "HUNT",
    FROZEN: "FROZEN"
  });
  const TOY_PATROL_PATTERNS = [
    [
      { room: "SE", x: 590, y: 350 },
      { room: "NE", x: 780, y: 230 },
      { room: "NW", x: 150, y: 240 },
      { room: "SW", x: 360, y: 510 }
    ],
    [
      { room: "NW", x: 300, y: 150 },
      { room: "NE", x: 800, y: 190 },
      { room: "SE", x: 650, y: 500 },
      { room: "SW", x: 170, y: 350 }
    ],
    [
      { room: "NE", x: 680, y: 220 },
      { room: "SW", x: 150, y: 350 },
      { room: "NW", x: 160, y: 250 },
      { room: "SE", x: 810, y: 350 }
    ],
    [
      { room: "SW", x: 170, y: 350 },
      { room: "SE", x: 670, y: 510 },
      { room: "NW", x: 150, y: 250 },
      { room: "NE", x: 790, y: 240 }
    ]
  ];
  const TOY_TRAINING_ROUTE = [
    { room: "SE", x: 690, y: 330 },
    { room: "NE", x: 510, y: 274 },
    { room: "NW", x: 450, y: 208 },
    { room: "SW", x: 270, y: 330 }
  ];
  const TUTORIAL_STEPS = [
    {
      label: "STEP 1 OF 3 · MOVE",
      title: "Move through\nthe house.",
      desktopCopy: "Use WASD or the arrow keys to move. All four rooms stay on this screen.",
      mobileCopy: "WASD/arrows move. All four rooms stay in view.",
      button: "NEXT: FIND THE TOY"
    },
    {
      label: "STEP 2 OF 3 · IDENTIFY",
      title: "Read the room\ntracker.",
      desktopCopy: "The toy follows one slow, repeating loop. NW/NE are above SW/SE. Its highlighted cell and room name tell you where it is.",
      mobileCopy: "Slow loop; NW/NE above SW/SE. Highlight + name = room.",
      button: "NEXT: TRACK HER"
    },
    {
      label: "STEP 3 OF 3 · TRACK",
      title: "Enter her\ncurrent room.",
      desktopCopy: "Enter the highlighted room for 100 points. Three correct visits complete Level 1; wrong rooms reveal her location.",
      mobileCopy: "3 tracks to win; +100 each. Wrong? Check her room.",
      button: "START LEVEL 1"
    }
  ];
  const ROOM_LINKS = [
    { a: "NW", b: "NE", axis: "vertical", x: DIVIDER.x, y: VERTICAL_PASSAGES[0] },
    { a: "SW", b: "SE", axis: "vertical", x: DIVIDER.x, y: VERTICAL_PASSAGES[1] },
    { a: "NW", b: "SW", axis: "horizontal", x: HORIZONTAL_PASSAGES[0], y: DIVIDER.y },
    { a: "NE", b: "SE", axis: "horizontal", x: HORIZONTAL_PASSAGES[1], y: DIVIDER.y }
  ];
  const FIXED_STEP = 1 / 60;
  const GAME_STATE = Object.freeze({
    MENU: "MENU",
    PLAYING: "PLAYING",
    PAUSED: "PAUSED",
    WIN: "WIN",
    LOSE: "LOSE"
  });
  const STATE_TRANSITIONS = {
    MENU: new Set(["MENU", "PLAYING"]),
    PLAYING: new Set(["PLAYING", "PAUSED", "WIN", "LOSE"]),
    PAUSED: new Set(["PAUSED", "PLAYING", "MENU"]),
    WIN: new Set(["WIN", "PLAYING", "MENU"]),
    LOSE: new Set(["LOSE", "PLAYING", "MENU"])
  };
  const keys = new Set();
  const fragments = [
    { x: 194, y: 172, collected: false },
    { x: 760, y: 178, collected: false },
    { x: 600, y: 460, collected: false }
  ];
  const furniture = [
    { x: 112, y: 108, w: 118, h: 61, color: "#392d30" },
    { x: 729, y: 106, w: 108, h: 67, color: "#403034" },
    { x: 126, y: 392, w: 136, h: 96, color: "#29292e" },
    { x: 700, y: 386, w: 135, h: 105, color: "#382b31" },
    { x: 282, y: 386, w: 146, h: 82, color: "#382a2d" }
  ];
  const movingBlockers = [
    { homeX: 330, homeY: 214, x: 330, y: 214, axis: "y", min: 88, max: 274, speed: 70, direction: 1, radius: 15, phase: 0.2, soundCooldown: 0 },
    { homeX: 530, homeY: 226, x: 530, y: 226, axis: "x", min: 530, max: 690, speed: 64, direction: -1, radius: 15, phase: 1.1, soundCooldown: 0 },
    { homeX: 280, homeY: 340, x: 280, y: 340, axis: "x", min: 280, max: 440, speed: 68, direction: 1, radius: 15, phase: 2.3, soundCooldown: 0 },
    { homeX: 655, homeY: 330, x: 655, y: 330, axis: "y", min: 330, max: 365, speed: 55, direction: -1, radius: 15, phase: 3.2, soundCooldown: 0 }
  ];
  let player = { x: 250, y: 220, angle: -Math.PI / 2, speed: 0 };
  let doll = { x: 810, y: 345, angle: Math.PI / 2, speed: 0 };
  let previousPlayer = { ...player };
  let previousDoll = { ...doll };
  let previousBlockers = movingBlockers.map(blocker => ({ x: blocker.x, y: blocker.y }));
  let currentPlayerRoom = "NW";
  let currentDollRoom = "SE";
  let currentLevel = 1;
  let dollRoomVisit = 0;
  let lastScoredDollVisit = -1;
  let correctTrackCount = 0;
  let score = 0;
  let dollMode = TOY_MODE.PATROL;
  let patrolTarget = null;
  let dollSwerveTimer = 0;
  let dollSwerveDirection = 1;
  let patrolIndex = 0;
  let patrolPause = 0;
  let tutorialStep = 0;
  let gameState = GAME_STATE.MENU;
  let flashlight = true;
  let exposure = 0;
  let elapsed = 0;
  let trackWindowRemaining = 0;
  let trackWindowActive = false;
  let lastFrame = 0;
  let accumulator = 0;
  let toastTimer;
  let toastFrame = 0;
  let audioContext;
  let masterGain;
  let ambientOscillators = [];
  let musicInterval;
  let musicStep = 0;
  let soundEnabled = true;
  let lastHeartbeat = 0;
  let toySoundTimer = 0;
  let lastTimerWarning = 0;
  let trackWindowWarningPlayed = false;
  let shake = 0;
  let lossReason = "";
  let exitHintShown = false;

  function resizeCanvas() {
    const pixelRatio = Math.min(window.devicePixelRatio || 1, 2);
    const pixelWidth = Math.round(WIDTH * pixelRatio);
    const pixelHeight = Math.round(HEIGHT * pixelRatio);
    if (canvas.width !== pixelWidth || canvas.height !== pixelHeight) {
      canvas.width = pixelWidth;
      canvas.height = pixelHeight;
    }
    ctx.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0);
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = "high";
  }

  function roundedRect(x, y, width, height, radius) {
    ctx.beginPath();
    ctx.roundRect(x, y, width, height, radius);
  }

  function playTone(frequency, duration, type, volume, delay) {
    if (!soundEnabled || !audioContext || !masterGain) return;
    const oscillator = audioContext.createOscillator();
    const gain = audioContext.createGain();
    oscillator.type = type || "sine";
    oscillator.frequency.setValueAtTime(frequency, audioContext.currentTime + (delay || 0));
    gain.gain.setValueAtTime(volume || 0.07, audioContext.currentTime + (delay || 0));
    gain.gain.exponentialRampToValueAtTime(0.001, audioContext.currentTime + (delay || 0) + duration);
    oscillator.connect(gain);
    gain.connect(masterGain);
    oscillator.start(audioContext.currentTime + (delay || 0));
    oscillator.stop(audioContext.currentTime + (delay || 0) + duration);
  }

  function playMusicNote() {
    if (!soundEnabled || !audioContext || !masterGain) return;
    const notes = [110, 146.83, 164.81, 130.81, 196, 155.56, 116.54, 174.61];
    const frequency = notes[musicStep % notes.length];
    playTone(frequency, 0.95, "sine", 0.018);
    if (musicStep % 3 === 1) playTone(frequency * 2.01, 0.24, "triangle", 0.014, 0.35);
    if (currentLevel === 2 && Math.random() < 0.25) {
      playTone(frequency * 1.49, 0.18, "sine", 0.01, 0.62);
    }
    musicStep += 1;
  }

  function playToyRoomSound() {
    playTone(392, 0.2, "triangle", 0.035);
    playTone(233, 0.32, "sine", 0.026, 0.1);
  }

  function startAudio() {
    if (!soundEnabled) return;
    const AudioContextConstructor = window.AudioContext || window.webkitAudioContext;
    if (!AudioContextConstructor) {
      soundEnabled = false;
      document.querySelector("#sound-toggle .sound-label").textContent = "SOUND OFF";
      document.getElementById("sound-toggle").setAttribute("aria-pressed", "false");
      document.getElementById("sound-toggle").setAttribute("aria-label", "Turn sound on");
      showToast("AUDIO ISN'T SUPPORTED IN THIS BROWSER");
      return;
    }
    if (!audioContext) {
      audioContext = new AudioContextConstructor();
      masterGain = audioContext.createGain();
      masterGain.gain.value = 0.5;
      masterGain.connect(audioContext.destination);
      [55, 55.7].forEach((frequency, index) => {
        const oscillator = audioContext.createOscillator();
        const gain = audioContext.createGain();
        oscillator.type = index ? "sine" : "triangle";
        oscillator.frequency.value = frequency;
        gain.gain.value = index ? 0.025 : 0.045;
        oscillator.connect(gain);
        gain.connect(masterGain);
        oscillator.start();
        ambientOscillators.push(oscillator);
      });
    }
    if (audioContext.state === "suspended") audioContext.resume();
    window.clearInterval(musicInterval);
    musicInterval = window.setInterval(playMusicNote, currentLevel === 2 ? 1150 : 1750);
    playMusicNote();
  }

  function showToast(message, feedback = "") {
    toast.textContent = message;
    toast.classList.remove("visible", "feedback-correct", "feedback-incorrect");
    if (feedback) toast.classList.add(`feedback-${feedback}`);
    window.cancelAnimationFrame(toastFrame);
    window.clearTimeout(toastTimer);
    toastFrame = window.requestAnimationFrame(() => {
      toast.classList.add("visible");
      toastFrame = 0;
    });
    toastTimer = window.setTimeout(() => {
      toast.classList.remove("visible", "feedback-correct", "feedback-incorrect");
    }, 1900);
  }

  function renderTutorialStep() {
    const step = TUTORIAL_STEPS[tutorialStep];
    tutorialStepLabel.textContent = step.label;
    tutorialTitle.textContent = step.title;
    tutorialCopyDesktop.textContent = step.desktopCopy;
    tutorialCopyMobile.textContent = step.mobileCopy;
    startButton.querySelector("span").textContent = step.button;
    tutorialBackButton.hidden = tutorialStep === 0;
  }

  function advanceTutorial() {
    if (tutorialStep < TUTORIAL_STEPS.length - 1) {
      tutorialStep += 1;
      renderTutorialStep();
      return;
    }
    startLevel(1);
  }

  function goBackTutorial() {
    tutorialStep = Math.max(0, tutorialStep - 1);
    renderTutorialStep();
  }

  function returnToTraining() {
    keys.clear();
    clearTimeout(toastTimer);
    toast.classList.remove("visible", "feedback-correct", "feedback-incorrect");
    toast.textContent = "";
    currentLevel = 1;
    correctTrackCount = 0;
    score = 0;
    fragments.forEach(fragment => { fragment.collected = false; });
    currentDollRoom = roomAt(doll.x, doll.y);
    playerRoomName.textContent = ROOM_NAMES[currentPlayerRoom];
    trackWindowRemaining = 0;
    trackWindowActive = false;
    canvasWrap.dataset.level = "1";
    canvasWrap.dataset.dollRoom = currentDollRoom;
    updateToyTracker(currentDollRoom);
    updateHud();
    tutorialStep = 0;
    renderTutorialStep();
    setGameState(GAME_STATE.MENU);
  }

  function startLevel(level) {
    currentLevel = level;
    startGame();
  }

  function setGameState(nextState) {
    if (!STATE_TRANSITIONS[gameState].has(nextState)) {
      throw new Error(`Invalid game state transition: ${gameState} -> ${nextState}`);
    }
    gameState = nextState;
    if (gameState !== GAME_STATE.PLAYING) player.speed = 0;
    titleScreen.hidden = gameState !== GAME_STATE.MENU;
    pausedScreen.hidden = gameState !== GAME_STATE.PAUSED;
    const finished = gameState === GAME_STATE.WIN || gameState === GAME_STATE.LOSE;
    endScreen.hidden = !finished;
    canvasWrap.dataset.gameState = gameState;

    if (finished) {
      const victory = gameState === GAME_STATE.WIN;
      const levelOneVictory = currentLevel === 1 && victory;
      continueButton.hidden = !levelOneVictory;
      replayButton.hidden = levelOneVictory;
      endControlsNote.innerHTML = levelOneVictory
        ? "<span>CONTINUE</span> LEVEL 2"
        : "<span>ENTER</span> PLAY AGAIN <i>·</i> <span>M</span> MENU";
      if (levelOneVictory) {
        endStamp.textContent = "LEVEL 1 COMPLETE";
        endOverline.textContent = "THE TOY IS TRACKED.";
        endTitle.innerHTML = "LEVEL 1<br>COMPLETE.";
        endCopy.textContent = `You correctly tracked the toy ${correctTrackCount} times and scored ${score} points.`;
      } else if (currentLevel === 2 && victory) {
        endStamp.textContent = "LEVEL 2 COMPLETE";
        endOverline.textContent = "YOU ESCAPED THE HUNT.";
        endTitle.innerHTML = "THE HOUSE<br>IS QUIET.";
        endCopy.textContent = "You tracked the toy three times, found every music-box piece, and escaped before time ran out.";
      } else if (currentLevel === 2 && lossReason === "timeout") {
        endStamp.textContent = "TIME EXPIRED";
        endOverline.textContent = "THE HOUSE KEEPS ITS SECRET.";
        endTitle.innerHTML = "TIME<br>IS UP.";
        endCopy.textContent = "You must track the toy, gather every music-box piece, and escape before the countdown ends.";
      } else if (currentLevel === 2) {
        endStamp.textContent = "LEVEL 2 · CAUGHT";
        endOverline.textContent = "SHE FOUND YOU.";
        endTitle.innerHTML = "THE HUNT<br>IS OVER.";
        endCopy.textContent = "The toy caught your trail. Try another route and use your flashlight.";
      } else {
        endStamp.textContent = victory ? "CASE CLOSED" : "CASE FILE · 001";
        endOverline.textContent = victory ? "YOU MADE IT OUT." : "SHE FOUND YOU.";
        endTitle.innerHTML = victory ? "The song<br>is over." : "Don't<br>look back.";
        endCopy.textContent = victory
          ? "Some things should stay asleep."
          : "Some toys don't like being left behind.";
      }
    }
  }

  function setToyMode(nextMode) {
    const previousMode = dollMode;
    dollMode = nextMode;
    canvasWrap.dataset.toyMode = nextMode;
    if (currentLevel === 2 && nextMode === TOY_MODE.HUNT && previousMode !== TOY_MODE.HUNT) {
      playTone(78, 0.42, "sawtooth", 0.055);
      playTone(311, 0.24, "triangle", 0.035, 0.08);
      shake = Math.max(shake, 2.5);
    }
  }

  function updateToyTracker(room) {
    toyRoomName.textContent = ROOM_NAMES[room];
    trackerCells.forEach(cell => {
      const isActive = cell.dataset.trackerRoom === room;
      cell.classList.toggle("is-active", isActive);
      if (isActive) cell.setAttribute("aria-current", "location");
      else cell.removeAttribute("aria-current");
    });
  }

  function updateHud() {
    const collected = fragments.filter(fragment => fragment.collected).length;
    const remaining = Math.max(0, Math.ceil(LEVEL2_TIME_LIMIT_SECONDS - elapsed));
    gameDeck.innerHTML = currentLevel === 1
      ? "Watch the tracker.<br>She moves slowly."
      : "Four rooms. One hunt.<br>Don't stop moving.";
    progressLabel.textContent = "TRACKS";
    fragmentCount.innerHTML = `${correctTrackCount} <span>/ ${currentLevel === 1 ? LEVEL1_REQUIRED_TRACKS : LEVEL2_REQUIRED_TRACKS}</span>`;
    musicBoxProgress.hidden = currentLevel !== 2;
    musicBoxCount.textContent = `${collected}/3`;
    trackWindowReadout.hidden = currentLevel !== 2;
    if (currentLevel === 2) {
      trackWindowValue.textContent = lastScoredDollVisit === dollRoomVisit
        ? "TRACKED"
        : trackWindowActive
          ? `${Math.max(1, Math.ceil(trackWindowRemaining))}s`
          : "CLOSED";
    }
    scoreValue.textContent = String(score);
    flashlightStatus.innerHTML = flashlight
      ? 'ON <span class="battery-light"></span>'
      : "OFF";
    if (currentLevel === 1) {
      objectiveText.textContent = `TRACK THE TOY. ${LEVEL1_REQUIRED_TRACKS} CORRECT ENTRIES TO WIN.`;
      statusText.textContent = "LEVEL 1 · TRAINING";
    } else {
      const hasTrackedEnough = correctTrackCount >= LEVEL2_REQUIRED_TRACKS;
      const hasCollectedEverything = collected === fragments.length;
      objectiveText.textContent = hasTrackedEnough && hasCollectedEverything
        ? "EXIT OPEN · REACH THE NORTH DOOR."
        : `TRACK ${correctTrackCount}/${LEVEL2_REQUIRED_TRACKS} · BOX ${collected}/3`;
      statusText.textContent = `LEVEL 2 · TIME ${formatCountdown(remaining)}`;
    }
    nightIndicator.classList.toggle("timer-urgent", currentLevel === 2 && remaining <= 20);
  }

  function formatCountdown(seconds) {
    const minutes = Math.floor(seconds / 60);
    return `${minutes}:${String(seconds % 60).padStart(2, "0")}`;
  }

  function playSoundToggle() {
    const button = document.getElementById("sound-toggle");
    soundEnabled = !soundEnabled;
    button.setAttribute("aria-pressed", String(soundEnabled));
    button.setAttribute("aria-label", soundEnabled ? "Turn sound off" : "Turn sound on");
    button.querySelector(".sound-label").textContent = soundEnabled ? "SOUND ON" : "SOUND OFF";
    button.querySelector(".sound-icon").textContent = soundEnabled ? "♫" : "♪";
    if (soundEnabled) {
      startAudio();
      if (soundEnabled && masterGain && audioContext) {
        masterGain.gain.setTargetAtTime(0.5, audioContext.currentTime, 0.08);
      }
    } else if (masterGain && audioContext) {
      masterGain.gain.setTargetAtTime(0, audioContext.currentTime, 0.08);
    }
  }

  function startGame() {
    fragments.forEach(fragment => { fragment.collected = false; });
    player = { x: 250, y: 220, angle: -Math.PI / 2, speed: 0 };
    doll = { x: 810, y: 345, angle: Math.PI / 2, speed: 0 };
    previousPlayer = { ...player };
    previousDoll = { ...doll };
    currentPlayerRoom = "NW";
    currentDollRoom = "SE";
    playerRoomName.textContent = ROOM_NAMES[currentPlayerRoom];
    dollRoomVisit = 0;
    lastScoredDollVisit = -1;
    correctTrackCount = 0;
    score = 0;
    patrolIndex = 0;
    patrolPause = 0;
    patrolTarget = currentLevel === 2 ? chooseLevel2Waypoint(currentDollRoom) : null;
    dollSwerveTimer = 0;
    dollSwerveDirection = Math.random() < 0.5 ? -1 : 1;
    setToyMode(TOY_MODE.PATROL);
    flashlight = true;
    exposure = 0;
    elapsed = 0;
    trackWindowRemaining = currentLevel === 2 ? LEVEL2_TRACK_WINDOW_SECONDS : 0;
    trackWindowActive = currentLevel === 2;
    lastTimerWarning = 0;
    toySoundTimer = 0;
    trackWindowWarningPlayed = false;
    accumulator = 0;
    lastFrame = 0;
    lastHeartbeat = 0;
    shake = 0;
    lossReason = "";
    exitHintShown = false;
    resetMovingBlockers();
    previousBlockers = movingBlockers.map(blocker => ({ x: blocker.x, y: blocker.y }));
    keys.clear();
    setGameState(GAME_STATE.PLAYING);
    canvasWrap.dataset.level = String(currentLevel);
    canvasWrap.dataset.playerRoom = currentPlayerRoom;
    canvasWrap.dataset.dollRoom = currentDollRoom;
    updateToyTracker(currentDollRoom);
    canvas.focus({ preventScroll: true });
    updateHud();
    showToast(currentLevel === 1
      ? "THE TOY IS PATROLLING. FOLLOW THE TRACKER."
      : "90 SECONDS. TRACK HER, FIND THE PIECES, ESCAPE.");
    startAudio();
  }

  function finishGame(victory, reason = "") {
    if (gameState !== GAME_STATE.PLAYING) return;
    keys.clear();
    lossReason = victory ? "" : reason;
    setGameState(victory ? GAME_STATE.WIN : GAME_STATE.LOSE);
    if (victory) {
      playTone(392, 0.6, "sine", 0.09);
      playTone(494, 0.8, "sine", 0.07, 0.22);
    } else {
      playTone(72, 1.1, "sawtooth", 0.13);
      playTone(47, 1.4, "sine", 0.1, 0.08);
    }
  }

  function togglePause() {
    if (gameState === GAME_STATE.PLAYING) {
      keys.clear();
      setGameState(GAME_STATE.PAUSED);
      return;
    }
    if (gameState === GAME_STATE.PAUSED) {
      setGameState(GAME_STATE.PLAYING);
      lastFrame = performance.now();
      accumulator = 0;
      keys.clear();
    }
  }

  function isLit(x, y) {
    if (!flashlight) return false;
    const dx = x - player.x;
    const dy = y - player.y;
    const distance = Math.hypot(dx, dy);
    if (distance > 290) return false;
    const targetAngle = Math.atan2(dy, dx);
    const difference = Math.atan2(Math.sin(targetAngle - player.angle), Math.cos(targetAngle - player.angle));
    return Math.abs(difference) < 0.42;
  }

  function roomAt(x, y) {
    const west = x < DIVIDER.x;
    const north = y < DIVIDER.y;
    return north ? (west ? "NW" : "NE") : (west ? "SW" : "SE");
  }

  function chooseLevel2Waypoint(fromRoom) {
    const adjacentRooms = ROOM_LINKS
      .filter(link => link.a === fromRoom || link.b === fromRoom)
      .map(link => link.a === fromRoom ? link.b : link.a);
    const targetRoom = adjacentRooms[Math.floor(Math.random() * adjacentRooms.length)];
    const candidates = TOY_PATROL_PATTERNS.flat().filter(waypoint => waypoint.room === targetRoom);
    return { ...candidates[Math.floor(Math.random() * candidates.length)] };
  }

  function targetWithinRoom(room, x, y, radius) {
    const west = room === "NW" || room === "SW";
    const north = room === "NW" || room === "NE";
    const left = west ? ROOM.left + radius + 2 : DIVIDER.x + DIVIDER.thickness / 2 + radius;
    const right = west ? DIVIDER.x - DIVIDER.thickness / 2 - radius : ROOM.right - radius - 2;
    const top = north ? ROOM.top + radius + 2 : DIVIDER.y + DIVIDER.thickness / 2 + radius;
    const bottom = north ? DIVIDER.y - DIVIDER.thickness / 2 - radius : ROOM.bottom - radius - 2;
    return {
      x: Math.max(left, Math.min(x, right)),
      y: Math.max(top, Math.min(y, bottom))
    };
  }

  function resetMovingBlockers() {
    movingBlockers.forEach(blocker => {
      blocker.x = blocker.homeX;
      blocker.y = blocker.homeY;
      blocker.direction = Math.random() < 0.5 ? -1 : 1;
      blocker.soundCooldown = 0;
    });
  }

  function routeBetweenRooms(start, destination) {
    if (start === destination) return [];
    const queue = [{ room: start, route: [] }];
    const visited = new Set([start]);
    for (let index = 0; index < queue.length; index++) {
      const current = queue[index];
      for (const link of ROOM_LINKS) {
        const nextRoom = link.a === current.room ? link.b : link.b === current.room ? link.a : null;
        if (!nextRoom || visited.has(nextRoom)) continue;
        const route = [...current.route, { link, nextRoom }];
        if (nextRoom === destination) return route;
        visited.add(nextRoom);
        queue.push({ room: nextRoom, route });
      }
    }
    return [];
  }

  function doorwayTarget(link, nextRoom) {
    const offset = 28;
    if (link.axis === "vertical") {
      const east = nextRoom === "NE" || nextRoom === "SE";
      return { x: link.x + (east ? offset : -offset), y: link.y };
    }
    const south = nextRoom === "SW" || nextRoom === "SE";
    return { x: link.x, y: link.y + (south ? offset : -offset) };
  }

  function targetInRoom(entity, destinationRoom, destination, radius) {
    const currentRoom = roomAt(entity.x, entity.y);
    if (currentRoom === destinationRoom) return destination;
    const route = routeBetweenRooms(currentRoom, destinationRoom);
    if (!route.length) return destination;

    const { link, nextRoom } = route[0];
    const tolerance = DIVIDER.passageHalfWidth - radius - 2;
    if (link.axis === "vertical" && Math.abs(entity.y - link.y) > tolerance) {
      return { x: entity.x, y: link.y };
    }
    if (link.axis === "horizontal" && Math.abs(entity.x - link.x) > tolerance) {
      return { x: link.x, y: entity.y };
    }
    return doorwayTarget(link, nextRoom);
  }

  function circleIntersectsRect(x, y, radius, rect) {
    const nearestX = Math.max(rect.x, Math.min(x, rect.x + rect.w));
    const nearestY = Math.max(rect.y, Math.min(y, rect.y + rect.h));
    return (x - nearestX) ** 2 + (y - nearestY) ** 2 < radius ** 2;
  }

  function canOccupy(x, y, radius, otherEntity = null, ignoredBlocker = null) {
    if (x < ROOM.left + radius + 2 || x > ROOM.right - radius - 2 ||
        y < ROOM.top + radius - 1 || y > ROOM.bottom - radius - 2) return false;

    for (const item of furniture) {
      if (circleIntersectsRect(x, y, radius + 1, item)) return false;
    }

    if (currentLevel === 2) {
      for (const blocker of movingBlockers) {
        if (blocker === ignoredBlocker) continue;
        const rect = {
          x: blocker.x - blocker.radius,
          y: blocker.y - blocker.radius,
          w: blocker.radius * 2,
          h: blocker.radius * 2
        };
        if (circleIntersectsRect(x, y, radius, rect)) return false;
      }
    }

    if (otherEntity) {
      const otherRadius = otherEntity === player ? PLAYER_RADIUS : DOLL_RADIUS;
      if (Math.hypot(x - otherEntity.x, y - otherEntity.y) < radius + otherRadius) return false;
    }

    const wallHalf = DIVIDER.thickness / 2;
    const overlapsVerticalWall = x + radius > DIVIDER.x - wallHalf && x - radius < DIVIDER.x + wallHalf;
    if (overlapsVerticalWall) {
      const exitUnlocked = fragments.every(fragment => fragment.collected) &&
        correctTrackCount >= LEVEL2_REQUIRED_TRACKS;
      const verticalDoors = exitUnlocked
        ? [...VERTICAL_PASSAGES, ROOM.top + 28]
        : VERTICAL_PASSAGES;
      const alignedWithDoor = verticalDoors.some(doorY =>
        Math.abs(y - doorY) <= DIVIDER.passageHalfWidth - radius
      );
      if (!alignedWithDoor) return false;
    }

    const overlapsHorizontalWall = y + radius > DIVIDER.y - wallHalf && y - radius < DIVIDER.y + wallHalf;
    if (overlapsHorizontalWall) {
      const alignedWithDoor = HORIZONTAL_PASSAGES.some(doorX =>
        Math.abs(x - doorX) <= DIVIDER.passageHalfWidth - radius
      );
      if (!alignedWithDoor) return false;
    }
    return true;
  }

  function segmentIsClear(start, end, radius) {
    const distance = Math.hypot(end.x - start.x, end.y - start.y);
    const steps = Math.ceil(distance / 8);
    for (let step = 1; step <= steps; step++) {
      const progress = step / steps;
      if (!canOccupy(
        start.x + (end.x - start.x) * progress,
        start.y + (end.y - start.y) * progress,
        radius
      )) return false;
    }
    return true;
  }

  function targetAroundFurniture(entity, target, radius) {
    if (segmentIsClear(entity, target, radius)) return target;

    const nodes = [{ x: entity.x, y: entity.y }];
    const cornerPadding = radius + 4;
    const obstacles = currentLevel === 2
      ? furniture.concat(movingBlockers.map(blocker => ({
        x: blocker.x - blocker.radius,
        y: blocker.y - blocker.radius,
        w: blocker.radius * 2,
        h: blocker.radius * 2
      })))
      : furniture;
    obstacles.forEach(item => {
      [
        { x: item.x - cornerPadding, y: item.y - cornerPadding },
        { x: item.x + item.w + cornerPadding, y: item.y - cornerPadding },
        { x: item.x - cornerPadding, y: item.y + item.h + cornerPadding },
        { x: item.x + item.w + cornerPadding, y: item.y + item.h + cornerPadding }
      ].forEach(point => {
        if (canOccupy(point.x, point.y, radius)) nodes.push(point);
      });
    });
    const targetIndex = nodes.push(target) - 1;
    const graph = nodes.map(() => []);
    for (let first = 0; first < nodes.length; first++) {
      for (let second = first + 1; second < nodes.length; second++) {
        if (!segmentIsClear(nodes[first], nodes[second], radius)) continue;
        const distance = Math.hypot(nodes[first].x - nodes[second].x, nodes[first].y - nodes[second].y);
        graph[first].push({ index: second, distance });
        graph[second].push({ index: first, distance });
      }
    }

    const distances = nodes.map(() => Infinity);
    const previous = nodes.map(() => -1);
    const visited = nodes.map(() => false);
    distances[0] = 0;
    for (let count = 0; count < nodes.length; count++) {
      let current = -1;
      for (let index = 0; index < nodes.length; index++) {
        if (!visited[index] && (current === -1 || distances[index] < distances[current])) current = index;
      }
      if (current === -1 || distances[current] === Infinity || current === targetIndex) break;
      visited[current] = true;
      graph[current].forEach(edge => {
        const distance = distances[current] + edge.distance;
        if (distance < distances[edge.index]) {
          distances[edge.index] = distance;
          previous[edge.index] = current;
        }
      });
    }

    let next = targetIndex;
    while (previous[next] !== 0 && previous[next] !== -1) next = previous[next];
    return previous[next] === 0 ? nodes[next] : target;
  }

  function moveEntity(entity, deltaX, deltaY, radius) {
    const otherEntity = entity === player ? doll : entity === doll ? player : null;
    const nextX = entity.x + deltaX;
    if (canOccupy(nextX, entity.y, radius, otherEntity)) entity.x = nextX;
    const nextY = entity.y + deltaY;
    if (canOccupy(entity.x, nextY, radius, otherEntity)) entity.y = nextY;
  }

  function updateMovingBlockers(delta) {
    if (currentLevel !== 2) return;
    movingBlockers.forEach(blocker => {
      blocker.soundCooldown = Math.max(0, blocker.soundCooldown - delta);
      const distance = blocker.speed * delta * blocker.direction;
      const nextX = blocker.x + (blocker.axis === "x" ? distance : 0);
      const nextY = blocker.y + (blocker.axis === "y" ? distance : 0);
      const reachedLimit = blocker.axis === "x"
        ? nextX < blocker.min || nextX > blocker.max
        : nextY < blocker.min || nextY > blocker.max;
      const hitsPlayer = Math.hypot(nextX - player.x, nextY - player.y) < blocker.radius + PLAYER_RADIUS;
      const hitsToy = Math.hypot(nextX - doll.x, nextY - doll.y) < blocker.radius + DOLL_RADIUS;
      if ((hitsPlayer || hitsToy) && blocker.soundCooldown === 0) {
        playTone(64, 0.12, "sawtooth", 0.04);
        blocker.soundCooldown = 0.7;
      }
      if (reachedLimit || hitsPlayer || hitsToy || !canOccupy(nextX, nextY, blocker.radius, null, blocker)) {
        blocker.direction *= -1;
        return;
      }
      blocker.x = nextX;
      blocker.y = nextY;
    });
  }

  function moveToy(delta, playerRoom, collectedCount) {
    const training = currentLevel === 1;
    const dx = player.x - doll.x;
    const dy = player.y - doll.y;
    const distance = Math.hypot(dx, dy);
    const dollRoom = roomAt(doll.x, doll.y);
    const sameRoom = dollRoom === playerRoom;
    const frozen = flashlight && sameRoom && distance < 320 && isLit(doll.x, doll.y);
    if (frozen) {
      setToyMode(TOY_MODE.FROZEN);
      doll.speed = 0;
      return { distance, sameRoom, frozen };
    }

    const mode = training
      ? TOY_MODE.PATROL
      : collectedCount === fragments.length
        ? TOY_MODE.HUNT
        : sameRoom && distance < LEVEL2_AI.huntRange
          ? TOY_MODE.HUNT
          : distance < LEVEL2_AI.stalkRange
            ? TOY_MODE.STALK
            : TOY_MODE.PATROL;
    if (mode !== dollMode) {
      patrolPause = 0;
      if (!training && mode === TOY_MODE.PATROL) {
        patrolTarget = chooseLevel2Waypoint(dollRoom);
      }
      setToyMode(mode);
    }

    let target;
    let speed;
    if (mode === TOY_MODE.PATROL) {
      const waypoint = training ? TOY_TRAINING_ROUTE[patrolIndex] : patrolTarget;
      const atWaypoint = roomAt(doll.x, doll.y) === waypoint.room &&
        Math.hypot(waypoint.x - doll.x, waypoint.y - doll.y) < 14;
      if (atWaypoint) {
        if (patrolPause === 0) {
          patrolPause = training
            ? 1.5 + (patrolIndex % 2) * 0.4
            : 0.08 + Math.random() * 0.28;
        }
        patrolPause = Math.max(0, patrolPause - delta);
        doll.speed = 0;
        if (patrolPause === 0) {
          if (training) {
            patrolIndex = (patrolIndex + 1) % TOY_TRAINING_ROUTE.length;
          } else {
            patrolTarget = chooseLevel2Waypoint(waypoint.room);
          }
        }
        return { distance, sameRoom, frozen: false };
      }
      patrolPause = 0;
      target = targetInRoom(doll, waypoint.room, waypoint, DOLL_RADIUS);
      speed = training ? 18 : LEVEL2_AI.patrolSpeed;
    } else {
      patrolPause = 0;
      if (dollSwerveTimer <= 0) {
        dollSwerveTimer = 0.35 + Math.random() * 0.6;
        dollSwerveDirection = Math.random() < 0.5 ? -1 : 1;
      }
      dollSwerveTimer -= delta;
      const offset = mode === TOY_MODE.HUNT ? 42 : 28;
      const swerveTarget = targetWithinRoom(
        playerRoom,
        player.x - (dy / Math.max(distance, 1)) * offset * dollSwerveDirection,
        player.y + (dx / Math.max(distance, 1)) * offset * dollSwerveDirection,
        DOLL_RADIUS
      );
      target = targetInRoom(doll, playerRoom, swerveTarget, DOLL_RADIUS);
      speed = mode === TOY_MODE.HUNT ? LEVEL2_AI.huntSpeed : LEVEL2_AI.stalkSpeed;
    }

    target = targetAroundFurniture(doll, target, DOLL_RADIUS);
    const targetX = target.x - doll.x;
    const targetY = target.y - doll.y;
    const targetDistance = Math.hypot(targetX, targetY);
    if (targetDistance > 0) {
      doll.angle = Math.atan2(targetY, targetX);
      const step = Math.min(speed * delta, targetDistance);
      const previousX = doll.x;
      const previousY = doll.y;
      moveEntity(doll, targetX / targetDistance * step, targetY / targetDistance * step, DOLL_RADIUS);
      doll.speed = Math.hypot(doll.x - previousX, doll.y - previousY) > 0.001 ? 1 : 0;
    } else {
      doll.speed = 0;
    }
    return { distance, sameRoom, frozen: false };
  }

  function update(delta) {
    elapsed += delta;
    if (currentLevel === 2 && elapsed >= LEVEL2_TIME_LIMIT_SECONDS) {
      elapsed = LEVEL2_TIME_LIMIT_SECONDS;
      updateHud();
      finishGame(false, "timeout");
      return;
    }
    if (currentLevel === 2) {
      const remaining = Math.max(0, Math.ceil(LEVEL2_TIME_LIMIT_SECONDS - elapsed));
      if ([30, 10, 5].includes(remaining) && remaining !== lastTimerWarning) {
        playTone(remaining <= 10 ? 88 : 124, 0.16, "triangle", remaining <= 10 ? 0.06 : 0.035);
        lastTimerWarning = remaining;
      }
      if (trackWindowActive) {
        trackWindowRemaining = Math.max(0, trackWindowRemaining - delta);
        if (trackWindowRemaining <= 0) trackWindowActive = false;
        if (!trackWindowWarningPlayed && trackWindowActive && trackWindowRemaining <= 2 &&
            lastScoredDollVisit !== dollRoomVisit) {
          playTone(240, 0.08, "square", 0.035);
          trackWindowWarningPlayed = true;
        }
      }
    }
    updateMovingBlockers(delta);
    const moveX = (keys.has("ArrowRight") || keys.has("d") ? 1 : 0) - (keys.has("ArrowLeft") || keys.has("a") ? 1 : 0);
    const moveY = (keys.has("ArrowDown") || keys.has("s") ? 1 : 0) - (keys.has("ArrowUp") || keys.has("w") ? 1 : 0);
    const length = Math.hypot(moveX, moveY);
    if (length > 0) {
      const normalizedX = moveX / length;
      const normalizedY = moveY / length;
      const previousX = player.x;
      const previousY = player.y;
      moveEntity(player, normalizedX * 155 * delta, normalizedY * 155 * delta, PLAYER_RADIUS);
      player.angle = Math.atan2(normalizedY, normalizedX);
      player.speed = Math.hypot(player.x - previousX, player.y - previousY) > 0.001 ? 1 : 0;
    } else {
      player.speed = 0;
    }
    const playerRoom = roomAt(player.x, player.y);
    if (playerRoom !== currentPlayerRoom) {
      currentPlayerRoom = playerRoom;
      canvasWrap.dataset.playerRoom = playerRoom;
      playerRoomName.textContent = ROOM_NAMES[playerRoom];
      if (playerRoom === currentDollRoom) {
        if (currentLevel === 2 && (!trackWindowActive || trackWindowRemaining <= 0)) {
          showToast("TRACK WINDOW CLOSED. WAIT FOR HER NEXT MOVE.", "incorrect");
          playTone(116, 0.22, "sawtooth", 0.035);
        } else if (lastScoredDollVisit !== dollRoomVisit) {
          correctTrackCount += 1;
          score += 100;
          lastScoredDollVisit = dollRoomVisit;
          updateHud();
          playTone(523.25, 0.2, "sine", 0.055);
          playTone(783.99, 0.28, "triangle", 0.04, 0.12);
          const scoreBadge = scoreValue.parentElement;
          scoreBadge.classList.remove("score-pop");
          requestAnimationFrame(() => scoreBadge.classList.add("score-pop"));
          if (currentLevel === 1 && correctTrackCount >= LEVEL1_REQUIRED_TRACKS) {
            finishGame(true);
            return;
          }
          showToast("CORRECT TRACK. +100 POINTS.", "correct");
        } else {
          showToast(`CORRECT TRACK. ${ROOM_NAMES[playerRoom]}.`, "correct");
        }
      } else {
        showToast(`INCORRECT TRACK. TOY IS IN ${ROOM_NAMES[currentDollRoom]}.`, "incorrect");
      }
    }

    const collectedCount = fragments.filter(fragment => fragment.collected).length;
    if (currentLevel === 2) {
      if (collectedCount < fragments.length) {
        fragments.forEach(fragment => {
          if (!fragment.collected && Math.hypot(fragment.x - player.x, fragment.y - player.y) < 27) {
            fragment.collected = true;
            playTone(660, 0.26, "sine", 0.08);
            playTone(880, 0.4, "sine", 0.055, 0.09);
            showToast(["A PIECE OF THE MUSIC BOX.", "THE LULLABY REMEMBERS.", "THE DOOR IS OPEN. RUN."][fragments.filter(item => item.collected).length - 1]);
            updateHud();
          }
        });
      } else {
        const atExit = player.x > 440 && player.x < 520 && player.y < ROOM.top + 40;
        if (atExit && correctTrackCount >= LEVEL2_REQUIRED_TRACKS) {
          finishGame(true);
          return;
        }
        if (atExit && !exitHintShown) {
          showToast(`TRACK THE TOY ${correctTrackCount}/${LEVEL2_REQUIRED_TRACKS} TIMES FIRST.`);
          exitHintShown = true;
        } else if (!atExit) {
          exitHintShown = false;
        }
      }
    }

    const { distance, sameRoom, frozen } = moveToy(delta, playerRoom, collectedCount);
    const updatedDollRoom = roomAt(doll.x, doll.y);
    if (updatedDollRoom !== currentDollRoom) {
      currentDollRoom = updatedDollRoom;
      dollRoomVisit += 1;
      canvasWrap.dataset.dollRoom = currentDollRoom;
      updateToyTracker(currentDollRoom);
    }

    if (currentLevel === 1) exposure = 0;
    else if (sameRoom && distance < 52 && !frozen) exposure += delta;
    else exposure = Math.max(0, exposure - delta * 1.6);
    if (currentLevel === 2 && exposure > 3.1) {
      finishGame(false);
      return;
    }

    if (currentLevel === 2 && sameRoom && distance < 210 && elapsed - lastHeartbeat > Math.max(0.48, distance / 270)) {
      playTone(48, 0.17, "sine", Math.max(0.018, 0.11 - distance / 2400));
      lastHeartbeat = elapsed;
    }
    if (currentLevel === 2 && doll.speed > 0) {
      toySoundTimer -= delta;
      if (toySoundTimer <= 0) {
        toySoundTimer = sameRoom ? 0.58 : 1.05;
        playTone(distance < 190 ? 92 : 138, 0.075, "triangle", distance < 190 ? 0.042 : 0.024);
        if (distance < 130) playTone(612, 0.06, "sine", 0.018, 0.08);
      }
    } else {
      toySoundTimer = 0.25;
    }
    if (currentLevel === 2 && sameRoom && distance < 125) shake = Math.min(3, shake + delta * 3);
    else shake = Math.max(0, shake - delta * 2);
    const hudInterval = currentLevel === 2 ? 1 : 8;
    if (Math.floor(elapsed / hudInterval) !== Math.floor((elapsed - delta) / hudInterval)) updateHud();
  }

  function drawWindow(x, y, width, height) {
    ctx.fillStyle = "#171417";
    ctx.fillRect(x - 5, y - 4, width + 10, height + 9);
    ctx.fillStyle = "#30262a";
    ctx.fillRect(x, y, width, height);
    const glass = ctx.createLinearGradient(x, y, x + width, y + height);
    glass.addColorStop(0, "#293139");
    glass.addColorStop(0.55, "#14191e");
    glass.addColorStop(1, "#32191f");
    ctx.fillStyle = glass;
    ctx.fillRect(x + 5, y + 5, width - 10, height - 10);
    ctx.strokeStyle = "#756064";
    ctx.lineWidth = 2;
    ctx.strokeRect(x, y, width, height);
    ctx.strokeStyle = "#59484c";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(x + width / 2, y + 4);
    ctx.lineTo(x + width / 2, y + height - 4);
    ctx.moveTo(x + 4, y + height / 2);
    ctx.lineTo(x + width - 4, y + height / 2);
    ctx.stroke();
    ctx.strokeStyle = "#c3a6a755";
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(x + width * 0.67, y + 5);
    ctx.lineTo(x + width * 0.59, y + height * 0.42);
    ctx.lineTo(x + width * 0.75, y + height * 0.62);
    ctx.lineTo(x + width * 0.7, y + height - 5);
    ctx.stroke();
    ctx.fillStyle = "#352226";
    ctx.fillRect(x - 5, y + 2, 8, height - 2);
    ctx.fillRect(x + width - 3, y + 2, 8, height - 2);
  }

  function drawCobweb(x, y, radius, startAngle, endAngle) {
    ctx.save();
    ctx.strokeStyle = "#c5b5b31c";
    ctx.lineWidth = 1;
    for (let spoke = 0; spoke <= 4; spoke++) {
      const angle = startAngle + (endAngle - startAngle) * spoke / 4;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x + Math.cos(angle) * radius, y + Math.sin(angle) * radius);
      ctx.stroke();
    }
    for (let ring = 1; ring <= 4; ring++) {
      ctx.beginPath();
      ctx.arc(x, y, radius * ring / 5, startAngle, endAngle);
      ctx.stroke();
    }
    ctx.restore();
  }

  function drawRug(x, y, width, height) {
    ctx.fillStyle = "#161114";
    roundedRect(x, y, width, height, 8);
    ctx.fill();
    ctx.strokeStyle = "#76525b";
    ctx.lineWidth = 3;
    ctx.stroke();
    ctx.strokeStyle = "#9a71784a";
    ctx.lineWidth = 1;
    ctx.strokeRect(x + 9, y + 9, width - 18, height - 18);
    for (let stripe = 0; stripe < Math.floor(width / 24); stripe++) {
      ctx.fillStyle = stripe % 2 ? "#a2767b" : "#67424a";
      ctx.fillRect(x + 8 + stripe * 24, y + 4, 12, 3);
    }
  }

  function drawWallSegment(x1, y1, x2, y2) {
    ctx.lineCap = "square";
    ctx.beginPath();
    ctx.strokeStyle = "#080709";
    ctx.lineWidth = 19;
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
    ctx.stroke();
    ctx.beginPath();
    ctx.strokeStyle = "#463238";
    ctx.lineWidth = 13;
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
    ctx.stroke();
    ctx.beginPath();
    ctx.strokeStyle = "#92747a66";
    ctx.lineWidth = 2;
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
    ctx.stroke();
    ctx.lineCap = "butt";
  }

  function drawPassage(x, y, vertical) {
    ctx.fillStyle = "#0b090c";
    if (vertical) ctx.fillRect(x - 8, y - 31, 16, 62);
    else ctx.fillRect(x - 31, y - 8, 62, 16);

    const portal = ctx.createLinearGradient(vertical ? x - 8 : x, vertical ? y : y - 8, vertical ? x + 8 : x, vertical ? y : y + 8);
    portal.addColorStop(0, "#191116");
    portal.addColorStop(0.5, "#331820");
    portal.addColorStop(1, "#100d12");
    ctx.fillStyle = portal;
    if (vertical) ctx.fillRect(x - 6, y - 29, 12, 58);
    else ctx.fillRect(x - 29, y - 6, 58, 12);

    ctx.strokeStyle = "#9a737b";
    ctx.lineWidth = 3;
    ctx.beginPath();
    if (vertical) {
      ctx.moveTo(x - 12, y - 34);
      ctx.lineTo(x - 12, y + 34);
      ctx.moveTo(x + 12, y - 34);
      ctx.lineTo(x + 12, y + 34);
      ctx.moveTo(x - 14, y - 34);
      ctx.lineTo(x + 14, y - 34);
      ctx.moveTo(x - 14, y + 34);
      ctx.lineTo(x + 14, y + 34);
    } else {
      ctx.moveTo(x - 34, y - 12);
      ctx.lineTo(x + 34, y - 12);
      ctx.moveTo(x - 34, y + 12);
      ctx.lineTo(x + 34, y + 12);
      ctx.moveTo(x - 34, y - 14);
      ctx.lineTo(x - 34, y + 14);
      ctx.moveTo(x + 34, y - 14);
      ctx.lineTo(x + 34, y + 14);
    }
    ctx.stroke();

    ctx.fillStyle = "#51343b";
    ctx.strokeStyle = "#a17d7d";
    ctx.lineWidth = 1;
    ctx.beginPath();
    if (vertical) {
      ctx.moveTo(x - 7, y - 28);
      ctx.lineTo(x - 22, y - 19);
      ctx.lineTo(x - 22, y + 19);
      ctx.lineTo(x - 7, y + 28);
    } else {
      ctx.moveTo(x - 28, y - 7);
      ctx.lineTo(x - 19, y - 22);
      ctx.lineTo(x + 19, y - 22);
      ctx.lineTo(x + 28, y - 7);
    }
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = "#c3a08a";
    ctx.beginPath();
    ctx.arc(vertical ? x - 12 : x + 19, vertical ? y : y - 12, 1.8, 0, Math.PI * 2);
    ctx.fill();
  }

  function drawRoom() {
    ctx.clearRect(0, 0, WIDTH, HEIGHT);
    const backdrop = ctx.createLinearGradient(0, 0, WIDTH, HEIGHT);
    backdrop.addColorStop(0, "#100d10");
    backdrop.addColorStop(0.5, "#08080a");
    backdrop.addColorStop(1, "#170d11");
    ctx.fillStyle = backdrop;
    ctx.fillRect(0, 0, WIDTH, HEIGHT);
    const ambientGlow = ctx.createRadialGradient(WIDTH / 2, HEIGHT / 2, 20, WIDTH / 2, HEIGHT / 2, 470);
    ambientGlow.addColorStop(0, "rgba(112, 25, 38, 0.2)");
    ambientGlow.addColorStop(1, "rgba(18, 10, 13, 0)");
    ctx.fillStyle = ambientGlow;
    ctx.fillRect(0, 0, WIDTH, HEIGHT);
    ctx.fillStyle = "#050506";
    ctx.fillRect(ROOM.left - 10, ROOM.top - 9, ROOM.right - ROOM.left + 20, ROOM.bottom - ROOM.top + 18);
    const floor = ctx.createLinearGradient(ROOM.left, ROOM.top, ROOM.right, ROOM.bottom);
    floor.addColorStop(0, "#211b1d");
    floor.addColorStop(0.5, "#141215");
    floor.addColorStop(1, "#1c1518");
    ctx.fillStyle = floor;
    ctx.fillRect(ROOM.left, ROOM.top, ROOM.right - ROOM.left, ROOM.bottom - ROOM.top);
    ctx.save();
    ctx.beginPath();
    ctx.rect(ROOM.left + 10, ROOM.top + 10, ROOM.right - ROOM.left - 20, ROOM.bottom - ROOM.top - 20);
    ctx.clip();
    for (let y = ROOM.top + 35, row = 0; y < ROOM.bottom - 5; y += 37, row++) {
      ctx.strokeStyle = "#9d85801c";
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(ROOM.left + 11, y);
      ctx.lineTo(ROOM.right - 11, y);
      ctx.stroke();
      const seamOffset = row % 2 ? 44 : 112;
      for (let x = ROOM.left + seamOffset; x < ROOM.right; x += 152) {
        ctx.strokeStyle = "#05050766";
        ctx.beginPath();
        ctx.moveTo(x, y - 36);
        ctx.lineTo(x, y);
        ctx.stroke();
      }
      for (let plank = 0; plank < 4; plank++) {
        const grainX = ROOM.left + 28 + ((row * 127 + plank * 193) % 735);
        ctx.strokeStyle = "#c0a1a00b";
        ctx.beginPath();
        ctx.moveTo(grainX, y - 7);
        ctx.lineTo(grainX + 17 + plank * 3, y - 7);
        ctx.stroke();
      }
    }
    ctx.restore();
    ctx.fillStyle = "#7b35400b";
    ctx.fillRect(ROOM.left + 12, ROOM.top + 12, DIVIDER.x - ROOM.left - 12, DIVIDER.y - ROOM.top - 12);
    ctx.fillStyle = "#64717d09";
    ctx.fillRect(DIVIDER.x, ROOM.top + 12, ROOM.right - DIVIDER.x - 12, DIVIDER.y - ROOM.top - 12);
    ctx.fillStyle = "#6970780a";
    ctx.fillRect(ROOM.left + 12, DIVIDER.y, DIVIDER.x - ROOM.left - 12, ROOM.bottom - DIVIDER.y - 12);
    ctx.fillStyle = "#7b35400b";
    ctx.fillRect(DIVIDER.x, DIVIDER.y, ROOM.right - DIVIDER.x - 12, ROOM.bottom - DIVIDER.y - 12);
    drawRug(271, 181, 151, 83);
    drawRug(538, 181, 151, 83);
    drawRug(271, 412, 151, 83);
    drawRug(538, 412, 151, 83);

    ctx.fillStyle = "#21191d";
    ctx.fillRect(ROOM.left + 8, ROOM.top + 8, ROOM.right - ROOM.left - 16, 38);
    ctx.fillStyle = "#4a343a";
    ctx.fillRect(ROOM.left + 9, ROOM.top + 11, ROOM.right - ROOM.left - 18, 2);
    ctx.fillStyle = "#100e11";
    ctx.fillRect(ROOM.left + 9, ROOM.top + 42, ROOM.right - ROOM.left - 18, 4);
    for (let x = ROOM.left + 18; x < ROOM.right - 18; x += 46) {
      if (x > 425 && x < 535) continue;
      ctx.strokeStyle = "#a58a8717";
      ctx.strokeRect(x, ROOM.top + 16, 31, 22);
      ctx.fillStyle = "#705b5e";
      ctx.fillRect(x + 4, ROOM.top + 20, 2, 2);
      ctx.fillRect(x + 25, ROOM.top + 32, 2, 2);
    }

    ctx.strokeStyle = "#594349";
    ctx.lineWidth = 15;
    ctx.strokeRect(ROOM.left, ROOM.top, ROOM.right - ROOM.left, ROOM.bottom - ROOM.top);
    ctx.strokeStyle = "#94777b55";
    ctx.lineWidth = 2;
    ctx.strokeRect(ROOM.left + 10, ROOM.top + 10, ROOM.right - ROOM.left - 20, ROOM.bottom - ROOM.top - 20);
    ctx.strokeStyle = "#09080a";
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.moveTo(ROOM.left + 13, ROOM.bottom - 28);
    ctx.lineTo(ROOM.right - 13, ROOM.bottom - 28);
    ctx.moveTo(ROOM.left + 13, ROOM.top + 50);
    ctx.lineTo(ROOM.left + 13, ROOM.bottom - 28);
    ctx.moveTo(ROOM.right - 13, ROOM.top + 50);
    ctx.lineTo(ROOM.right - 13, ROOM.bottom - 28);
    ctx.stroke();
    ctx.strokeStyle = "#73575c";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(ROOM.left + 13, ROOM.bottom - 31);
    ctx.lineTo(ROOM.right - 13, ROOM.bottom - 31);
    ctx.stroke();

    const verticalSegments = [
      [ROOM.top + 8, VERTICAL_PASSAGES[0] - DIVIDER.passageHalfWidth],
      [VERTICAL_PASSAGES[0] + DIVIDER.passageHalfWidth, VERTICAL_PASSAGES[1] - DIVIDER.passageHalfWidth],
      [VERTICAL_PASSAGES[1] + DIVIDER.passageHalfWidth, ROOM.bottom - 8]
    ];
    verticalSegments.forEach(([start, end]) => drawWallSegment(DIVIDER.x, start, DIVIDER.x, end));
    const horizontalSegments = [
      [ROOM.left + 8, HORIZONTAL_PASSAGES[0] - DIVIDER.passageHalfWidth],
      [HORIZONTAL_PASSAGES[0] + DIVIDER.passageHalfWidth, HORIZONTAL_PASSAGES[1] - DIVIDER.passageHalfWidth],
      [HORIZONTAL_PASSAGES[1] + DIVIDER.passageHalfWidth, ROOM.right - 8]
    ];
    horizontalSegments.forEach(([start, end]) => drawWallSegment(start, DIVIDER.y, end, DIVIDER.y));
    VERTICAL_PASSAGES.forEach(y => drawPassage(DIVIDER.x, y, true));
    HORIZONTAL_PASSAGES.forEach(x => drawPassage(x, DIVIDER.y, false));

    drawWindow(275, ROOM.top + 12, 109, 27);
    drawWindow(576, ROOM.top + 12, 109, 27);

    const doorOpen = currentLevel === 2 &&
      fragments.every(fragment => fragment.collected) &&
      correctTrackCount >= LEVEL2_REQUIRED_TRACKS;
    ctx.fillStyle = "#09080a";
    roundedRect(439, ROOM.top - 7, 82, 75, 4);
    ctx.fill();
    ctx.strokeStyle = doorOpen ? "#b44754" : "#80676a";
    ctx.lineWidth = 3;
    ctx.stroke();
    ctx.fillStyle = doorOpen ? "#09080b" : "#342528";
    roundedRect(446, ROOM.top - 2, 68, 65, 2);
    ctx.fill();
    ctx.strokeStyle = "#79585d";
    ctx.lineWidth = 1;
    ctx.stroke();
    if (doorOpen) {
      const doorway = ctx.createLinearGradient(446, ROOM.top, 514, ROOM.top + 60);
      doorway.addColorStop(0, "#571e2c");
      doorway.addColorStop(0.5, "#100b10");
      doorway.addColorStop(1, "#7c2938");
      ctx.fillStyle = doorway;
      ctx.fillRect(450, ROOM.top + 2, 60, 57);
      ctx.fillStyle = "#e39a9650";
      ctx.beginPath();
      ctx.ellipse(480, ROOM.top + 48, 18, 5, 0, 0, Math.PI * 2);
      ctx.fill();
    } else {
      ctx.strokeStyle = "#120f12";
      ctx.strokeRect(453, ROOM.top + 5, 26, 23);
      ctx.strokeRect(481, ROOM.top + 5, 26, 23);
      ctx.strokeRect(453, ROOM.top + 32, 26, 24);
      ctx.strokeRect(481, ROOM.top + 32, 26, 24);
      ctx.fillStyle = "#b29b7b";
      ctx.beginPath();
      ctx.arc(504, ROOM.top + 33, 2.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = "#a48b70";
      ctx.strokeRect(478, ROOM.top + 27, 12, 11);
      ctx.beginPath();
      ctx.arc(484, ROOM.top + 27, 4, Math.PI, 0);
      ctx.stroke();
    }
    ctx.fillStyle = doorOpen ? "#d28b8b" : "#bd9d9d";
    ctx.font = "9px monospace";
    ctx.textAlign = "center";
    ctx.fillText(currentLevel === 1 ? "TRAINING" : doorOpen ? "ESCAPE" : "SEALED", 480, ROOM.top - 10);
    ctx.textAlign = "left";

    furniture.forEach((item, index) => {
      ctx.fillStyle = "#0008";
      roundedRect(item.x + 6, item.y + 9, item.w, item.h, 5);
      ctx.fill();
      ctx.fillStyle = item.color;
      roundedRect(item.x, item.y, item.w, item.h, index === 2 || index === 3 ? 9 : 3);
      ctx.fill();
      ctx.strokeStyle = "#80646a";
      ctx.lineWidth = 2;
      ctx.stroke();
      if (index === 0) {
        ctx.fillStyle = "#533b40";
        ctx.fillRect(item.x - 4, item.y - 5, item.w + 8, 8);
        ctx.fillStyle = "#49353a";
        ctx.fillRect(item.x + 5, item.y + 8, item.w - 10, item.h - 14);
        ctx.strokeStyle = "#876b6e";
        ctx.lineWidth = 1;
        for (let drawer = 0; drawer < 3; drawer++) {
          const drawerY = item.y + 12 + drawer * 13;
          ctx.strokeRect(item.x + 11, drawerY, item.w - 22, 11);
          ctx.fillStyle = "#b19987";
          ctx.fillRect(item.x + item.w / 2 - 2, drawerY + 4, 4, 3);
        }
        ctx.fillStyle = "#1b1518";
        ctx.fillRect(item.x + 12, item.y + item.h - 6, 5, 10);
        ctx.fillRect(item.x + item.w - 17, item.y + item.h - 6, 5, 10);
      } else if (index === 1) {
        ctx.fillStyle = "#4c373b";
        ctx.fillRect(item.x - 4, item.y - 5, item.w + 8, 8);
        ctx.strokeStyle = "#8b686c";
        ctx.lineWidth = 1;
        ctx.strokeRect(item.x + 8, item.y + 8, item.w - 16, item.h - 16);
        ctx.beginPath();
        ctx.moveTo(item.x + item.w / 2, item.y + 7);
        ctx.lineTo(item.x + item.w / 2, item.y + item.h - 8);
        ctx.stroke();
        ctx.strokeStyle = "#a48b77";
        ctx.beginPath();
        ctx.moveTo(item.x + 14, item.y + 14);
        ctx.lineTo(item.x + item.w / 2 - 8, item.y + 29);
        ctx.moveTo(item.x + item.w / 2 + 8, item.y + 29);
        ctx.lineTo(item.x + item.w - 14, item.y + 14);
        ctx.stroke();
        ctx.fillStyle = "#c2a38a";
        ctx.fillRect(item.x + item.w / 2 - 5, item.y + item.h / 2, 2, 5);
        ctx.fillRect(item.x + item.w / 2 + 3, item.y + item.h / 2, 2, 5);
      } else if (index === 2 || index === 3) {
        ctx.fillStyle = "#4a363d";
        roundedRect(item.x + 9, item.y + 6, item.w - 18, 48, 7);
        ctx.fill();
        ctx.strokeStyle = "#85666c";
        ctx.lineWidth = 1;
        ctx.stroke();
        ctx.fillStyle = "#342b30";
        roundedRect(item.x + 15, item.y + 45, item.w - 30, 38, 7);
        ctx.fill();
        ctx.strokeStyle = "#72565c";
        ctx.stroke();
        ctx.fillStyle = "#5a4148";
        roundedRect(item.x + 2, item.y + 34, 18, 47, 6);
        ctx.fill();
        roundedRect(item.x + item.w - 20, item.y + 34, 18, 47, 6);
        ctx.fill();
        ctx.fillStyle = "#a9898799";
        ctx.beginPath();
        ctx.arc(item.x + item.w / 2, item.y + 26, 2, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = "#1d171a";
        ctx.fillRect(item.x + 16, item.y + item.h - 5, 6, 11);
        ctx.fillRect(item.x + item.w - 22, item.y + item.h - 5, 6, 11);
      } else {
        ctx.fillStyle = "#514047";
        ctx.fillRect(item.x + 12, item.y + 11, item.w - 24, 8);
        ctx.fillStyle = "#291e23";
        ctx.fillRect(item.x + 17, item.y + 19, item.w - 34, 27);
        ctx.strokeStyle = "#94787b";
        ctx.lineWidth = 1;
        ctx.strokeRect(item.x + 17, item.y + 19, item.w - 34, 27);
        ctx.fillStyle = "#c7a8a1";
        ctx.font = "8px monospace";
        ctx.textAlign = "center";
        ctx.fillText("WIND ME", item.x + item.w / 2, item.y + 35);
        ctx.fillStyle = "#9a7b7b";
        ctx.beginPath();
        ctx.arc(item.x + item.w / 2, item.y + 14, 3, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = "#6f555b";
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.moveTo(item.x + 23, item.y + 19);
        ctx.lineTo(item.x + 21, item.y + item.h + 7);
        ctx.moveTo(item.x + item.w - 23, item.y + 19);
        ctx.lineTo(item.x + item.w - 21, item.y + item.h + 7);
        ctx.stroke();
        ctx.textAlign = "left";
      }
    });

    ctx.fillStyle = "#aa8d90";
    ctx.font = "9px monospace";
    ctx.fillText("THE NURSERY", 105, 257);
    ctx.fillText("THE DOLL ROOM", 691, 257);
    ctx.fillText("THE PLAYROOM", 105, 351);
    ctx.fillText("MOTHER'S ROOM", 691, 351);
    ctx.fillStyle = "#4b353b";
    ctx.beginPath();
    ctx.arc(341, 182, 23, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = "#876d72";
    ctx.lineWidth = 3;
    ctx.stroke();
    ctx.fillStyle = "#18191e";
    ctx.beginPath();
    ctx.arc(341, 182, 17, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = "#a9b0ae44";
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(336, 169);
    ctx.lineTo(341, 180);
    ctx.lineTo(337, 189);
    ctx.moveTo(341, 180);
    ctx.lineTo(351, 184);
    ctx.stroke();

    drawCobweb(ROOM.left + 17, ROOM.top + 17, 39, 0, Math.PI / 2);
    drawCobweb(ROOM.right - 17, ROOM.top + 17, 39, Math.PI / 2, Math.PI);
    drawCobweb(ROOM.left + 18, ROOM.bottom - 18, 31, -Math.PI / 2, 0);
    ctx.strokeStyle = "#b7a3a322";
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(270, 246);
    ctx.lineTo(282, 257);
    ctx.lineTo(278, 270);
    ctx.lineTo(290, 284);
    ctx.moveTo(282, 257);
    ctx.lineTo(299, 251);
    ctx.moveTo(278, 270);
    ctx.lineTo(265, 280);
    ctx.moveTo(672, 302);
    ctx.lineTo(661, 315);
    ctx.lineTo(667, 328);
    ctx.lineTo(656, 339);
    ctx.moveTo(661, 315);
    ctx.lineTo(647, 309);
    ctx.stroke();

    for (let i = 0; i < 7; i++) {
      ctx.fillStyle = i % 2 ? "#aa8588" : "#68434a";
      ctx.fillRect(318 + i * 7, 507, 4, 3);
    }
  }

  function drawBlockerTracks() {
    ctx.save();
    ctx.strokeStyle = "#ad555122";
    ctx.lineWidth = 2;
    ctx.setLineDash([5, 8]);
    movingBlockers.forEach(blocker => {
      ctx.beginPath();
      if (blocker.axis === "x") {
        ctx.moveTo(blocker.min, blocker.y);
        ctx.lineTo(blocker.max, blocker.y);
      } else {
        ctx.moveTo(blocker.x, blocker.min);
        ctx.lineTo(blocker.x, blocker.max);
      }
      ctx.stroke();
    });
    ctx.restore();
  }

  function drawMovingBlocker(blocker, x, y) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(Math.sin(elapsed * 4 + blocker.phase) * 0.07);
    ctx.shadowColor = "#a42432";
    ctx.shadowBlur = 13;
    ctx.fillStyle = "#100c10";
    roundedRect(-15, -15, 30, 30, 4);
    ctx.fill();
    ctx.shadowBlur = 0;
    ctx.strokeStyle = "#a63a46";
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.fillStyle = "#472029";
    ctx.fillRect(-11, -5, 22, 10);
    ctx.fillStyle = "#d26a70";
    ctx.fillRect(-8, -2, 16, 4);
    ctx.fillStyle = "#21151a";
    ctx.fillRect(-12, -12, 5, 3);
    ctx.fillRect(7, 9, 5, 3);
    ctx.restore();
  }

  function drawFragment(fragment, index) {
    if (fragment.collected) return;
    const pulse = 0.72 + Math.sin(elapsed * 3.4 + index) * 0.18;
    ctx.save();
    ctx.translate(fragment.x, fragment.y);
    ctx.rotate(Math.PI / 4);
    ctx.shadowColor = "#edc982";
    ctx.shadowBlur = 17 * pulse;
    ctx.fillStyle = `rgba(238, 202, 139, ${pulse})`;
    roundedRect(-7, -7, 14, 14, 2);
    ctx.fill();
    ctx.shadowBlur = 0;
    ctx.fillStyle = "#6f452c";
    ctx.fillRect(-2, -3, 4, 6);
    ctx.restore();
  }

  function drawCharacter(x, y, angle, isDoll, bob) {
    ctx.save();
    ctx.translate(x, y + (bob || 0));
    ctx.fillStyle = "#0008";
    ctx.beginPath();
    ctx.ellipse(0, 12, 12, 5, 0, 0, Math.PI * 2);
    ctx.fill();
    if (isDoll && dollImage.complete && dollImage.naturalWidth) {
      ctx.rotate(angle - Math.PI / 2);
      ctx.drawImage(dollImage, -22, -28, 44, 55);
    } else if (!isDoll && playerImage.complete && playerImage.naturalWidth) {
      ctx.rotate(angle + Math.PI / 2);
      ctx.drawImage(playerImage, -17, -22, 34, 44);
    } else if (!isDoll) {
      ctx.rotate(angle);
      ctx.fillStyle = "#d7ccb8";
      ctx.beginPath();
      ctx.arc(0, 0, 7, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#48505a";
      roundedRect(-8, 5, 16, 11, 4);
      ctx.fill();
      ctx.fillStyle = "#ece0bf";
      ctx.beginPath();
      ctx.arc(5, -2, 1.4, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  function drawDarkness(renderPlayer) {
    ctx.save();
    ctx.globalCompositeOperation = "multiply";
    const overlay = ctx.createRadialGradient(renderPlayer.x, renderPlayer.y, flashlight ? 85 : 28, renderPlayer.x, renderPlayer.y, flashlight ? 360 : 185);
    overlay.addColorStop(0, "rgba(255,255,255,0.98)");
    overlay.addColorStop(0.48, flashlight ? "rgba(255,255,255,0.73)" : "rgba(255,255,255,0.36)");
    overlay.addColorStop(1, "rgba(255,255,255,0.14)");
    ctx.fillStyle = overlay;
    ctx.fillRect(0, 0, WIDTH, HEIGHT);
    ctx.restore();

    if (flashlight) {
      ctx.save();
      ctx.globalCompositeOperation = "lighter";
      const beamLength = 330;
      const beamSpread = 0.37;
      const gradient = ctx.createRadialGradient(renderPlayer.x, renderPlayer.y, 8, renderPlayer.x, renderPlayer.y, beamLength);
      gradient.addColorStop(0, "rgba(242, 218, 167, 0.13)");
      gradient.addColorStop(0.7, "rgba(223, 197, 149, 0.055)");
      gradient.addColorStop(1, "rgba(210, 184, 144, 0)");
      ctx.fillStyle = gradient;
      ctx.beginPath();
      ctx.moveTo(renderPlayer.x, renderPlayer.y);
      ctx.arc(renderPlayer.x, renderPlayer.y, beamLength, renderPlayer.angle - beamSpread, renderPlayer.angle + beamSpread);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }
  }

  function draw(alpha) {
    const renderPlayer = {
      x: previousPlayer.x + (player.x - previousPlayer.x) * alpha,
      y: previousPlayer.y + (player.y - previousPlayer.y) * alpha,
      angle: previousPlayer.angle + Math.atan2(
        Math.sin(player.angle - previousPlayer.angle),
        Math.cos(player.angle - previousPlayer.angle)
      ) * alpha
    };
    const renderDoll = {
      x: previousDoll.x + (doll.x - previousDoll.x) * alpha,
      y: previousDoll.y + (doll.y - previousDoll.y) * alpha,
      angle: previousDoll.angle + Math.atan2(
        Math.sin(doll.angle - previousDoll.angle),
        Math.cos(doll.angle - previousDoll.angle)
      ) * alpha
    };
    ctx.save();
    if (shake > 0) ctx.translate((Math.random() - 0.5) * shake, (Math.random() - 0.5) * shake);
    drawRoom();
    if (currentLevel === 2) {
      drawBlockerTracks();
      movingBlockers.forEach((blocker, index) => {
        const previous = previousBlockers[index] || blocker;
        const x = previous.x + (blocker.x - previous.x) * alpha;
        const y = previous.y + (blocker.y - previous.y) * alpha;
        drawMovingBlocker(blocker, x, y);
      });
      fragments.forEach(drawFragment);
    }
    const distance = Math.hypot(renderDoll.x - renderPlayer.x, renderDoll.y - renderPlayer.y);
    const visibleDoll = roomAt(renderDoll.x, renderDoll.y) === roomAt(renderPlayer.x, renderPlayer.y);
    const toyBob = doll.speed ? Math.sin(elapsed * (currentLevel === 1 ? 4 : 11) + 1.7) * 1.5 : 0;
    if (visibleDoll && (distance < 290 || !flashlight)) drawCharacter(renderDoll.x, renderDoll.y, renderDoll.angle, true, toyBob);
    const walkBob = player.speed ? Math.sin(elapsed * 13) * 1.2 : 0;
    drawCharacter(renderPlayer.x, renderPlayer.y, renderPlayer.angle, false, walkBob);
    drawDarkness(renderPlayer);
    ctx.restore();

    if (exposure > 0) {
      ctx.fillStyle = `rgba(109, 12, 18, ${Math.min(0.27, exposure * 0.055)})`;
      ctx.fillRect(0, 0, WIDTH, HEIGHT);
    }
  }

  function frame(timestamp) {
    const delta = lastFrame === 0 ? 0 : Math.min((timestamp - lastFrame) / 1000, 0.1);
    lastFrame = timestamp;
    if (gameState === GAME_STATE.PLAYING) {
      accumulator = Math.min(accumulator + delta, FIXED_STEP * 6);
      while (accumulator >= FIXED_STEP) {
        previousPlayer = { ...player };
        previousDoll = { ...doll };
        previousBlockers = movingBlockers.map(blocker => ({ x: blocker.x, y: blocker.y }));
        update(FIXED_STEP);
        accumulator -= FIXED_STEP;
        if (gameState !== GAME_STATE.PLAYING) {
          previousPlayer = { ...player };
          previousDoll = { ...doll };
          previousBlockers = movingBlockers.map(blocker => ({ x: blocker.x, y: blocker.y }));
          accumulator = 0;
          break;
        }
      }
      draw(accumulator / FIXED_STEP);
    } else {
      accumulator = 0;
      previousPlayer = { ...player };
      previousDoll = { ...doll };
      previousBlockers = movingBlockers.map(blocker => ({ x: blocker.x, y: blocker.y }));
      draw(1);
    }
    requestAnimationFrame(frame);
  }

  startButton.addEventListener("click", advanceTutorial);
  tutorialBackButton.addEventListener("click", goBackTutorial);
  continueButton.addEventListener("click", () => startLevel(2));
  replayButton.addEventListener("click", startGame);
  document.getElementById("restart-button").addEventListener("click", startGame);
  document.getElementById("sound-toggle").addEventListener("click", playSoundToggle);
  window.addEventListener("keydown", event => {
    const key = event.key.length === 1 ? event.key.toLowerCase() : event.key;
    if (["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight"].includes(key)) event.preventDefault();
    if (key === "Escape") {
      togglePause();
      return;
    }
    if (key === "Enter" || key === " ") {
      if (gameState === GAME_STATE.MENU) {
        if (event.target instanceof HTMLButtonElement) return;
        event.preventDefault();
        advanceTutorial();
      } else if (gameState === GAME_STATE.WIN) {
        if (event.target instanceof HTMLButtonElement) return;
        event.preventDefault();
        if (!continueButton.hidden) startLevel(2);
        else startGame();
      } else if (gameState === GAME_STATE.LOSE) {
        event.preventDefault();
        startGame();
      } else if (gameState === GAME_STATE.PAUSED) {
        event.preventDefault();
        togglePause();
      } else if (key === " " && !(event.target instanceof HTMLButtonElement)) {
        event.preventDefault();
      }
      return;
    }
    if (key === "m" && [GAME_STATE.PAUSED, GAME_STATE.WIN, GAME_STATE.LOSE].includes(gameState)) {
      returnToTraining();
      return;
    }
    if (key === "f" && !event.repeat && gameState === GAME_STATE.PLAYING) {
      flashlight = !flashlight;
      playTone(flashlight ? 370 : 180, 0.12, "triangle", 0.045);
      updateHud();
      showToast(flashlight
        ? "KEEP HER IN THE LIGHT."
        : currentLevel === 1
          ? "THE TOY RESUMES ITS PATROL."
          : "DARKNESS IS CLOSING IN.");
      return;
    }
    if (gameState !== GAME_STATE.PLAYING) return;
    keys.add(key);
  });
  window.addEventListener("keyup", event => {
    const key = event.key.length === 1 ? event.key.toLowerCase() : event.key;
    keys.delete(key);
  });
  window.addEventListener("blur", () => {
    keys.clear();
    if (gameState === GAME_STATE.PLAYING) togglePause();
  });

  window.addEventListener("resize", resizeCanvas, { passive: true });
  resizeCanvas();
  setGameState(GAME_STATE.MENU);
  setToyMode(TOY_MODE.PATROL);
  renderTutorialStep();
  updateToyTracker(currentDollRoom);
  updateHud();
  requestAnimationFrame(frame);
})();
