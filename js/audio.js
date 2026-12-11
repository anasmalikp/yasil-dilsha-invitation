/**
 * Background Music Controller — "Satranga" (YouTube: YCwP7X42wfw)
 * Starts playback at the 47th second with a smooth volume fade-in.
 * Includes a gentle Web Audio fallback if YouTube is offline or embed-blocked.
 */
(function () {
  const VIDEO_ID = "YCwP7X42wfw";
  const START_SECONDS = 47;
  const TARGET_VOLUME = 65; // 0 - 100
  const FADE_IN_MS = 3500;
  const FADE_OUT_MS = 600;

  const musicBtn = document.getElementById("music-toggle");
  const musicLabel = musicBtn?.querySelector(".music-label");

  let ytPlayer = null;
  let ytReady = false;
  let pendingPlay = false;
  let isPlaying = false;
  let fadeTimer = null;
  let usingFallback = false;

  // Fallback Web Audio state
  let audioCtx = null;
  let masterGain = null;
  let schedulerId = null;
  let stepIndex = 0;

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
          if (pendingPlay) {
            pendingPlay = false;
            playYouTubeWithFade();
          }
        },
        onStateChange: (event) => {
          // Loop back to 35th second when song finishes
          if (event.data === YT.PlayerState.ENDED && isPlaying) {
            ytPlayer.seekTo(START_SECONDS, true);
            playYouTubeWithFade();
          }
        },
        onError: () => {
          // If YouTube embed is blocked or offline, fall back gracefully
          if (isPlaying && !usingFallback) {
            startFallback();
          } else {
            usingFallback = true;
          }
        },
      },
    });
  };

  // Load YouTube IFrame API script dynamically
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

    const steps = 35;
    const stepTime = Math.max(20, Math.floor(durationMs / steps));
    let currentStep = 0;

    ytPlayer.setVolume(fromVol);

    fadeTimer = setInterval(() => {
      currentStep++;
      const progress = currentStep / steps;
      // Smooth ease-in-out curve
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
      pendingPlay = true;
      return;
    }
    ytPlayer.setVolume(0);
    // Start from 35th second on first play or if before 35s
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
    if (audioCtx.state === "suspended") audioCtx.resume();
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
    if (audioCtx && masterGain) {
      const now = audioCtx.currentTime;
      masterGain.gain.cancelScheduledValues(now);
      masterGain.gain.setValueAtTime(Math.max(masterGain.gain.value, 0.0001), now);
      masterGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.5);
    }
  }

  // =========================================================================
  // 3. PUBLIC CONTROLS
  // =========================================================================
  function updateUI() {
    if (!musicBtn || !musicLabel) return;
    musicBtn.classList.toggle("playing", isPlaying);
    musicLabel.textContent = isPlaying ? "Sound On" : "Sound Off";
  }

  function startMusic() {
    if (isPlaying) return;
    isPlaying = true;
    updateUI();

    if (usingFallback) {
      startFallback();
    } else {
      playYouTubeWithFade();
    }
  }

  function stopMusic() {
    if (!isPlaying) return;
    isPlaying = false;
    pendingPlay = false;
    updateUI();

    if (usingFallback) {
      stopFallback();
    } else if (ytPlayer && ytReady) {
      const currentVol = typeof ytPlayer.getVolume === "function"
        ? ytPlayer.getVolume()
        : TARGET_VOLUME;
      fadeVolume(currentVol, 0, FADE_OUT_MS, () => {
        if (!isPlaying && ytPlayer && typeof ytPlayer.pauseVideo === "function") {
          ytPlayer.pauseVideo();
        }
      });
    }
  }

  function toggleMusic() {
    if (isPlaying) {
      stopMusic();
    } else {
      startMusic();
    }
  }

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

  // Attempt to start music by default on load; if browser autoplay policy
  // blocks unmuted playback before interaction, unlock on the first tap/click.
  let userInteracted = false;
  function unlockOnFirstGesture(e) {
    if (userInteracted) return;
    if (musicBtn && musicBtn.contains(e.target)) {
      userInteracted = true;
      return;
    }
    userInteracted = true;
    if (isPlaying && !usingFallback && ytPlayer && ytReady) {
      const state = typeof ytPlayer.getPlayerState === "function" ? ytPlayer.getPlayerState() : -1;
      if (state !== YT.PlayerState.PLAYING) {
        playYouTubeWithFade();
      }
    } else if (isPlaying && usingFallback && audioCtx && audioCtx.state === "suspended") {
      audioCtx.resume();
    }
  }

  ["pointerdown", "touchstart", "keydown"].forEach((evt) => {
    window.addEventListener(evt, unlockOnFirstGesture, { once: true, passive: true });
  });

  startMusic();
})();
