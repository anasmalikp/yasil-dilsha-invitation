/* ==========================================================================
   OPTIMIZED GSAP ANIMATIONS, COUNTDOWN & RSVP
   ========================================================================== */
document.addEventListener("DOMContentLoaded", () => {
  gsap.registerPlugin(ScrollTrigger);

  const weddingCard3d = document.getElementById("wedding-card-3d");
  const welcomeGate = document.getElementById("welcome-gate");
  const welcomeLoader = document.getElementById("welcome-loader");
  const openInviteBtn = document.getElementById("open-invite-btn");
  const topNav = document.getElementById("top-nav");

  // =========================================================================
  // 1. LIGHTWEIGHT WELCOME LOADER -> OPEN INVITATION -> AUTO-SCROLL
  // =========================================================================
  let autoScrollRaf = null;
  let autoScrollTimeout = null;
  let autoScrollActive = false;

  function stopAutoScroll() {
    autoScrollActive = false;
    if (autoScrollTimeout) {
      clearTimeout(autoScrollTimeout);
      autoScrollTimeout = null;
    }
    if (autoScrollRaf) {
      cancelAnimationFrame(autoScrollRaf);
      autoScrollRaf = null;
    }
  }

  function startAutoScroll() {
    autoScrollTimeout = setTimeout(() => {
      autoScrollActive = true;
      let lastTime = performance.now();
      let currentY = window.scrollY;
      const speedPxPerSec = 110;

      function step(now) {
        if (!autoScrollActive) return;
        const dt = Math.min(0.05, (now - lastTime) / 1000);
        lastTime = now;

        const maxScroll = document.documentElement.scrollHeight - window.innerHeight;
        if (currentY >= maxScroll - 2) {
          stopAutoScroll();
          return;
        }

        currentY = Math.min(maxScroll, currentY + speedPxPerSec * dt);
        window.scrollTo({ top: currentY, behavior: "instant" });
        autoScrollRaf = requestAnimationFrame(step);
      }

      autoScrollRaf = requestAnimationFrame(step);
    }, 1100);
  }

  ["wheel", "touchstart", "keydown", "mousedown"].forEach((evt) => {
    window.addEventListener(evt, stopAutoScroll, { passive: true });
  });

  if (topNav) {
    topNav.addEventListener("click", stopAutoScroll);
  }

  // Show brief graceful loading bar, then reveal "Open Invitation" button
  const showOpenButton = () => {
    if (welcomeLoader) welcomeLoader.classList.add("is-done");
    if (openInviteBtn) openInviteBtn.classList.add("is-ready");
  };

  setTimeout(showOpenButton, 950);

  if (openInviteBtn && welcomeGate) {
    openInviteBtn.addEventListener("click", () => {
      // Trigger audio synchronously inside the user tap gesture
      if (window.WeddingAudio) {
        window.WeddingAudio.start();
      }

      openInviteBtn.disabled = true;
      welcomeGate.classList.add("is-closing");
      document.body.classList.remove("locked");
      if (topNav) topNav.classList.add("visible");

      setTimeout(() => {
        welcomeGate.style.display = "none";
        startAutoScroll();
      }, 550);
    });
  }

  // =========================================================================
  // 2. SCROLLTRIGGER ANIMATIONS (once: true + clearProps for mobile 60fps)
  // =========================================================================
  gsap.from([".blessing-card", ".editorial-arch-photo"], {
    scrollTrigger: {
      trigger: ".blessing-split",
      start: "top 85%",
      once: true,
    },
    y: 28,
    opacity: 0,
    stagger: 0.12,
    duration: 0.7,
    ease: "power2.out",
    clearProps: "transform",
  });

  gsap.from(weddingCard3d, {
    scrollTrigger: {
      trigger: weddingCard3d,
      start: "top 85%",
      once: true,
    },
    y: 30,
    opacity: 0,
    duration: 0.75,
    ease: "power2.out",
    clearProps: "transform",
  });

  gsap.from(".countdown-box", {
    scrollTrigger: {
      trigger: ".countdown-wrapper",
      start: "top 88%",
      once: true,
    },
    y: 20,
    opacity: 0,
    stagger: 0.08,
    duration: 0.55,
    ease: "power2.out",
    clearProps: "transform",
  });

  gsap.from(".gallery-card", {
    scrollTrigger: {
      trigger: ".gallery-grid",
      start: "top 86%",
      once: true,
    },
    y: 24,
    opacity: 0,
    stagger: 0.12,
    duration: 0.65,
    ease: "power2.out",
    clearProps: "transform",
  });

  gsap.from(".info-card", {
    scrollTrigger: {
      trigger: ".venue-grid",
      start: "top 85%",
      once: true,
    },
    y: 24,
    opacity: 0,
    stagger: 0.12,
    duration: 0.65,
    ease: "power2.out",
    clearProps: "transform",
  });

  gsap.from(".rsvp-form", {
    scrollTrigger: {
      trigger: ".rsvp-container",
      start: "top 85%",
      once: true,
    },
    y: 24,
    opacity: 0,
    duration: 0.65,
    ease: "power2.out",
    clearProps: "transform",
  });

  // Desktop-only 3D tilt (skipped on touch phones for zero scroll lag)
  if (weddingCard3d && window.matchMedia("(pointer: fine)").matches) {
    weddingCard3d.addEventListener("mousemove", (e) => {
      const rect = weddingCard3d.getBoundingClientRect();
      const x = (e.clientX - rect.left) / rect.width - 0.5;
      const y = (e.clientY - rect.top) / rect.height - 0.5;
      weddingCard3d.style.transform = `perspective(900px) rotateY(${x * 7}deg) rotateX(${-y * 7}deg)`;
    });

    weddingCard3d.addEventListener("mouseleave", () => {
      weddingCard3d.style.transform = "perspective(900px) rotateY(0deg) rotateX(0deg)";
    });
  }

  // =========================================================================
  // 3. LIVE COUNTDOWN (Monday, 21st December 2026 at 10:00 AM IST)
  // =========================================================================
  const weddingDate = new Date("2026-12-21T10:00:00+05:30").getTime();
  const cdDays = document.getElementById("cd-days");
  const cdHours = document.getElementById("cd-hours");
  const cdMins = document.getElementById("cd-mins");
  const cdSecs = document.getElementById("cd-secs");

  function updateCountdown() {
    const now = Date.now();
    const diff = Math.max(0, weddingDate - now);

    const days = Math.floor(diff / (1000 * 60 * 60 * 24));
    const hours = Math.floor((diff / (1000 * 60 * 60)) % 24);
    const mins = Math.floor((diff / (1000 * 60)) % 60);
    const secs = Math.floor((diff / 1000) % 60);

    if (cdDays) cdDays.textContent = String(days).padStart(2, "0");
    if (cdHours) cdHours.textContent = String(hours).padStart(2, "0");
    if (cdMins) cdMins.textContent = String(mins).padStart(2, "0");
    if (cdSecs) cdSecs.textContent = String(secs).padStart(2, "0");
  }

  updateCountdown();
  setInterval(updateCountdown, 1000);

  // =========================================================================
  // 4. RSVP SUBMISSION
  // =========================================================================
  const rsvpForm = document.getElementById("rsvp-form");
  const rsvpFeedback = document.getElementById("rsvp-feedback");

  if (rsvpForm) {
    rsvpForm.addEventListener("submit", (e) => {
      e.preventDefault();
      const nameInput = document.getElementById("guest-name");
      const statusInput = document.getElementById("guest-status");
      const wishInput = document.getElementById("guest-wish");

      const entry = {
        name: nameInput.value.trim(),
        status: statusInput.value,
        wish: wishInput.value.trim(),
        submittedAt: new Date().toISOString(),
      };

      if (!entry.name || !entry.wish) return;

      try {
        const saved = JSON.parse(localStorage.getItem("yasil_dilsha_rsvps")) || [];
        saved.push(entry);
        localStorage.setItem("yasil_dilsha_rsvps", JSON.stringify(saved));
      } catch {
        // Ignore storage errors in private browsing
      }

      rsvpForm.reset();
      if (rsvpFeedback) {
        rsvpFeedback.textContent = "JazakAllahu Khayran! Your dua and RSVP have been received.";
      }
    });
  }
});
