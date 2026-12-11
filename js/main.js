/* ==========================================================================
   GSAP ANIMATIONS, COUNTDOWN & INTERACTIVE WEDDING CARD
   ========================================================================== */
document.addEventListener("DOMContentLoaded", () => {
  gsap.registerPlugin(ScrollTrigger);

  const cardGate = document.getElementById("card-gate");
  const openBtn = document.getElementById("open-invite-btn");
  const weddingCard3d = document.getElementById("wedding-card-3d");
  const topNav = document.getElementById("top-nav");

  // Subtle ambient orb drift
  gsap.to(".orb-1", {
    x: -35,
    y: 25,
    duration: 9,
    repeat: -1,
    yoyo: true,
    ease: "sine.inOut",
  });
  gsap.to(".orb-2", {
    x: 30,
    y: -30,
    duration: 11,
    repeat: -1,
    yoyo: true,
    ease: "sine.inOut",
  });

  // Subtle idle float on the closed envelope
  const idleTween = gsap.to(".envelope-wrapper", {
    y: -8,
    duration: 2.2,
    repeat: -1,
    yoyo: true,
    ease: "sine.inOut",
  });

  // =========================================================================
  // 1. IMMERSIVE WEDDING CARD OPENING -> SEAMLESS HERO -> AUTO-SCROLL
  // =========================================================================
  // Pre-set hero arch slightly scaled down behind the gate for a seamless morph
  gsap.set(".hero-arch", { scale: 0.9, opacity: 0.4 });

  function openInvitation() {
    idleTween.kill();
    openBtn.disabled = true;
    cardGate.style.pointerEvents = "none";

    // Start Satranga from 47s with smooth fade-in on user gesture
    if (window.WeddingAudio) {
      window.WeddingAudio.start();
    }

    const tl = gsap.timeline({
      onComplete: () => {
        cardGate.style.display = "none";
        document.body.classList.remove("locked");
        if (topNav) topNav.classList.add("visible");
        startAutoScroll();
      },
    });

    // 1. Wax seal & hint dissolve
    tl.to(".wax-seal-btn", {
      scale: 0.75,
      opacity: 0,
      duration: 0.32,
      ease: "back.in(1.5)",
    })
      .to(
        ".gate-hint",
        {
          opacity: 0,
          duration: 0.25,
        },
        "<"
      )
      // 2. Envelope flap opens smoothly
      .to(".envelope-flap", {
        rotateX: 180,
        duration: 0.7,
        ease: "power2.inOut",
      })
      .set(".envelope-flap", { zIndex: 1 })
      // 3. Card slides all the way out of the envelope
      .to(
        ".envelope-letter",
        {
          y: -155,
          scale: 1.08,
          duration: 0.85,
          ease: "power3.out",
        },
        "-=0.2"
      )
      // 4. Envelope & backdrop glide away while the card expands seamlessly into the Hero
      .to(
        [".envelope-back", ".envelope-pocket", ".envelope-flap"],
        {
          y: 160,
          opacity: 0,
          duration: 0.75,
          ease: "power2.inOut",
        },
        "-=0.15"
      )
      .to(
        ".gate-backdrop",
        {
          opacity: 0,
          duration: 0.85,
          ease: "power2.inOut",
        },
        "<"
      )
      .to(
        ".envelope-letter",
        {
          y: -20,
          scale: 1.55,
          opacity: 0,
          duration: 0.85,
          ease: "power2.inOut",
        },
        "<"
      )
      .to(
        ".hero-arch",
        {
          scale: 1,
          opacity: 1,
          duration: 0.9,
          ease: "power3.out",
        },
        "<0.1"
      );
  }

  if (openBtn) {
    openBtn.addEventListener("click", openInvitation);
  }

  // =========================================================================
  // 1B. GENTLE CINEMATIC AUTO-SCROLL AFTER CARD OPENS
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
    // Brief natural breath on the settled hero, then glide down smoothly
    autoScrollTimeout = setTimeout(() => {
      autoScrollActive = true;
      let lastTime = performance.now();
      let currentY = window.scrollY;
      const speedPxPerSec = 120;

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
    }, 900);
  }

  // Stop auto-scroll immediately if the user scrolls, touches, or clicks nav
  ["wheel", "touchstart", "keydown", "mousedown"].forEach((evt) => {
    window.addEventListener(evt, stopAutoScroll, { passive: true });
  });
  if (topNav) {
    topNav.addEventListener("click", stopAutoScroll);
  }

  // =========================================================================
  // 3. SCROLLTRIGGER ANIMATIONS
  // =========================================================================
  // Blessing Card & Arch Photo Reveal
  gsap.from([".blessing-card", ".editorial-arch-photo"], {
    scrollTrigger: {
      trigger: ".blessing-split",
      start: "top 82%",
      once: true,
    },
    y: 40,
    opacity: 0,
    stagger: 0.16,
    duration: 0.85,
    ease: "power3.out",
  });

  // 3D Wedding Card Entrance + Shimmer
  gsap.from(weddingCard3d, {
    scrollTrigger: {
      trigger: weddingCard3d,
      start: "top 82%",
      once: true,
    },
    y: 50,
    rotateX: 12,
    opacity: 0,
    duration: 1,
    ease: "power3.out",
  });

  gsap.to(".card-shimmer", {
    x: "220%",
    duration: 2.2,
    repeat: -1,
    repeatDelay: 3.5,
    ease: "power1.inOut",
  });

  // Countdown Boxes Stagger
  gsap.from(".countdown-box", {
    scrollTrigger: {
      trigger: ".countdown-wrapper",
      start: "top 86%",
      once: true,
    },
    y: 25,
    opacity: 0,
    stagger: 0.1,
    duration: 0.65,
    ease: "power2.out",
  });

  // Gallery Cards Stagger
  gsap.from(".gallery-card", {
    scrollTrigger: {
      trigger: ".gallery-grid",
      start: "top 84%",
      once: true,
    },
    y: 35,
    opacity: 0,
    stagger: 0.14,
    duration: 0.8,
    ease: "power2.out",
  });

  // Venue & Schedule Cards
  gsap.from(".info-card", {
    scrollTrigger: {
      trigger: ".venue-grid",
      start: "top 82%",
      once: true,
    },
    y: 35,
    opacity: 0,
    stagger: 0.16,
    duration: 0.8,
    ease: "power2.out",
  });

  // RSVP Form
  gsap.from(".rsvp-form", {
    scrollTrigger: {
      trigger: ".rsvp-container",
      start: "top 82%",
      once: true,
    },
    y: 35,
    opacity: 0,
    duration: 0.8,
    ease: "power2.out",
  });

  // Interactive 3D Mouse Tilt on Wedding Card
  if (weddingCard3d) {
    weddingCard3d.addEventListener("mousemove", (e) => {
      const rect = weddingCard3d.getBoundingClientRect();
      const x = (e.clientX - rect.left) / rect.width - 0.5;
      const y = (e.clientY - rect.top) / rect.height - 0.5;
      weddingCard3d.style.transform = `perspective(900px) rotateY(${x * 8}deg) rotateX(${-y * 8}deg)`;
    });

    weddingCard3d.addEventListener("mouseleave", () => {
      weddingCard3d.style.transform = "perspective(900px) rotateY(0deg) rotateX(0deg)";
    });
  }

  // =========================================================================
  // 4. LIVE COUNTDOWN (Monday, 21st December 2026 at 10:00 AM IST)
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
  // 5. RSVP SUBMISSION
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
