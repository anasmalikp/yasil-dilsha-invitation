/**
 * Background Music Controller — "Satranga" (YouTube: YCwP7X42wfw)
 * Starts playback at the 47th second with a smooth volume fade-in.
 * Syncs UI with actual playback state so mobile browsers unlock cleanly
 * on the first tap without needing an off-then-on toggle.
 */
(function () {
  const VIDEO_ID = "YCwP7X42wfw";
  const START_SECONDS = 47;
  const TARGET_VOLUME = 65; // 0 - 100
  const FADE_IN_MS = 3500;
  const FADE_OUT_MS = 500;

  const musicBtn = document.getElementById("music-toggle");
  const musicLabel = musicBtn?.querySelector(".music-label");

  let ytPlayer = null;
  let ytReady = false;
  let wantAutoPlay = true; // Try to play by default / on first gesture
  let isPlaying = false;
  let fadeTimer = null;
  let usingFallback = false;

  // Fallback Web Audio state
  let audioCtx = null;
  let masterGain = null;
  let schedulerId = null;
  let stepIndex = 0;

  function updateUI() {
    if (!musicBtn || !musicLabel) return;
    musicBtn.classList.toggle("playing", isPlaying);
    musicLabel.textContent = isPlaying ? "Sound On" : "Tap for Sound";
  }

  // =========================================================================
  // 1. YOUTUBE IFRAME PLAYER SETUP
  // =========================================================================
  window.onYouTubeIframeAPIReady = function () {
    ytPlayer = new YT.Player("yt-player", {
      height: "1",
      width: "1",
      videoId: VIDEO_ID,
      playerVars: {
        autoplay: 0,
        controls: 0,
        disablekb: 1,
        fs: 0,
        modestbranding: 1,
        rel: 0,
        playsinline: 1,
        start: START_SECONDS,
      },
      events: {
        onReady: () => {
          ytReady = true;
          ytPlayer.setVolume(0);
          if (wantAutoPlay) {
            playYouTubeWithFade();
          }
        },
        onStateChange: (event) => {
          if (event.data === YT.PlayerState.PLAYING) {
            isPlaying = true;
            wantAutoPlay = false;
            removeGestureUnlock();
            updateUI();
          } else if (event.data === YT.PlayerState.PAUSED) {
            isPlaying = false;
            updateUI();
          } else if (event.data === YT.PlayerState.ENDED && isPlaying) {
            ytPlayer.seekTo(START_SECONDS, true);
            playYouTubeWithFade();
          }
        },
        onError: () => {
          usingFallback = true;
          if (wantAutoPlay || isPlaying) {
            startFallback();
          }
        },
      },
    });
  };

  const tag = document.createElement("script");
  tag.src = "https://www.youtube.com/iframe_api";
  document.head.appendChild(tag);

  function clearFade() {
    if (fadeTimer) {
      clearInterval(fadeTimer);
      fadeTimer = null;
    }
  }

  function fadeVolume(fromVol, toVol, durationMs, onComplete) {
    clearFade();
    if (!ytPlayer || !ytReady) return;

    const steps = 30;
    const stepTime = Math.max(25, Math.floor(durationMs / steps));
    let currentStep = 0;

    ytPlayer.setVolume(fromVol);

    fadeTimer = setInterval(() => {
      currentStep++;
      const progress = currentStep / steps;
      const eased = progress < 0.5
        ? 2 * progress * progress
        : 1 - Math.pow(-2 * progress + 2, 2) / 2;

      const vol = Math.round(fromVol + (toVol - fromVol) * eased);
      if (ytPlayer && typeof ytPlayer.setVolume === "function") {
        ytPlayer.setVolume(vol);
      }

      if (currentStep >= steps) {
        clearFade();
        if (onComplete) onComplete();
      }
    }, stepTime);
  }

  function playYouTubeWithFade() {
    if (!ytPlayer || !ytReady) {
      wantAutoPlay = true;
      return;
    }
    ytPlayer.setVolume(0);
    const currentTime = typeof ytPlayer.getCurrentTime === "function"
      ? ytPlayer.getCurrentTime()
      : 0;
    if (currentTime < START_SECONDS) {
      ytPlayer.seekTo(START_SECONDS, true);
    }
    ytPlayer.playVideo();
    fadeVolume(0, TARGET_VOLUME, FADE_IN_MS);
  }

  // =========================================================================
  // 2. FALLBACK WEB AUDIO INSTRUMENTAL (if offline / embed blocked)
  // =========================================================================
  const melodySequence = [
    369.99, 440.0, 493.88, 554.37, 493.88, 440.0,
    415.30, 440.0, 493.88, 440.0, 369.99, null,
    554.37, 587.33, 659.25, 587.33, 554.37, 493.88,
    440.0, 493.88, 554.37, 493.88, 440.0, null,
  ];
  const padChords = [
    [185.0, 277.18],
    [146.83, 220.0],
    [220.0, 329.63],
    [164.81, 246.94],
  ];

  function initFallbackAudio() {
    if (audioCtx) return;
    const AudioContextClass = window.AudioContext || window.webkitAudioContext;
    audioCtx = new AudioContextClass();

    masterGain = audioCtx.createGain();
    masterGain.gain.value = 0.0001;

    const filter = audioCtx.createBiquadFilter();
    filter.type = "lowpass";
    filter.frequency.value = 1750;

    filter.connect(masterGain);
    masterGain.connect(audioCtx.destination);
    masterGain._inputNode = filter;
  }

  function playNote(freq, duration = 1.8, volume = 0.12) {
    if (!audioCtx || !masterGain) return;
    const now = audioCtx.currentTime;
    const osc = audioCtx.createOscillator();
    const noteGain = audioCtx.createGain();

    osc.type = "sine";
    osc.frequency.setValueAtTime(freq, now);

    noteGain.gain.setValueAtTime(0.0001, now);
    noteGain.gain.exponentialRampToValueAtTime(volume, now + 0.05);
    noteGain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    osc.connect(noteGain);
    noteGain.connect(masterGain._inputNode);
    osc.start(now);
    osc.stop(now + duration + 0.05);
  }

  function playPad(freqs, duration = 3.8) {
    if (!audioCtx || !masterGain) return;
    const now = audioCtx.currentTime;
    freqs.forEach((freq) => {
      const osc = audioCtx.createOscillator();
      const padGain = audioCtx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(freq, now);
      padGain.gain.setValueAtTime(0.0001, now);
      padGain.gain.linearRampToValueAtTime(0.05, now + 0.9);
      padGain.gain.linearRampToValueAtTime(0.0001, now + duration);
      osc.connect(padGain);
      padGain.connect(masterGain._inputNode);
      osc.start(now);
      osc.stop(now + duration + 0.1);
    });
  }

  function tickFallback() {
    if (!isPlaying || !usingFallback) return;
    const freq = melodySequence[stepIndex % melodySequence.length];
    if (freq) playNote(freq);
    if (stepIndex % 6 === 0) {
      playPad(padChords[(stepIndex / 6) % padChords.length]);
    }
    stepIndex++;
  }

  function startFallback() {
    usingFallback = true;
    initFallbackAudio();
    if (audioCtx.state === "suspended") {
      audioCtx.resume().then(() => {
        if (audioCtx.state === "running") {
          isPlaying = true;
          wantAutoPlay = false;
          removeGestureUnlock();
          updateUI();
        }
      });
    } else {
      isPlaying = true;
      wantAutoPlay = false;
      removeGestureUnlock();
      updateUI();
    }

    const now = audioCtx.currentTime;
    masterGain.gain.cancelScheduledValues(now);
    masterGain.gain.setValueAtTime(0.0001, now);
    masterGain.gain.exponentialRampToValueAtTime(0.65, now + 2.5);
    tickFallback();
    if (!schedulerId) schedulerId = setInterval(tickFallback, 560);
  }

  function stopFallback() {
    clearInterval(schedulerId);
    schedulerId = null;
    isPlaying = false;
    updateUI();
    if (audioCtx && masterGain) {
      const now = audioCtx.currentTime;
      masterGain.gain.cancelScheduledValues(now);
      masterGain.gain.setValueAtTime(Math.max(masterGain.gain.value, 0.0001), now);
      masterGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.45);
    }
  }

  // =========================================================================
  // 3. PUBLIC CONTROLS & MOBILE AUTOPLAY UNLOCK
  // =========================================================================
  function startMusic() {
    wantAutoPlay = true;
    if (usingFallback) {
      startFallback();
    } else {
      playYouTubeWithFade();
    }
  }

  function stopMusic() {
    wantAutoPlay = false;
    removeGestureUnlock();
    if (usingFallback) {
      stopFallback();
    } else if (ytPlayer && ytReady) {
      const currentVol = typeof ytPlayer.getVolume === "function"
        ? ytPlayer.getVolume()
        : TARGET_VOLUME;
      fadeVolume(currentVol, 0, FADE_OUT_MS, () => {
        if (!wantAutoPlay && ytPlayer && typeof ytPlayer.pauseVideo === "function") {
          ytPlayer.pauseVideo();
        }
      });
    }
    isPlaying = false;
    updateUI();
  }

  function toggleMusic() {
    if (isPlaying) {
      stopMusic();
    } else {
      startMusic();
    }
  }

  function handleUnlockGesture(e) {
    if (!wantAutoPlay || isPlaying) return;
    if (musicBtn && musicBtn.contains(e.target)) return;
    if (usingFallback) {
      startFallback();
    } else if (ytReady) {
      playYouTubeWithFade();
    }
  }

  function removeGestureUnlock() {
    ["click", "touchend", "keydown"].forEach((evt) => {
      window.removeEventListener(evt, handleUnlockGesture);
    });
  }

  ["click", "touchend", "keydown"].forEach((evt) => {
    window.addEventListener(evt, handleUnlockGesture, { passive: true });
  });

  if (musicBtn) {
    musicBtn.addEventListener("click", (e) => {
      e.stopPropagation();
      toggleMusic();
    });
  }

  window.WeddingAudio = {
    start: startMusic,
    stop: stopMusic,
    toggle: toggleMusic,
  };

  updateUI();
})();
