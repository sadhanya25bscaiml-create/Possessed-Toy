(() => {
  "use strict";

  const canvas = document.getElementById("game-canvas");
  const ctx = canvas.getContext("2d");
  const WIDTH = 960;
  const HEIGHT = 600;
  const titleScreen = document.getElementById("title-screen");
  const endScreen = document.getElementById("end-screen");
  const pausedScreen = document.getElementById("paused-screen");
  const canvasWrap = document.querySelector(".canvas-wrap");
  const fragmentCount = document.getElementById("fragment-count");
  const statusText = document.getElementById("status-text");
  const flashlightStatus = document.getElementById("flashlight-status");
  const objectiveText = document.getElementById("objective-text");
  const toast = document.getElementById("toast");
  const dollImage = new Image();
  dollImage.src = "images/possessed-toy.svg";

  const ROOM = { left: 76, top: 63, right: 884, bottom: 542 };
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
    { x: 500, y: 467, collected: false }
  ];
  const furniture = [
    { x: 112, y: 108, w: 118, h: 61, color: "#493b34" },
    { x: 729, y: 106, w: 108, h: 67, color: "#55443a" },
    { x: 126, y: 392, w: 136, h: 96, color: "#353638" },
    { x: 700, y: 386, w: 135, h: 105, color: "#51463a" },
    { x: 372, y: 373, w: 220, h: 112, color: "#453a32" }
  ];
  let player = { x: 474, y: 284, angle: -Math.PI / 2, speed: 0 };
  let doll = { x: 500, y: 165, angle: Math.PI / 2 };
  let previousPlayer = { ...player };
  let previousDoll = { ...doll };
  let gameState = GAME_STATE.MENU;
  let flashlight = true;
  let exposure = 0;
  let elapsed = 0;
  let lastFrame = 0;
  let accumulator = 0;
  let toastTimer;
  let audioContext;
  let masterGain;
  let ambientOscillators = [];
  let soundEnabled = true;
  let lastHeartbeat = 0;
  let shake = 0;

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

  function startAudio() {
    if (!soundEnabled) return;
    const AudioContextConstructor = window.AudioContext || window.webkitAudioContext;
    if (!AudioContextConstructor) {
      soundEnabled = false;
      document.querySelector("#sound-toggle .sound-label").textContent = "SOUND OFF";
      document.getElementById("sound-toggle").setAttribute("aria-pressed", "false");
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
  }

  function showToast(message) {
    toast.textContent = message;
    toast.classList.add("visible");
    window.clearTimeout(toastTimer);
    toastTimer = window.setTimeout(() => toast.classList.remove("visible"), 1900);
  }

  function setGameState(nextState) {
    if (!STATE_TRANSITIONS[gameState].has(nextState)) {
      throw new Error(`Invalid game state transition: ${gameState} -> ${nextState}`);
    }
    gameState = nextState;
    titleScreen.hidden = gameState !== GAME_STATE.MENU;
    pausedScreen.hidden = gameState !== GAME_STATE.PAUSED;
    const finished = gameState === GAME_STATE.WIN || gameState === GAME_STATE.LOSE;
    endScreen.hidden = !finished;
    canvasWrap.dataset.gameState = gameState;

    if (finished) {
      const victory = gameState === GAME_STATE.WIN;
      document.getElementById("end-stamp").textContent = victory ? "CASE CLOSED" : "CASE FILE · 001";
      document.getElementById("end-overline").textContent = victory ? "YOU MADE IT OUT." : "SHE FOUND YOU.";
      document.getElementById("end-title").innerHTML = victory ? "The song<br>is over." : "Don't<br>look back.";
      document.getElementById("end-copy").textContent = victory
        ? "Some things should stay asleep."
        : "Some toys don't like being left behind.";
    }
  }

  function updateHud() {
    const collected = fragments.filter(fragment => fragment.collected).length;
    fragmentCount.innerHTML = `${collected} <span>/ 3</span>`;
    flashlightStatus.innerHTML = flashlight
      ? 'ON <span class="battery-light"></span>'
      : "OFF";
    if (collected === fragments.length) {
      objectiveText.textContent = "THE DOOR IS OPEN. GET OUT.";
      statusText.textContent = "NIGHT 01 · THE EXIT IS OPEN";
    } else {
      objectiveText.textContent = "FIND THE PIECES. FIND THE EXIT.";
      statusText.textContent = `NIGHT 01 · ${formatTime(elapsed)}`;
    }
  }

  function formatTime(seconds) {
    const totalMinutes = 17 + Math.floor(seconds / 8);
    const hour = 3 + Math.floor(totalMinutes / 60);
    return `${hour % 12 || 12}:${String(totalMinutes % 60).padStart(2, "0")} AM`;
  }

  function playSoundToggle() {
    const button = document.getElementById("sound-toggle");
    soundEnabled = !soundEnabled;
    button.setAttribute("aria-pressed", String(soundEnabled));
    button.setAttribute("aria-label", soundEnabled ? "Turn sound off" : "Turn sound on");
    button.querySelector(".sound-label").textContent = soundEnabled ? "SOUND ON" : "SOUND OFF";
    button.querySelector(".sound-icon").textContent = soundEnabled ? "♫" : "♪";
    if (masterGain && audioContext) {
      masterGain.gain.setTargetAtTime(soundEnabled ? 0.5 : 0, audioContext.currentTime, 0.08);
      if (soundEnabled && audioContext.state === "suspended") audioContext.resume();
    }
  }

  function startGame() {
    fragments.forEach(fragment => { fragment.collected = false; });
    player = { x: 474, y: 284, angle: -Math.PI / 2, speed: 0 };
    doll = { x: 500, y: 165, angle: Math.PI / 2 };
    previousPlayer = { ...player };
    previousDoll = { ...doll };
    flashlight = true;
    exposure = 0;
    elapsed = 0;
    accumulator = 0;
    lastFrame = 0;
    lastHeartbeat = 0;
    shake = 0;
    keys.clear();
    setGameState(GAME_STATE.PLAYING);
    canvas.focus({ preventScroll: true });
    updateHud();
    showToast("SHE CAN HEAR YOU.");
    startAudio();
  }

  function finishGame(victory) {
    if (gameState !== GAME_STATE.PLAYING) return;
    keys.clear();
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

  function update(delta) {
    elapsed += delta;
    const moveX = (keys.has("ArrowRight") || keys.has("d") ? 1 : 0) - (keys.has("ArrowLeft") || keys.has("a") ? 1 : 0);
    const moveY = (keys.has("ArrowDown") || keys.has("s") ? 1 : 0) - (keys.has("ArrowUp") || keys.has("w") ? 1 : 0);
    const length = Math.hypot(moveX, moveY);
    if (length > 0) {
      const normalizedX = moveX / length;
      const normalizedY = moveY / length;
      player.x = Math.max(ROOM.left + 17, Math.min(ROOM.right - 17, player.x + normalizedX * 155 * delta));
      player.y = Math.max(ROOM.top + 17, Math.min(ROOM.bottom - 17, player.y + normalizedY * 155 * delta));
      player.angle = Math.atan2(normalizedY, normalizedX);
      player.speed = 1;
    } else {
      player.speed = 0;
    }

    const collectedCount = fragments.filter(fragment => fragment.collected).length;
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
    } else if (player.x > 440 && player.x < 520 && player.y < ROOM.top + 40) {
      finishGame(true);
      return;
    }

    const dx = player.x - doll.x;
    const dy = player.y - doll.y;
    const distance = Math.hypot(dx, dy);
    doll.angle = Math.atan2(dy, dx);
    const frozen = flashlight && distance < 320 && isLit(doll.x, doll.y);
    if (!frozen) {
      const pursuitSpeed = collectedCount === fragments.length ? 58 : 39;
      doll.x += (dx / Math.max(distance, 1)) * pursuitSpeed * delta;
      doll.y += (dy / Math.max(distance, 1)) * pursuitSpeed * delta;
    }

    if (distance < 52 && !frozen) exposure += delta;
    else exposure = Math.max(0, exposure - delta * 1.6);
    if (exposure > 3.1) {
      finishGame(false);
      return;
    }

    if (distance < 210 && elapsed - lastHeartbeat > Math.max(0.48, distance / 270)) {
      playTone(48, 0.17, "sine", Math.max(0.018, 0.11 - distance / 2400));
      lastHeartbeat = elapsed;
    }
    if (distance < 125) shake = Math.min(3, shake + delta * 3);
    else shake = Math.max(0, shake - delta * 2);
    if (Math.floor(elapsed / 8) !== Math.floor((elapsed - delta) / 8)) updateHud();
  }

  function drawRoom() {
    ctx.clearRect(0, 0, WIDTH, HEIGHT);
    const backdrop = ctx.createLinearGradient(0, 0, WIDTH, HEIGHT);
    backdrop.addColorStop(0, "#100e10");
    backdrop.addColorStop(0.5, "#09090b");
    backdrop.addColorStop(1, "#150e10");
    ctx.fillStyle = backdrop;
    ctx.fillRect(0, 0, WIDTH, HEIGHT);
    const ambientGlow = ctx.createRadialGradient(WIDTH / 2, HEIGHT / 2, 20, WIDTH / 2, HEIGHT / 2, 470);
    ambientGlow.addColorStop(0, "rgba(92, 23, 31, 0.15)");
    ambientGlow.addColorStop(1, "rgba(18, 10, 13, 0)");
    ctx.fillStyle = ambientGlow;
    ctx.fillRect(0, 0, WIDTH, HEIGHT);
    const floor = ctx.createLinearGradient(ROOM.left, ROOM.top, ROOM.right, ROOM.bottom);
    floor.addColorStop(0, "#1a1718");
    floor.addColorStop(0.55, "#121113");
    floor.addColorStop(1, "#1a1516");
    ctx.fillStyle = floor;
    ctx.fillRect(ROOM.left, ROOM.top, ROOM.right - ROOM.left, ROOM.bottom - ROOM.top);
    ctx.strokeStyle = "#675747";
    ctx.lineWidth = 9;
    ctx.strokeRect(ROOM.left, ROOM.top, ROOM.right - ROOM.left, ROOM.bottom - ROOM.top);
    ctx.strokeStyle = "#302923";
    ctx.lineWidth = 2;
    ctx.strokeRect(ROOM.left + 12, ROOM.top + 12, ROOM.right - ROOM.left - 24, ROOM.bottom - ROOM.top - 24);

    for (let x = ROOM.left + 18; x < ROOM.right - 15; x += 64) {
      ctx.beginPath();
      ctx.strokeStyle = "#ffffff08";
      ctx.lineWidth = 1;
      ctx.moveTo(x, ROOM.top + 14);
      ctx.lineTo(x, ROOM.bottom - 14);
      ctx.stroke();
    }
    for (let y = ROOM.top + 18; y < ROOM.bottom - 15; y += 64) {
      ctx.beginPath();
      ctx.strokeStyle = "#ffffff07";
      ctx.moveTo(ROOM.left + 14, y);
      ctx.lineTo(ROOM.right - 14, y);
      ctx.stroke();
    }

    const doorOpen = fragments.every(fragment => fragment.collected);
    ctx.fillStyle = doorOpen ? "#be493e" : "#3d3028";
    ctx.fillRect(445, ROOM.top - 5, 78, 13);
    ctx.strokeStyle = doorOpen ? "#e17c62" : "#786350";
    ctx.lineWidth = 2;
    ctx.strokeRect(445, ROOM.top - 5, 78, 13);
    ctx.fillStyle = doorOpen ? "#e3a47b" : "#ab865b";
    ctx.beginPath();
    ctx.arc(513, ROOM.top + 4, 3, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#b1a48e";
    ctx.font = "9px monospace";
    ctx.textAlign = "center";
    ctx.fillText(doorOpen ? "EXIT →" : "LOCKED", 484, ROOM.top - 12);
    ctx.textAlign = "left";

    furniture.forEach((item, index) => {
      ctx.fillStyle = "#0008";
      roundedRect(item.x + 5, item.y + 7, item.w, item.h, 5);
      ctx.fill();
      ctx.fillStyle = item.color;
      roundedRect(item.x, item.y, item.w, item.h, 4);
      ctx.fill();
      ctx.strokeStyle = "#786553";
      ctx.lineWidth = 2;
      ctx.stroke();
      if (index === 0 || index === 1) {
        ctx.fillStyle = "#aa8861";
        ctx.fillRect(item.x + item.w * 0.78, item.y + item.h * 0.5, 4, 4);
        ctx.strokeStyle = "#a58a69";
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(item.x + 12, item.y + item.h - 8);
        ctx.lineTo(item.x + item.w - 12, item.y + item.h - 8);
        ctx.stroke();
      } else if (index === 2 || index === 3) {
        ctx.fillStyle = "#81715a";
        roundedRect(item.x + 9, item.y + 8, item.w - 18, item.h - 17, 8);
        ctx.fill();
        ctx.fillStyle = "#c3ae8b";
        ctx.fillRect(item.x + item.w - 20, item.y + 31, 6, 6);
      } else {
        ctx.fillStyle = "#9d7654";
        roundedRect(item.x + 17, item.y + 12, item.w - 34, item.h - 26, 6);
        ctx.fill();
        ctx.strokeStyle = "#9a7754";
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(item.x + 26, item.y + item.h - 13);
        ctx.lineTo(item.x + 23, item.y + item.h + 10);
        ctx.moveTo(item.x + item.w - 26, item.y + item.h - 13);
        ctx.lineTo(item.x + item.w - 23, item.y + item.h + 10);
        ctx.stroke();
        ctx.fillStyle = "#ddd0b7";
        ctx.font = "8px monospace";
        ctx.textAlign = "center";
        ctx.fillText("WIND ME", item.x + item.w / 2, item.y + item.h / 2 + 3);
        ctx.textAlign = "left";
      }
    });

    ctx.fillStyle = "#7d6b54";
    ctx.font = "9px monospace";
    ctx.fillText("MAMA'S ROOM", 107, 225);
    ctx.fillText("SHE USED TO SING", 697, 224);
    ctx.fillStyle = "#765d4a";
    ctx.beginPath();
    ctx.arc(341, 182, 20, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#171715";
    ctx.beginPath();
    ctx.arc(341, 182, 13, 0, Math.PI * 2);
    ctx.fill();
    for (let i = 0; i < 7; i++) {
      ctx.fillStyle = i % 2 ? "#c49062" : "#8d6250";
      ctx.fillRect(318 + i * 7, 507, 4, 3);
    }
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

  function drawCharacter(x, y, angle, isDoll) {
    ctx.save();
    ctx.translate(x, y);
    ctx.fillStyle = "#0008";
    ctx.beginPath();
    ctx.ellipse(0, 12, 12, 5, 0, 0, Math.PI * 2);
    ctx.fill();
    if (isDoll && dollImage.complete && dollImage.naturalWidth) {
      ctx.rotate(angle - Math.PI / 2);
      ctx.drawImage(dollImage, -22, -28, 44, 55);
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
    fragments.forEach(drawFragment);
    const distance = Math.hypot(renderDoll.x - renderPlayer.x, renderDoll.y - renderPlayer.y);
    if (distance < 290 || !flashlight) drawCharacter(renderDoll.x, renderDoll.y, renderDoll.angle, true);
    drawCharacter(renderPlayer.x, renderPlayer.y, renderPlayer.angle, false);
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
        update(FIXED_STEP);
        accumulator -= FIXED_STEP;
        if (gameState !== GAME_STATE.PLAYING) {
          previousPlayer = { ...player };
          previousDoll = { ...doll };
          accumulator = 0;
          break;
        }
      }
      draw(accumulator / FIXED_STEP);
    } else {
      accumulator = 0;
      previousPlayer = { ...player };
      previousDoll = { ...doll };
      draw(1);
    }
    requestAnimationFrame(frame);
  }

  document.getElementById("start-button").addEventListener("click", startGame);
  document.getElementById("replay-button").addEventListener("click", startGame);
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
      if (gameState === GAME_STATE.MENU || gameState === GAME_STATE.WIN || gameState === GAME_STATE.LOSE) {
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
      keys.clear();
      setGameState(GAME_STATE.MENU);
      return;
    }
    if (key === "f" && !event.repeat && gameState === GAME_STATE.PLAYING) {
      flashlight = !flashlight;
      playTone(flashlight ? 370 : 180, 0.12, "triangle", 0.045);
      updateHud();
      showToast(flashlight ? "KEEP HER IN THE LIGHT." : "DARKNESS IS CLOSING IN.");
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
  updateHud();
  requestAnimationFrame(frame);
})();
