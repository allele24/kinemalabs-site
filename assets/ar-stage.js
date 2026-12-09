// Kinema Pro-Shop Counter + 3-Step Guided Story Demo Engine
// Step 1: Real-time 1x Match Vision (zero debug toggles, zero slow-mo, zero shake)
// Step 2: Interactive Coach Voice-to-Note iPhone Demo
// Step 3: Student View & Full Real iPhone App Workflow
(() => {
  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const finePointer = window.matchMedia("(pointer: fine)").matches;

  const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
  const lerp = (a, b, u) => a + (b - a) * u;
  const smoothstep = (a, b, x) => {
    const t = clamp((x - a) / Math.max(1e-5, b - a), 0, 1);
    return t * t * (3 - 2 * t);
  };

  // Counter & Clipboard Main Menu DOM
  const closetStage = document.getElementById("closetStage");
  const counterPins = [...document.querySelectorAll(".counter-pin")];
  const mobileClipboard = document.querySelector(".mobile-clipboard-wrap");
  const clipboardOverlay = document.getElementById("clipboardOverlay");
  const openClipboardTriggers = [...document.querySelectorAll("[data-open-clipboard]")];
  const closeClipboardTriggers = [...document.querySelectorAll("[data-close-clipboard]")];
  const planeFar = document.getElementById("planeFar");
  const planeMid = document.getElementById("planeMid");
  const putOnTriggers = [...document.querySelectorAll("[data-put-on]")];

  // 3-Step Guided Story DOM
  const arOverlay = document.getElementById("arOverlay");
  const takeOffBtn = document.getElementById("takeOffBtn");
  const stepPills = [...document.querySelectorAll("[data-story-step]")];
  const stepPanels = [...document.querySelectorAll("[data-step-panel]")];
  const goStepButtons = [...document.querySelectorAll("[data-go-step]")];
  const storyProgress = document.getElementById("storyProgress");

  // Step 1 Match Vision DOM
  const arVideo = document.getElementById("arSrcVideo");
  const arCanvas = document.getElementById("arWorldCanvas");
  const miniCanvas = document.getElementById("arMiniCanvas");
  const arPlayBtn = document.getElementById("arPlayBtn");
  const arPlayIcon = document.getElementById("arPlayIcon");
  const arPlayLabel = document.getElementById("arPlayLabel");
  const arSpeedBtn = document.getElementById("arSpeedBtn");
  const storySpeedBadge = document.getElementById("storySpeedBadge");
  const storyCallBadge = document.getElementById("storyCallBadge");
  const storyRallyBadge = document.getElementById("storyRallyBadge");

  // Step 2 Swing Breakdown chips + Step 3 Coach side sub-tabs DOM
  const splitClipTag = document.getElementById("splitClipTag");
  const swingChips = [...document.querySelectorAll(".swing-chip")];
  const coachScreenImg = document.getElementById("coachScreenImg");
  const coachSubBtns = [...document.querySelectorAll(".dual-sub-btn")];

  // State
  let putOnState = "idle"; // "idle" | "entering" | "open" | "exiting"
  let animStart = 0;
  let putOnP = 0;
  let scanAnimStart = -1;
  let scanSweep = 0;
  let currentStep = 1;
  let step2Played = false;

  let clips = [];
  let clip = null;
  let H_mat = null;
  let posterImg = null;
  let cleanBallPx = [];
  let cleanRallyEvents = [];
  let cleanBallLegs = [];
  let rallyLoopStart = 0.25;
  let rallyLoopEnd = 8.4;
  let comfortablePace = true; // 0.65x default so viewers can follow every shot comfortably
  let exactMediaTime = null;  // synced from requestVideoFrameCallback for pixel-exact ball lock
  const frameCache = document.createElement("canvas");
  let frameCacheValid = false;

  // =========================================================================
  // GENERAL CLIP-AGNOSTIC BALL TRACK SANITIZER & CONTINUOUS GAP-BRIDGING PIPELINE
  // 1) Removes far-court occlusion jitter, micro-bursts, foot-spike teleports,
  //    and stationary dead-ball buzz on ANY video.
  // 2) Continuously bridges mid-flight dropouts and far-court player occlusions
  //    with clamped parabolic/Hermite trajectories so tracking NEVER cuts in/out.
  // =========================================================================
  function sanitizeBallTrack(rawPx, events = []) {
    if (!rawPx || rawPx.length < 4) return [];

    // 1. Segment into contiguous tracklets (break on blind gap > 0.11s or teleport > 12% frame)
    const segs = [];
    let cur = [rawPx[0]];
    for (let i = 1; i < rawPx.length; i++) {
      const p0 = rawPx[i - 1], p1 = rawPx[i];
      const dt = p1[0] - p0[0];
      const dist = Math.hypot(p1[1] - p0[1], p1[2] - p0[2]);
      if (dt > 0.11 || dist > 0.12) {
        segs.push(cur);
        cur = [p1];
      } else {
        cur.push(p1);
      }
    }
    segs.push(cur);

    const surviving = [];
    for (const seg of segs) {
      // 2. Reject isolated micro-bursts (< 4 contiguous frames bounded by blind gaps)
      if (seg.length < 4) continue;

      // 3. Reject stationary dead-ball / buzzing segments (small spatial span over >= 0.35s)
      let minU = Infinity, maxU = -Infinity, minV = Infinity, maxV = -Infinity, pathLen = 0;
      for (let i = 0; i < seg.length; i++) {
        minU = Math.min(minU, seg[i][1]); maxU = Math.max(maxU, seg[i][1]);
        minV = Math.min(minV, seg[i][2]); maxV = Math.max(maxV, seg[i][2]);
        if (i > 0) pathLen += Math.hypot(seg[i][1] - seg[i - 1][1], seg[i][2] - seg[i - 1][2]);
      }
      const segDur = seg[seg.length - 1][0] - seg[0][0];
      const segSpan = Math.hypot(maxU - minU, maxV - minV);
      if (segDur >= 0.35 && (segSpan < 0.032 || (segSpan < 0.045 && pathLen / Math.max(1e-5, segSpan) > 3.2))) {
        continue;
      }

      // 4. Reject single-frame spatial spikes & multi-reversal shoe/shirt oscillation windows
      const n = seg.length;
      const bad = new Array(n).fill(false);

      for (let i = 1; i < n - 1; i++) {
        const p0 = seg[i - 1], p1 = seg[i], p2 = seg[i + 1];
        const d1 = Math.hypot(p1[1] - p0[1], p1[2] - p0[2]);
        const d2 = Math.hypot(p2[1] - p1[1], p2[2] - p1[2]);
        const chord = Math.hypot(p2[1] - p0[1], p2[2] - p0[2]);
        if (d1 > 0.015 && d2 > 0.015 && (d1 + d2) > Math.max(0.032, chord * 2.4)) {
          bad[i] = true;
        }
      }

      const revs = new Array(n).fill(false);
      for (let i = 1; i < n - 1; i++) {
        if (bad[i - 1] || bad[i] || bad[i + 1]) continue;
        const dx1 = seg[i][1] - seg[i - 1][1], dy1 = seg[i][2] - seg[i - 1][2];
        const dx2 = seg[i + 1][1] - seg[i][1], dy2 = seg[i + 1][2] - seg[i][2];
        const d1 = Math.hypot(dx1, dy1), d2 = Math.hypot(dx2, dy2);
        if (d1 > 1e-5 && d2 > 1e-5) {
          const cos = (dx1 * dx2 + dy1 * dy2) / (d1 * d2);
          if (cos < -0.25 && Math.max(d1, d2) < 0.018) revs[i] = true;
        }
      }
      for (let i = 0; i < n; i++) {
        const lo = Math.max(0, i - 3), hi = Math.min(n, i + 4);
        let revCount = 0;
        let nu0 = Infinity, nu1 = -Infinity, nv0 = Infinity, nv1 = -Infinity;
        for (let k = lo; k < hi; k++) {
          if (revs[k]) revCount++;
          nu0 = Math.min(nu0, seg[k][1]); nu1 = Math.max(nu1, seg[k][1]);
          nv0 = Math.min(nv0, seg[k][2]); nv1 = Math.max(nv1, seg[k][2]);
        }
        if (revCount >= 2 && Math.hypot(nu1 - nu0, nv1 - nv0) < 0.030) {
          for (let k = lo; k < hi; k++) bad[k] = true;
        }
      }

      let sub = [];
      for (let i = 0; i < n; i++) {
        if (bad[i]) {
          if (sub.length >= 4) surviving.push(sub);
          sub = [];
        } else {
          sub.push([seg[i][0], seg[i][1], seg[i][2], seg[i][3]]);
        }
      }
      if (sub.length >= 4) surviving.push(sub);
    }

    // 5. Gentle 3-point sub-pixel smoothing strictly on smooth non-bounce interior frames
    const smoothedSegs = surviving.map((seg) => {
      const sm = seg.map((p) => [p[0], p[1], p[2], p[3], 0]); // 5th slot: 0=real, 1=bridged
      for (let i = 1; i < seg.length - 1; i++) {
        const p0 = seg[i - 1], p1 = seg[i], p2 = seg[i + 1];
        if (p1[0] - p0[0] <= 0.045 && p2[0] - p1[0] <= 0.045) {
          const dx1 = p1[1] - p0[1], dy1 = p1[2] - p0[2];
          const dx2 = p2[1] - p1[1], dy2 = p2[2] - p1[2];
          const d1 = Math.hypot(dx1, dy1), d2 = Math.hypot(dx2, dy2);
          if (d1 > 1e-5 && d2 > 1e-5 && (dx1 * dx2 + dy1 * dy2) / (d1 * d2) > 0.72) {
            sm[i][1] = 0.2 * p0[1] + 0.6 * p1[1] + 0.2 * p2[1];
            sm[i][2] = 0.2 * p0[2] + 0.6 * p1[2] + 0.2 * p2[2];
          }
        }
      }
      return sm;
    });

    // 6. Continuously bridge dropouts & far-court player occlusions (up to 1.05s) so tracking NEVER cuts out
    const out = [];
    for (let sIdx = 0; sIdx < smoothedSegs.length; sIdx++) {
      const seg = smoothedSegs[sIdx];
      for (const p of seg) out.push(p);

      if (sIdx + 1 < smoothedSegs.length) {
        const nextSeg = smoothedSegs[sIdx + 1];
        const a = seg[seg.length - 1];
        const b = nextSeg[0];
        const gap = b[0] - a[0];
        if (gap > 0.045 && gap <= 1.05) {
          const steps = Math.max(2, Math.round(gap / 0.0333));
          const aPrev = seg[Math.max(0, seg.length - 2)];
          const bNext = nextSeg[Math.min(nextSeg.length - 1, 1)];
          const dtA = Math.max(0.025, a[0] - aPrev[0]);
          const dtB = Math.max(0.025, bNext[0] - b[0]);

          if (gap <= 0.25) {
            // Short mid-flight dropout: clamped cubic Hermite (C1 position & velocity continuity)
            const du = b[1] - a[1], dv = b[2] - a[2];
            const maxSpd = Math.max(0.18, Math.hypot(du, dv) / gap * 1.4);
            const v0u = clamp((a[1] - aPrev[1]) / dtA, -maxSpd, maxSpd);
            const v0v = clamp((a[2] - aPrev[2]) / dtA, -maxSpd, maxSpd);
            const v1u = clamp((bNext[1] - b[1]) / dtB, -maxSpd, maxSpd);
            const v1v = clamp((bNext[2] - b[2]) / dtB, -maxSpd, maxSpd);
            for (let k = 1; k < steps; k++) {
              const u = k / steps;
              const h00 = 2 * u * u * u - 3 * u * u + 1;
              const h10 = u * u * u - 2 * u * u + u;
              const h01 = -2 * u * u * u + 3 * u * u;
              const h11 = u * u * u - u * u;
              out.push([
                a[0] + gap * u,
                h00 * a[1] + h10 * gap * v0u + h01 * b[1] + h11 * gap * v1u,
                h00 * a[2] + h10 * gap * v0v + h01 * b[2] + h11 * gap * v1v,
                a[3],
                1,
              ]);
            }
          } else {
            // Longer occlusion (e.g. ball rising behind far player to racquet contact):
            // smooth gravity-parabolic arc between real entry/exit anchors (zero overshoot, zero jitter)
            const hit = (events || []).find((ev) =>
              (ev.kind === "far_hit" || ev.kind === "near_hit") && ev.t >= a[0] + 0.08 && ev.t <= b[0] + 0.14
            );
            const arcLift = clamp(gap * 0.024, 0.008, 0.022);
            const apexFrac = hit ? clamp((hit.t - a[0]) / gap, 0.35, 0.82) : 0.52;
            for (let k = 1; k < steps; k++) {
              const u = k / steps;
              // Smooth ease in u with subtle upward parabolic lift (-v in screen space)
              const easeU = u * u * (3 - 2 * u);
              const px = lerp(a[1], b[1], easeU);
              const arcShape = u <= apexFrac
                ? Math.sin((u / apexFrac) * Math.PI * 0.5)
                : Math.cos(((u - apexFrac) / Math.max(0.05, 1 - apexFrac)) * Math.PI * 0.5);
              const py = lerp(a[2], b[2], u) - arcLift * arcShape;
              out.push([a[0] + gap * u, px, py, a[3], 1]);
            }
          }
        }
      }
    }
    return out;
  }

  function sanitizeRallyEvents(rawEvents, rawLegs) {
    const events = (rawEvents || []).map((ev) => ({ ...ev }));
    const filteredEvents = events.filter((ev, idx) => {
      // Reject phantom far-baseline foot-spike bounces immediately (< 0.18s) preceding a far hit behind baseline
      if (ev.kind === "far_bounce" && ev.y > 23.77) {
        const nextHit = events.find((o, j) => j > idx && o.kind === "far_hit" && o.t - ev.t > 0 && o.t - ev.t <= 0.18);
        if (nextHit) return false;
      }
      return true;
    }).map((ev) => {
      // Physical sanity gate: non-serve groundstroke returns cannot exceed 115 mph on club/amateur court
      if (ev.kind !== "far_serve" && ev.stroke !== "serve" && typeof ev.speed_mph === "number" && ev.speed_mph > 115) {
        const copy = { ...ev };
        delete copy.speed_mph;
        return copy;
      }
      return ev;
    });

    const filteredLegs = (rawLegs || []).filter((l) => {
      // Drop micro-rebound artifact legs (< 0.18s behind far baseline)
      if (l.phase === "rebound" && (l.t1 - l.t0) <= 0.18 && l.y0 > 23.77) return false;
      return true;
    });

    return { events: filteredEvents, legs: filteredLegs };
  }

  // Bind requestVideoFrameCallback when supported so overlay time matches the exact painted decoded frame
  function onVideoFrame(_now, meta) {
    if (meta && typeof meta.mediaTime === "number") {
      exactMediaTime = meta.mediaTime;
    }
    if (typeof arVideo.requestVideoFrameCallback === "function") {
      arVideo.requestVideoFrameCallback(onVideoFrame);
    }
  }
  if (arVideo && typeof arVideo.requestVideoFrameCallback === "function") {
    arVideo.requestVideoFrameCallback(onVideoFrame);
  }

  // =========================================================================
  // 1. NINTENDO / WII-STYLE PROXIMITY BUBBLE TUTORIAL ON COUNTER PINS
  // =========================================================================
  const TUT_MAX = 3;
  const tutTargets = [
    { key: "menu", storageKey: "kinema_wii_tut_v3_menu", pin: document.getElementById("openClipboardBtn"), inside: false, count: 0 },
    { key: "demo", storageKey: "kinema_wii_tut_v3_demo", pin: document.getElementById("enterDemoBtn"), inside: false, count: 0 },
  ];

  tutTargets.forEach((t) => {
    try {
      const saved = parseInt(localStorage.getItem(t.storageKey) || "0", 10);
      if (Number.isFinite(saved) && saved >= 0) t.count = saved;
    } catch (_) {}
  });

  function clearTutorials() {
    tutTargets.forEach((t) => {
      t.inside = false;
      if (t.pin) t.pin.classList.remove("tut-active");
    });
  }

  function pointInProximityBubble(mx, my, target) {
    if (!target.pin) return false;
    const pr = target.pin.getBoundingClientRect();
    if (pr.width === 0 && pr.height === 0) return false;
    const cx = pr.left + pr.width * 0.5;
    const cy = pr.top + pr.height * 0.44;
    const radius = clamp(Math.max(120, pr.width * 1.18), 120, 150);
    return Math.hypot(mx - cx, my - cy) <= radius;
  }

  if (finePointer) {
    window.addEventListener("pointermove", (e) => {
      const overlayOpen =
        (clipboardOverlay && clipboardOverlay.classList.contains("open")) ||
        putOnState !== "idle";
      if (overlayOpen) {
        clearTutorials();
        return;
      }
      const mx = e.clientX, my = e.clientY;
      tutTargets.forEach((t) => {
        const nowInside = pointInProximityBubble(mx, my, t);
        if (nowInside && !t.inside) {
          t.inside = true;
          if (t.count < TUT_MAX && t.pin) {
            t.count += 1;
            try { localStorage.setItem(t.storageKey, String(t.count)); } catch (_) {}
            t.pin.classList.add("tut-active");
          }
        } else if (!nowInside && t.inside) {
          t.inside = false;
          if (t.pin) t.pin.classList.remove("tut-active");
        }
      });
    }, { passive: true });
  }

  // =========================================================================
  // 2. CLIPBOARD MAIN MENU & SKIP-HOMEPAGE PREFERENCE
  // =========================================================================
  openClipboardTriggers.forEach((el) => {
    el.addEventListener("mouseenter", () => { if (closetStage) closetStage.classList.add("hover-clipboard"); });
    el.addEventListener("mouseleave", () => { if (closetStage) closetStage.classList.remove("hover-clipboard"); });
    el.addEventListener("click", (e) => {
      e.preventDefault();
      clearTutorials();
      openClipboardOverlay();
    });
  });

  closeClipboardTriggers.forEach((el) => {
    el.addEventListener("click", (e) => {
      e.preventDefault();
      closeClipboardOverlay();
    });
  });

  function openClipboardOverlay() {
    if (!clipboardOverlay) return;
    if (closetStage) closetStage.classList.remove("hover-clipboard");
    clipboardOverlay.classList.add("open");
    clipboardOverlay.setAttribute("aria-hidden", "false");
  }

  function closeClipboardOverlay() {
    if (!clipboardOverlay) return;
    document.documentElement.classList.remove("skip-intro");
    clipboardOverlay.classList.remove("open");
    clipboardOverlay.setAttribute("aria-hidden", "true");
  }

  const SKIP_INTRO_KEY = "kinema_skip_intro";
  const skipIntroCheck = document.getElementById("skipIntroCheck");
  let skipIntroEnabled = false;
  try { skipIntroEnabled = localStorage.getItem(SKIP_INTRO_KEY) === "1"; } catch (_) {}

  if (skipIntroCheck) {
    skipIntroCheck.checked = skipIntroEnabled;
    skipIntroCheck.addEventListener("change", () => {
      try {
        if (skipIntroCheck.checked) localStorage.setItem(SKIP_INTRO_KEY, "1");
        else localStorage.removeItem(SKIP_INTRO_KEY);
      } catch (_) {}
    });
  }

  if (skipIntroEnabled && (window.innerWidth || 1440) > 720) {
    openClipboardOverlay();
    requestAnimationFrame(() => {
      requestAnimationFrame(() => document.documentElement.classList.remove("skip-intro"));
    });
  } else {
    document.documentElement.classList.remove("skip-intro");
  }

  // =========================================================================
  // 3. 3-STEP GUIDED STORY NAVIGATION
  // =========================================================================
  function setPlayButtonState(playing) {
    if (arPlayIcon) arPlayIcon.innerHTML = playing ? "&#10074;&#10074;" : "&#9654;";
    if (arPlayLabel) arPlayLabel.textContent = playing ? "Pause" : "Play";
  }

  function goToStep(stepNum) {
    const next = clamp(Number(stepNum) || 1, 1, 3);
    currentStep = next;

    stepPills.forEach((pill) => {
      pill.setAttribute("aria-selected", String(Number(pill.dataset.storyStep) === currentStep));
    });
    stepPanels.forEach((panel) => {
      panel.hidden = Number(panel.dataset.stepPanel) !== currentStep;
    });
    if (storyProgress) {
      storyProgress.textContent = `Step ${currentStep} of 3`;
    }

    if (currentStep === 1) {
      if (clip && arOverlay && arOverlay.classList.contains("open") && !reduced) {
        arVideo.playbackRate = comfortablePace ? 0.65 : 1.0;
        arVideo.play().then(() => setPlayButtonState(true)).catch(() => setPlayButtonState(false));
      }
    } else {
      arVideo.pause();
      setPlayButtonState(false);
    }

    if (currentStep === 2 && !step2Played) {
      step2Played = true;
      const step2 = document.getElementById("storyStep2");
      const replay = step2 && step2.querySelector("[data-replay]");
      if (replay) setTimeout(() => replay.click(), 180);
    }
  }

  stepPills.forEach((pill) => {
    pill.addEventListener("click", () => goToStep(pill.dataset.storyStep));
  });
  goStepButtons.forEach((btn) => {
    btn.addEventListener("click", () => goToStep(btn.dataset.goStep));
  });

  // Step 2 clickable auto-sliced swing chips
  swingChips.forEach((chip) => {
    chip.addEventListener("click", () => {
      swingChips.forEach((c) => c.setAttribute("aria-pressed", String(c === chip)));
      if (splitClipTag && chip.dataset.swingTag) {
        splitClipTag.textContent = `${chip.dataset.swingTag} · Auto-clipped`;
      }
    });
  });

  // Step 3 Coach side iPhone sub-tabs (Inbox / Swings / Note)
  coachSubBtns.forEach((btn) => {
    btn.addEventListener("click", () => {
      if (coachScreenImg && btn.dataset.coachSrc) coachScreenImg.src = btn.dataset.coachSrc;
      coachSubBtns.forEach((b) => b.setAttribute("aria-pressed", String(b === btn)));
    });
  });

  // =========================================================================
  // 4. CLICK-TRIGGERED "ENTER DEMO" ZOOM & REVERSE EXIT
  // =========================================================================
  putOnTriggers.forEach((el) => {
    el.addEventListener("mouseenter", () => { if (closetStage) closetStage.classList.add("hover-glasses"); });
    el.addEventListener("mouseleave", () => { if (closetStage) closetStage.classList.remove("hover-glasses"); });
    el.addEventListener("click", (e) => {
      e.preventDefault();
      clearTutorials();
      closeClipboardOverlay();
      enterArGlasses();
    });
  });

  function enterArGlasses() {
    if (putOnState === "entering" || putOnState === "open") return;
    step2Played = false;
    goToStep(1);
    if (reduced) {
      putOnP = 1;
      putOnState = "open";
      scanSweep = 1;
      openOverlayDOM();
      return;
    }
    putOnState = "entering";
    animStart = performance.now();
    document.body.classList.add("ar-active");
    if (closetStage) closetStage.classList.remove("hover-glasses");
  }

  function openOverlayDOM() {
    if (!arOverlay) return;
    arOverlay.classList.add("open");
    arOverlay.setAttribute("aria-hidden", "false");
    document.body.classList.add("ar-active");
    scanAnimStart = performance.now();
    if (clip && currentStep === 1 && !reduced) {
      arVideo.playbackRate = comfortablePace ? 0.65 : 1.0;
      if (arVideo.currentTime < rallyLoopStart - 0.05 || arVideo.currentTime > rallyLoopEnd) {
        arVideo.currentTime = rallyLoopStart;
        exactMediaTime = rallyLoopStart;
      }
      arVideo.play().then(() => setPlayButtonState(true)).catch(() => setPlayButtonState(false));
    }
  }

  function exitArGlasses() {
    if (putOnState === "idle" || putOnState === "exiting") return;
    arVideo.pause();
    setPlayButtonState(false);
    if (arOverlay) {
      arOverlay.classList.remove("open");
      arOverlay.setAttribute("aria-hidden", "true");
    }
    if (reduced) {
      putOnP = 0;
      putOnState = "idle";
      document.body.classList.remove("ar-active");
      applyClubhousePlanes(0);
      return;
    }
    putOnState = "exiting";
    animStart = performance.now();
  }

  if (takeOffBtn) takeOffBtn.addEventListener("click", exitArGlasses);
  window.addEventListener("keydown", (e) => {
    if (e.key === "Escape") {
      if (putOnState === "open" || putOnState === "entering") {
        exitArGlasses();
      } else if (clipboardOverlay && clipboardOverlay.classList.contains("open")) {
        closeClipboardOverlay();
      }
      return;
    }
    if (putOnState === "open") {
      if (e.key === "ArrowRight" && currentStep < 3) goToStep(currentStep + 1);
      else if (e.key === "ArrowLeft" && currentStep > 1) goToStep(currentStep - 1);
    }
  });

  function applyClubhousePlanes(p) {
    const isMobile = (window.innerWidth || 1440) <= 720;
    const easeP = smoothstep(0, 1, p);
    const rushP = smoothstep(0.16, 1.0, p);

    const uiOp = (1 - smoothstep(0.0, 0.24, p)).toFixed(3);
    const uiPointer = p > 0.04 ? "none" : "";
    for (const pin of counterPins) {
      pin.style.opacity = uiOp;
      pin.style.pointerEvents = uiPointer;
    }
    if (mobileClipboard) {
      mobileClipboard.style.opacity = uiOp;
      mobileClipboard.style.pointerEvents = uiPointer;
    }

    if (isMobile) {
      if (planeFar) planeFar.style.transform = `scale(${lerp(1.0, 1.22, easeP).toFixed(4)})`;
      return;
    }

    if (p <= 0.0005) {
      if (planeFar) planeFar.style.transform = "none";
      if (planeMid) {
        planeMid.style.transform = "none";
        planeMid.style.filter = "none";
      }
      return;
    }

    if (planeFar) {
      planeFar.style.transform = `translate3d(${lerp(0, -18, easeP).toFixed(1)}px, ${lerp(0, -10, easeP).toFixed(1)}px, 0) scale(${lerp(1.0, 1.2, easeP).toFixed(4)})`;
    }
    if (planeMid) {
      const blurPx = rushP > 0.2 ? (rushP - 0.2) * 13 : 0;
      planeMid.style.transform = `translate3d(${lerp(0, -28, easeP).toFixed(1)}px, ${lerp(0, 18, easeP).toFixed(1)}px, 0) scale(${lerp(1.0, 4.7, rushP).toFixed(4)})`;
      planeMid.style.filter = blurPx > 0.3 ? `blur(${blurPx.toFixed(1)}px)` : "none";
    }
  }

  function updateAnimation(now) {
    if (putOnState === "entering") {
      putOnP = clamp((now - animStart) / 840, 0, 1);
      if (putOnP >= 0.48 && arOverlay && !arOverlay.classList.contains("open")) {
        openOverlayDOM();
      }
      if (putOnP >= 1) putOnState = "open";
    } else if (putOnState === "exiting") {
      putOnP = clamp(1 - (now - animStart) / 600, 0, 1);
      if (putOnP <= 0) {
        putOnState = "idle";
        document.body.classList.remove("ar-active");
      }
    }

    applyClubhousePlanes(putOnP);

    if (putOnState === "open" || (putOnState === "entering" && arOverlay && arOverlay.classList.contains("open"))) {
      if (reduced) scanSweep = 1;
      else if (scanAnimStart >= 0) scanSweep = smoothstep(0, 1, clamp((now - scanAnimStart) / 900, 0, 1));
      else scanSweep = 1;
    }
  }

  // =========================================================================
  // 5. STEADY 1X MATCH VISION RENDERING (CLEAN CALLOUTS, ZERO SMEAR, ZERO SHAKE)
  // =========================================================================
  function solveHomography(corners) {
    if (!corners || corners.length !== 4) return null;
    const src = [[-5.485, 0], [5.485, 0], [5.485, 23.77], [-5.485, 23.77]];
    const M = [];
    for (let i = 0; i < 4; i++) {
      const [x, y] = src[i], [u, v] = corners[i];
      M.push([x, y, 1, 0, 0, 0, -u * x, -u * y, u]);
      M.push([0, 0, 0, x, y, 1, -v * x, -v * y, v]);
    }
    for (let col = 0; col < 8; col++) {
      let piv = col;
      for (let r = col + 1; r < 8; r++) if (Math.abs(M[r][col]) > Math.abs(M[piv][col])) piv = r;
      [M[col], M[piv]] = [M[piv], M[col]];
      const d = M[col][col];
      if (Math.abs(d) < 1e-10) return null;
      for (let j = col; j <= 8; j++) M[col][j] /= d;
      for (let r = 0; r < 8; r++) {
        if (r === col) continue;
        const f = M[r][col];
        for (let j = col; j <= 8; j++) M[r][j] -= f * M[col][j];
      }
    }
    const h = M.map((r) => r[8]);
    return [[h[0], h[1], h[2]], [h[3], h[4], h[5]], [h[6], h[7], 1]];
  }

  function projNorm(xm, ym, zm = 0) {
    if (!H_mat) return null;
    const d = H_mat[2][0] * xm + H_mat[2][1] * ym + H_mat[2][2];
    if (Math.abs(d) < 1e-7) return null;
    const u = (H_mat[0][0] * xm + H_mat[0][1] * ym + H_mat[0][2]) / d;
    const v = (H_mat[1][0] * xm + H_mat[1][1] * ym + H_mat[1][2]) / d;
    if (zm > 0) {
      const d2 = H_mat[2][0] * xm + H_mat[2][1] * (ym + 1.0) + H_mat[2][2];
      const v2 = (H_mat[1][0] * xm + H_mat[1][1] * (ym + 1.0) + H_mat[1][2]) / d2;
      const lift = clamp(Math.abs(v - v2) * 3.1, 0.008, 0.055);
      return [u, v - zm * lift];
    }
    return [u, v];
  }

  function roundRect(ctx, x, y, w, h, r) {
    r = Math.min(r, w / 2, h / 2);
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }

  function drawCompactTag(ctx, x, y, text, accentColor, align = "left") {
    ctx.save();
    ctx.font = '600 10.5px "Geist", system-ui, sans-serif';
    const tw = ctx.measureText(text).width;
    const boxW = tw + 22;
    const boxH = 20;
    const bx = align === "right" ? x - boxW : x;
    const by = y - boxH * 0.5;

    roundRect(ctx, bx, by, boxW, boxH, 6);
    ctx.fillStyle = "rgba(14, 18, 16, 0.78)";
    ctx.fill();
    ctx.strokeStyle = "rgba(255, 255, 255, 0.2)";
    ctx.lineWidth = 0.9;
    ctx.stroke();

    ctx.fillStyle = accentColor;
    ctx.beginPath();
    ctx.arc(bx + 8, y, 2.5, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = "#fbf8f2";
    ctx.textAlign = "left";
    ctx.textBaseline = "middle";
    ctx.fillText(text, bx + 14.5, y + 0.5);
    ctx.restore();
  }

  function drawReadablePill(ctx, x, y, text, subtext, accentColor, align = "left") {
    ctx.save();
    const titleFs = 12.5;
    const subFs = 10.5;
    ctx.font = `600 ${titleFs}px "Geist", system-ui, sans-serif`;
    const w1 = ctx.measureText(text).width;
    let w2 = 0;
    if (subtext) {
      ctx.font = `500 ${subFs}px "Geist", system-ui, sans-serif`;
      w2 = ctx.measureText(subtext).width;
    }
    const padX = 10;
    const boxW = Math.max(w1, w2) + padX * 2 + 8;
    const boxH = subtext ? 38 : 24;
    const bx = align === "right" ? x - boxW : (align === "center" ? x - boxW * 0.5 : x);
    const by = y - boxH * 0.5;

    roundRect(ctx, bx, by, boxW, boxH, 8);
    ctx.fillStyle = "rgba(14, 18, 16, 0.82)";
    ctx.fill();
    ctx.strokeStyle = "rgba(255, 255, 255, 0.2)";
    ctx.lineWidth = 1;
    ctx.stroke();

    ctx.fillStyle = accentColor;
    ctx.beginPath();
    ctx.arc(bx + 10, by + (subtext ? 13 : boxH * 0.5), 3, 0, Math.PI * 2);
    ctx.fill();

    ctx.textAlign = "left";
    ctx.textBaseline = "middle";
    ctx.font = `600 ${titleFs}px "Geist", system-ui, sans-serif`;
    ctx.fillStyle = "#fbf8f2";
    ctx.fillText(text, bx + 18, by + (subtext ? 13 : boxH * 0.5 + 0.5));

    if (subtext) {
      ctx.font = `500 ${subFs}px "Geist", system-ui, sans-serif`;
      ctx.fillStyle = accentColor;
      ctx.fillText(subtext, bx + 18, by + 27.5);
    }
    ctx.restore();
  }

  function getPlayersAt(samples, t) {
    if (!samples || !samples.length) return { near: null, far: null };
    let lo = 0, hi = samples.length - 1;
    while (lo < hi) {
      const mid = (lo + hi) >> 1;
      if (samples[mid].t < t) lo = mid + 1; else hi = mid;
    }
    const b = samples[lo], a = lo > 0 ? samples[lo - 1] : b;
    const pick = (xk, yk, ik) => {
      if (a && b && a[xk] != null && b[xk] != null && b.t > a.t && b.t - a.t <= 1.25) {
        const u = clamp((t - a.t) / (b.t - a.t), 0, 1);
        return { x: lerp(a[xk], b[xk], u), y: lerp(a[yk], b[yk], u), inf: !!(a[ik] || b[ik]) };
      }
      if (b && b[xk] != null && Math.abs(b.t - t) <= 0.8) return { x: b[xk], y: b[yk], inf: !!b[ik] };
      if (a && a[xk] != null && Math.abs(a.t - t) <= 0.8) return { x: a[xk], y: a[yk], inf: !!a[ik] };
      return null;
    };
    return { near: pick("nx", "ny", "ni"), far: pick("fx", "fy", "fi") };
  }

  function legBallAt(leg, t) {
    const dt = Math.max(0.001, leg.t1 - leg.t0);
    const u = clamp((t - leg.t0) / dt, 0, 1);
    const K = 0.036;
    const dist = Math.hypot(leg.x1 - leg.x0, leg.y1 - leg.y0);
    let frac = u;
    if (dist > 0.5 && leg.v0 && leg.v0 > 1) {
      const s = Math.log(1 + K * leg.v0 * (u * dt)) / K;
      const sMax = Math.log(1 + K * leg.v0 * dt) / K;
      if (sMax > 0) frac = clamp(s / sMax, 0, 1);
    }
    const x = lerp(leg.x0, leg.x1, frac);
    const y = lerp(leg.y0, leg.y1, frac);
    const z = leg.phase === "flight"
      ? (1 - u) * (leg.kind0 === "far_serve" ? 2.45 : 1.08) + Math.sin(Math.PI * u) * 1.48
      : Math.sin(Math.PI * u) * 1.15;
    return { x, y, z };
  }

  function singlesMarginMeters(x, y) {
    const dx = 4.115 - Math.abs(x);
    const dy = Math.min(y, 23.77 - y);
    return Math.min(dx, dy);
  }

  function drawCourtLinesAndBounces(ctx, vx, vy, vw, vh, t, reveal, visW, visH) {
    if (!H_mat || reveal <= 0.01) return;
    const minY = lerp(24.2, -0.4, reveal);
    const clipSeg = (x1, y1, x2, y2) => {
      if (y1 < minY && y2 < minY) return null;
      let ax = x1, ay = y1, bx = x2, by = y2;
      if (ay < minY) {
        const u = (minY - ay) / Math.max(1e-5, by - ay);
        ax = lerp(ax, bx, u); ay = minY;
      } else if (by < minY) {
        const u = (minY - by) / Math.max(1e-5, ay - by);
        bx = lerp(bx, ax, u); by = minY;
      }
      return [ax, ay, bx, by];
    };
    const seg = (x1, y1, x2, y2, lw, col) => {
      const clipped = clipSeg(x1, y1, x2, y2);
      if (!clipped) return;
      const a = projNorm(clipped[0], clipped[1]), b = projNorm(clipped[2], clipped[3]);
      if (!a || !b) return;
      ctx.strokeStyle = col;
      ctx.lineWidth = lw;
      ctx.beginPath();
      ctx.moveTo(vx + a[0] * vw, vy + a[1] * vh);
      ctx.lineTo(vx + b[0] * vw, vy + b[1] * vh);
      ctx.stroke();
    };

    ctx.save();
    const primary = `rgba(255, 255, 255, ${(0.40 * reveal).toFixed(3)})`;
    const secondary = `rgba(216, 255, 42, ${(0.34 * reveal).toFixed(3)})`;

    seg(-5.485, 0, 5.485, 0, 1.2, primary);
    seg(-5.485, 23.77, 5.485, 23.77, 1.0, primary);
    seg(-5.485, 0, -5.485, 23.77, 0.9, primary);
    seg(5.485, 0, 5.485, 23.77, 0.9, primary);
    seg(-4.115, 0, -4.115, 23.77, 1.25, secondary);
    seg(4.115, 0, 4.115, 23.77, 1.25, secondary);
    seg(-4.115, 5.485, 4.115, 5.485, 1.0, primary);
    seg(-4.115, 18.285, 4.115, 18.285, 1.0, primary);
    seg(0, 5.485, 0, 18.285, 1.0, primary);

    const tick = 5.5;
    [[-4.115, 0], [4.115, 0], [4.115, 23.77], [-4.115, 23.77]].forEach(([cx, cy]) => {
      if (cy < minY) return;
      const pt = projNorm(cx, cy);
      if (!pt) return;
      const x = vx + pt[0] * vw, y = vy + pt[1] * vh;
      ctx.strokeStyle = "rgba(216, 255, 42, 0.92)";
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(x - tick, y); ctx.lineTo(x + tick, y);
      ctx.moveTo(x, y - tick); ctx.lineTo(x, y + tick);
      ctx.stroke();
    });

    const nearCorner = projNorm(-4.115, 0);
    if (nearCorner && reveal > 0.7 && visW >= 540) {
      const cx = clamp(vx + nearCorner[0] * vw, 16, visW - 180);
      const cy = clamp(vy + nearCorner[1] * vh + 22, 34, visH - 22);
      drawReadablePill(ctx, cx, cy, "Court Lines Locked", null, "#d8ff2a", "left");
    }

    for (const ev of cleanRallyEvents) {
      if (ev.kind !== "far_bounce" && ev.kind !== "near_bounce") continue;
      const age = t - ev.t;
      if (age < 0 || age > 1.35) continue;
      const uv = projNorm(ev.x, ev.y, 0);
      if (!uv) continue;
      const bx = vx + uv[0] * vw, by = vy + uv[1] * vh;
      const fade = clamp(1 - Math.max(0, age - 0.85) / 0.5, 0, 1);
      const margin = singlesMarginMeters(ev.x, ev.y);
      const isIn = margin >= -0.05;
      const accent = isIn ? "#d8ff2a" : "#fb7185";

      const isFar = ev.kind === "far_bounce" || ev.y > 11.885;
      ctx.save();
      ctx.globalAlpha = fade;
      // Clean impact dot ONLY (no pulsing circle around far-out impacts!)
      ctx.fillStyle = "rgba(10, 14, 12, 0.55)";
      ctx.beginPath();
      ctx.ellipse(bx, by, isFar ? 4.4 : 5.4, isFar ? 2.2 : 2.6, 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = accent;
      ctx.beginPath();
      ctx.ellipse(bx, by, isFar ? 3.2 : 4.0, isFar ? 1.6 : 1.9, 0, 0, Math.PI * 2);
      ctx.fill();

      if (visW >= 460) {
        const distCm = Math.abs(Math.round(margin * 100));
        const callText = isIn
          ? (distCm < 150 ? `IN · ${distCm} cm` : "IN")
          : `OUT · ${distCm} cm`;
        // Long diagonal leader line pushing the compact label well clear of the bounce, net & court view
        const onRight = bx >= visW * 0.44;
        const dx = Math.round(clamp(visW * 0.115, 84, 122));
        const dy = Math.round(clamp(visH * 0.125, 70, 98));
        const elbowX = clamp(bx + (onRight ? dx : -dx), 22, visW - 22);
        const elbowY = clamp(by - dy, 24, visH - 36);
        const tailX = clamp(elbowX + (onRight ? 18 : -18), 22, visW - 22);

        ctx.strokeStyle = accent;
        ctx.lineWidth = 1.05;
        ctx.beginPath();
        ctx.moveTo(bx + (onRight ? 3 : -3), by - 1.5);
        ctx.lineTo(elbowX, elbowY);
        ctx.lineTo(tailX, elbowY);
        ctx.stroke();
        drawCompactTag(ctx, tailX + (onRight ? 2 : -2), elbowY, callText, accent, onRight ? "left" : "right");
      }
      ctx.restore();
    }
    ctx.restore();
  }

  // Sub-frame interpolated, pixel-exact WASB ball tracker (glued directly to real ballPx!)
  // Breaks cleanly across any tracking gap (>0.11s), teleport (>12% frame), or post-rally dead time (>6.9s).
  function sampleBallPxAt(ballPx, t) {
    if (!ballPx || !ballPx.length) return null;
    let lo = 0, hi = ballPx.length - 1;
    while (lo < hi) {
      const mid = (lo + hi + 1) >> 1;
      if (ballPx[mid][0] <= t) lo = mid; else hi = mid - 1;
    }
    const a = ballPx[lo];
    if (!a || t < a[0] - 0.04) return null;
    const b = lo + 1 < ballPx.length ? ballPx[lo + 1] : null;

    // Gentle fade-in/out near segment gaps so occlusion transitions feel calm, never jarring
    const prev = lo > 0 ? ballPx[lo - 1] : null;
    const gapBefore = !prev || (a[0] - prev[0] > 0.11);
    const gapAfter = !b || (b[0] - a[0] > 0.11);
    let edgeAlpha = 1.0;
    if (gapBefore) edgeAlpha = Math.min(edgeAlpha, clamp((t - a[0] + 0.03) / 0.09, 0.2, 1));
    if (gapAfter) edgeAlpha = Math.min(edgeAlpha, clamp((a[0] + 0.055 - t) / 0.07, 0, 1));

    // Linearly interpolate between consecutive 30fps detections for silky 60fps pixel-lock
    if (b && b[0] > a[0] && b[0] - a[0] <= 0.11) {
      const dist = Math.hypot(b[1] - a[1], b[2] - a[2]);
      if (dist <= 0.12 && (a[3] === b[3] || dist <= 0.09)) {
        const u = clamp((t - a[0]) / (b[0] - a[0]), 0, 1);
        return { u: lerp(a[1], b[1], u), v: lerp(a[2], b[2], u), lo, alpha: edgeAlpha };
      }
    }
    if (Math.abs(t - a[0]) <= 0.055) {
      return { u: a[1], v: a[2], lo, alpha: edgeAlpha };
    }
    return null;
  }

  function drawCleanBallAndSpeed(ctx, vx, vy, vw, vh, t, reveal, visW, visH) {
    if (!H_mat || reveal <= 0.1) return;
    const ballPx = cleanBallPx;
    const cur = sampleBallPxAt(ballPx, t);

    if (cur) {
      // Compact, refined short flight whisper (0.095s max, NO circle around the ball!)
      const trailSpan = 0.095;
      const trail = [];
      const curX = vx + cur.u * vw;
      const curY = vy + cur.v * vh;
      trail.push({ x: curX, y: curY, dt: 0 });

      let prev = [t, cur.u, cur.v];
      for (let i = cur.lo; i >= 0; i--) {
        const p = ballPx[i];
        const age = t - p[0];
        if (age > trailSpan) break;
        const stepDt = prev[0] - p[0];
        const stepDist = Math.hypot(prev[1] - p[1], prev[2] - p[2]);
        if (stepDt > 0.12 || stepDist > 0.14) break;
        const px = vx + p[1] * vw;
        const py = vy + p[2] * vh;
        if (Math.hypot(px - trail[trail.length - 1].x, py - trail[trail.length - 1].y) >= 1.8) {
          trail.push({ x: px, y: py, dt: age });
        }
        prev = p;
      }
      trail.reverse();

      // Perspective-scaled line weight (delicate & crisp on the far side of the court)
      const depthScale = clamp((cur.v - 0.36) / 0.28, 0.55, 1.0);
      const rgb = "216, 255, 42";
      ctx.save();
      ctx.globalAlpha = clamp((cur.alpha ?? 1) * reveal, 0, 1);
      ctx.lineCap = "round";
      ctx.lineJoin = "round";

      if (trail.length >= 2) {
        for (let i = 1; i < trail.length; i++) {
          const a = trail[i - 1], b = trail[i];
          const frac = clamp(1 - b.dt / trailSpan, 0, 1);
          ctx.strokeStyle = `rgba(${rgb}, ${(0.06 + 0.74 * frac * frac).toFixed(3)})`;
          ctx.lineWidth = (0.7 + 1.15 * frac) * depthScale;
          ctx.beginPath();
          ctx.moveTo(a.x, a.y);
          ctx.lineTo(b.x, b.y);
          ctx.stroke();
        }
      }
      ctx.restore();
    }

    let active = null;
    for (const r of (clip.reps || [])) {
      if (t >= r.hit && t <= r.hit + 1.55) {
        const strokeName = (r.stroke || "Shot").replace(/^\w/, (c) => c.toUpperCase());
        const title = typeof r.speed_mph === "number" ? `${Math.round(r.speed_mph)} mph · ${strokeName}` : strokeName;
        const sub = r.direction && r.depth ? `${r.depth} ${r.direction}` : "Tracked from baseline";
        active = { title, sub, age: t - r.hit, x: r.court_x, y: r.court_y, isNear: true };
        break;
      }
    }
    if (!active) {
      for (const ev of cleanRallyEvents) {
        if (typeof ev.speed_mph === "number" && ev.speed_mph >= 38 && t >= ev.t && t <= ev.t + 1.45) {
          const label = ev.kind === "far_serve" ? "Serve" : (ev.kind === "near_hit" ? "Forehand" : "Return");
          active = {
            title: `${Math.round(ev.speed_mph)} mph · ${label}`,
            sub: ev.kind === "near_hit" ? "Near player" : "Far player",
            age: t - ev.t,
            x: ev.x,
            y: ev.y,
            isNear: ev.kind === "near_hit",
          };
          break;
        }
      }
    }
    if (!active) return;

    const fade = (active.age < 0.14 ? active.age / 0.14 : active.age > 1.1 ? (1.55 - active.age) / 0.45 : 1) * reveal;
    if (fade <= 0.02) return;

    const uv = projNorm(active.x ?? 0, active.y ?? (active.isNear ? 1.5 : 22), 1.8);
    if (!uv) return;
    const ax = clamp(vx + uv[0] * vw, 32, visW - 32);
    const ay = clamp(vy + uv[1] * vh, 50, visH - 60);
    const onRight = ax < visW * 0.56;
    const lx = clamp(ax + (onRight ? 26 : -26), 16, visW - 16);
    const ly = clamp(ay - 22, 34, visH - 44);
    const accent = active.isNear ? "#d8ff2a" : "#7dd3fc";

    ctx.save();
    ctx.globalAlpha = clamp(fade, 0, 1);
    ctx.strokeStyle = accent;
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    ctx.arc(ax, ay, 3.0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(ax + (onRight ? 3 : -3), ay - 2);
    ctx.lineTo(lx, ly);
    ctx.stroke();
    drawReadablePill(ctx, lx, ly, active.title, active.sub, accent, onRight ? "left" : "right");
    ctx.restore();
  }

  function drawGlassMiniCourt(t) {
    if (!miniCanvas || !clip) return;
    const rect = miniCanvas.getBoundingClientRect();
    if (rect.width < 16 || rect.height < 16) return;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const tw = Math.round(rect.width * dpr), th = Math.round(rect.height * dpr);
    if (miniCanvas.width !== tw || miniCanvas.height !== th) {
      miniCanvas.width = tw;
      miniCanvas.height = th;
    }
    const ctx = miniCanvas.getContext("2d");
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const W = rect.width, H = rect.height;
    ctx.clearRect(0, 0, W, H);

    const padX = W * 0.12, padY = H * 0.08;
    const cw = W - padX * 2, ch = H - padY * 2;
    const mx = (xm) => padX + ((clamp(xm, -6.4, 6.4) + 5.485) / 10.97) * cw;
    const my = (ym) => padY + ((23.77 - clamp(ym, -3.5, 27.5)) / 23.77) * ch;

    ctx.fillStyle = "rgba(23, 51, 39, 0.55)";
    ctx.fillRect(padX, padY, cw, ch);

    ctx.strokeStyle = "rgba(248, 251, 255, 0.55)";
    ctx.lineWidth = 1;
    ctx.strokeRect(padX, padY, cw, ch);

    const sl = mx(-4.115), sr = mx(4.115), mid = mx(0);
    const ny1 = my(5.485), ny2 = my(18.285), netY = my(11.885);
    ctx.beginPath();
    ctx.moveTo(sl, padY); ctx.lineTo(sl, padY + ch);
    ctx.moveTo(sr, padY); ctx.lineTo(sr, padY + ch);
    ctx.moveTo(sl, ny1); ctx.lineTo(sr, ny1);
    ctx.moveTo(sl, ny2); ctx.lineTo(sr, ny2);
    ctx.moveTo(mid, ny1); ctx.lineTo(mid, ny2);
    ctx.stroke();

    ctx.setLineDash([3, 2.5]);
    ctx.strokeStyle = "rgba(216, 255, 42, 0.65)";
    ctx.beginPath(); ctx.moveTo(padX - 4, netY); ctx.lineTo(padX + cw + 4, netY); ctx.stroke();
    ctx.setLineDash([]);

    const legs = cleanBallLegs;
    let curLeg = null, lastLeg = null;
    for (const l of legs) {
      if (t >= l.t0 && t <= l.t1) { curLeg = l; break; }
      if (l.t1 <= t) lastLeg = l;
    }
    const refLeg = curLeg || (lastLeg && t - lastLeg.t1 <= 0.9 ? lastLeg : null);
    if (refLeg) {
      const recent = legs.filter((l) => l.rally_id === refLeg.rally_id && l.t0 <= t).slice(-4);
      for (const l of recent) {
        const isCur = l === curLeg;
        const b = isCur ? legBallAt(l, t) : { x: l.x1, y: l.y1 };
        ctx.strokeStyle = l.dir === "out"
          ? (isCur ? "#d8ff2a" : "rgba(216, 255, 42, 0.34)")
          : (isCur ? "#7dd3fc" : "rgba(125, 211, 252, 0.34)");
        ctx.lineWidth = isCur ? 1.8 : 1.0;
        ctx.beginPath(); ctx.moveTo(mx(l.x0), my(l.y0)); ctx.lineTo(mx(b.x), my(b.y)); ctx.stroke();
        if (l.phase === "flight" && t >= l.t1) {
          ctx.fillStyle = l.dir === "out" ? "#d8ff2a" : "#7dd3fc";
          ctx.beginPath(); ctx.arc(mx(l.x1), my(l.y1), 2.3, 0, Math.PI * 2); ctx.fill();
        }
        if (isCur) {
          ctx.fillStyle = "#ffffff";
          ctx.beginPath(); ctx.arc(mx(b.x), my(b.y), 2.8, 0, Math.PI * 2); ctx.fill();
        }
      }
    }

    const { near, far } = getPlayersAt(clip.samples, t);
    if (near) {
      ctx.fillStyle = "#d8ff2a";
      ctx.beginPath(); ctx.arc(mx(near.x), my(near.y), 4.0, 0, Math.PI * 2); ctx.fill();
    }
    if (far) {
      ctx.fillStyle = "#7dd3fc";
      ctx.beginPath(); ctx.arc(mx(far.x), my(far.y), 3.8, 0, Math.PI * 2); ctx.fill();
    }
  }

  function drawVideoSource(ctx, vx, vy, vw, vh) {
    if (arVideo.readyState >= 2 && arVideo.videoWidth > 0) {
      ctx.drawImage(arVideo, vx, vy, vw, vh);
      if (frameCache.width !== arVideo.videoWidth || frameCache.height !== arVideo.videoHeight) {
        frameCache.width = arVideo.videoWidth;
        frameCache.height = arVideo.videoHeight;
      }
      frameCache.getContext("2d").drawImage(arVideo, 0, 0);
      frameCacheValid = true;
      return true;
    }
    if (frameCacheValid && frameCache.width > 0) {
      ctx.drawImage(frameCache, vx, vy, vw, vh);
      return true;
    }
    if (posterImg && posterImg.complete && posterImg.naturalWidth > 0) {
      ctx.drawImage(posterImg, vx, vy, vw, vh);
      return true;
    }
    return false;
  }

  function updateStep1Badges(t) {
    if (!clip) return;
    let latestMph = clip.id === "stanford" ? 110 : 92;
    let latestCall = "In";
    let shots = 0;

    for (const ev of cleanRallyEvents) {
      if (ev.t > t) break;
      if (typeof ev.speed_mph === "number" && ev.speed_mph >= 38) latestMph = Math.round(ev.speed_mph);
      if (ev.kind === "far_bounce" || ev.kind === "near_bounce") {
        latestCall = singlesMarginMeters(ev.x, ev.y) >= -0.05 ? "In" : "Out";
      }
      if (ev.kind === "far_serve" || ev.kind === "near_hit" || ev.kind === "far_hit") shots++;
    }
    if (storySpeedBadge) storySpeedBadge.textContent = `${latestMph} mph`;
    if (storyCallBadge) storyCallBadge.textContent = latestCall;
    if (storyRallyBadge) storyRallyBadge.textContent = shots > 0 ? `Shot ${shots}` : "Live 2D";
  }

  function drawArStage() {
    if (!clip || !arCanvas || !arOverlay || !arOverlay.classList.contains("open") || currentStep !== 1) return;

    // Loop cleanly right after the active rally track finishes (derived automatically from sanitized telemetry)
    if (!arVideo.paused && arVideo.currentTime >= rallyLoopEnd) {
      arVideo.currentTime = rallyLoopStart;
      exactMediaTime = rallyLoopStart;
    }

    const t = exactMediaTime != null && Math.abs(exactMediaTime - (arVideo.currentTime || 0)) < 0.2
      ? exactMediaTime
      : (arVideo.currentTime || 0);
    updateStep1Badges(t);

    const rect = arCanvas.getBoundingClientRect();
    if (rect.width < 20 || rect.height < 20) return;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const tw = Math.round(rect.width * dpr), th = Math.round(rect.height * dpr);
    if (arCanvas.width !== tw || arCanvas.height !== th) {
      arCanvas.width = tw;
      arCanvas.height = th;
    }
    const ctx = arCanvas.getContext("2d");
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const W = rect.width, H = rect.height;
    ctx.fillStyle = "#0a0c0e";
    ctx.fillRect(0, 0, W, H);

    const srcW = arVideo.videoWidth || (posterImg && posterImg.naturalWidth) || 1280;
    const srcH = arVideo.videoHeight || (posterImg && posterImg.naturalHeight) || 720;
    const scale = Math.max(W / srcW, H / srcH);
    const vw = srcW * scale, vh = srcH * scale;
    const vx = (W - vw) * 0.5, vy = (H - vh) * 0.5;

    drawVideoSource(ctx, vx, vy, vw, vh);
    drawCourtLinesAndBounces(ctx, vx, vy, vw, vh, t, scanSweep, W, H);
    drawCleanBallAndSpeed(ctx, vx, vy, vw, vh, t, Math.max(0.55, scanSweep), W, H);
    drawGlassMiniCourt(t);
  }

  // =========================================================================
  // 6. CLIP LOADING, COMFORTABLE 0.65X PACE & SIMPLE PLAY/PAUSE
  // =========================================================================
  function loadClip(id, autoplay = false, triggerScan = false) {
    const next = clips.find((c) => c.id === id) || clips[0];
    if (!next) return;
    clip = next;
    H_mat = solveHomography(clip.corners);
    // Run general clip-agnostic sanitizer + continuous gap-bridging pipeline directly on raw WASB output
    const sanitized = sanitizeRallyEvents(clip.rallyEvents || [], clip.ballLegs || []);
    cleanRallyEvents = sanitized.events;
    cleanBallLegs = sanitized.legs;
    cleanBallPx = sanitizeBallTrack(clip.ballPx || [], cleanRallyEvents);
    rallyLoopStart = cleanBallPx.length ? Math.max(0, cleanBallPx[0][0] + 0.15) : 0;
    rallyLoopEnd = cleanBallPx.length ? Math.min(clip.duration || 8.6, cleanBallPx[cleanBallPx.length - 1][0] + 0.35) : (clip.duration || 8.6);
    frameCacheValid = false;
    exactMediaTime = null;
    posterImg = new Image();
    if (clip.poster) posterImg.src = clip.poster;
    if (triggerScan && !reduced) scanAnimStart = performance.now();

    arVideo.src = clip.video;
    arVideo.playbackRate = comfortablePace ? 0.65 : 1.0;
    arVideo.load();
    if (autoplay && !reduced) {
      arVideo.play().then(() => setPlayButtonState(true)).catch(() => setPlayButtonState(false));
    } else {
      setPlayButtonState(false);
    }
  }

  if (arSpeedBtn) {
    arSpeedBtn.addEventListener("click", () => {
      comfortablePace = !comfortablePace;
      arSpeedBtn.setAttribute("aria-pressed", String(comfortablePace));
      arSpeedBtn.textContent = comfortablePace ? "0.65x Pace" : "1x Real Time";
      arVideo.playbackRate = comfortablePace ? 0.65 : 1.0;
    });
  }

  const togglePlay = () => {
    if (arVideo.paused) {
      arVideo.play().then(() => setPlayButtonState(true)).catch(() => setPlayButtonState(false));
    } else {
      arVideo.pause();
      setPlayButtonState(false);
    }
  };
  if (arPlayBtn) arPlayBtn.addEventListener("click", togglePlay);
  if (arCanvas) arCanvas.addEventListener("click", togglePlay);

  fetch("assets/video/ar-telemetry.json?v=4")
    .then((r) => r.json())
    .then((data) => {
      clips = data;
      loadClip(clips[0]?.id, false, false);
    })
    .catch(() => {});

  function frame(now) {
    updateAnimation(now);
    drawArStage();
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
})();
