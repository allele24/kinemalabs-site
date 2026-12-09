// Kinema Pro-Shop Counter + Steady Split-Showcase AR Demo & Synced iPhone App Engine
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

  // Split Showcase AR Demo DOM
  const arOverlay = document.getElementById("arOverlay");
  const takeOffBtn = document.getElementById("takeOffBtn");
  const arVideo = document.getElementById("arSrcVideo");
  const arCanvas = document.getElementById("arWorldCanvas");
  const miniCanvas = document.getElementById("arMiniCanvas");
  const courtMapCard = document.getElementById("courtMapCard");
  const arScrub = document.getElementById("arScrub");
  const arTime = document.getElementById("arTime");
  const arPlayBtn = document.getElementById("arPlayBtn");
  const arPlayIcon = document.getElementById("arPlayIcon");
  const arPlayLabel = document.getElementById("arPlayLabel");
  const slowBtn = document.getElementById("arSlowBtn");
  const hudStatusDot = document.getElementById("hudStatusDot");
  const demoLiveStatus = document.getElementById("demoLiveStatus");
  const playerMarkers = document.getElementById("playerMarkers");

  // Synced iPhone App Companion DOM
  const appTabs = [...document.querySelectorAll("[data-app-tab]")];
  const panelMatch = document.getElementById("panelMatch");
  const panelCoaching = document.getElementById("panelCoaching");
  const nowKicker = document.getElementById("nowKicker");
  const nowHeadline = document.getElementById("nowHeadline");
  const nowDetail = document.getElementById("nowDetail");
  const shotLogEl = document.getElementById("shotLog");
  const clipButtons = [...document.querySelectorAll("[data-ar-clip]")];

  const toggleBall = document.getElementById("toggleBall");
  const toggleLines = document.getElementById("toggleLines");
  const toggleMap = document.getElementById("toggleMap");

  // State
  let putOnState = "idle"; // "idle" | "entering" | "open" | "exiting"
  let animStart = 0;
  let putOnP = 0;
  let scanAnimStart = -1;
  let scanSweep = 0;

  let clips = [];
  let clip = null;
  let H_mat = null;
  let posterImg = null;
  let timelineShots = [];
  let activeShotIndex = -1;
  const frameCache = document.createElement("canvas");
  let frameCacheValid = false;

  let showBall = true;
  let showLines = true;
  let showMap = true;
  let slowmo = false;
  let coachingPlayedOnce = false;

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
  // 3. CLICK-TRIGGERED "ENTER DEMO" ZOOM & REVERSE EXIT
  // =========================================================================
  function setPlayButtonState(playing) {
    if (arPlayIcon) arPlayIcon.innerHTML = playing ? "&#10074;&#10074;" : "&#9654;";
    if (arPlayLabel) arPlayLabel.textContent = playing ? "Pause" : "Play";
  }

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
    if (clip && !reduced) {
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
    if (e.key !== "Escape") return;
    if (putOnState === "open" || putOnState === "entering") {
      exitArGlasses();
    } else if (clipboardOverlay && clipboardOverlay.classList.contains("open")) {
      closeClipboardOverlay();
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
      else if (scanAnimStart >= 0) scanSweep = smoothstep(0, 1, clamp((now - scanAnimStart) / 920, 0, 1));
      else scanSweep = 1;
    }
  }

  // =========================================================================
  // 4. STEADY COURT HOMOGRAPHY & CALM OPTICAL AR RENDERING (ZERO SHAKE / ZERO SMEAR)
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

    // Accent indicator dot on left edge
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
    const primary = `rgba(255, 255, 255, ${(0.42 * reveal).toFixed(3)})`;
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

    // Subtle corner lock brackets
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

    // Subtle plain-English court calibration callout on near-left baseline corner
    const nearCorner = projNorm(-4.115, 0);
    if (nearCorner && reveal > 0.7 && visW >= 540) {
      const cx = clamp(vx + nearCorner[0] * vw, 16, visW - 180);
      const cy = clamp(vy + nearCorner[1] * vh + 22, 34, visH - 22);
      drawReadablePill(ctx, cx, cy, "Court Lines Tracked", null, "#d8ff2a", "left");
    }

    // Bounce rings + crisp plain-English IN / OUT calls
    for (const ev of (clip.rallyEvents || [])) {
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

      ctx.save();
      ctx.globalAlpha = fade;
      ctx.fillStyle = accent;
      ctx.beginPath();
      ctx.ellipse(bx, by, 4.2, 2.0, 0, 0, Math.PI * 2);
      ctx.fill();

      const ringGrow = clamp(age / 0.55, 0, 1);
      ctx.strokeStyle = accent;
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.ellipse(bx, by, 6 + ringGrow * 14, 2.6 + ringGrow * 5.2, 0, 0, Math.PI * 2);
      ctx.stroke();

      if (visW >= 460) {
        const distCm = Math.abs(Math.round(margin * 100));
        const callTitle = isIn ? "IN" : "OUT";
        const callSub = isIn
          ? (distCm < 150 ? `${distCm} cm inside line` : "Inside court")
          : `${distCm} cm wide`;
        const lx = clamp(bx + 18, 16, visW - 150);
        const ly = clamp(by - 20, 34, visH - 42);
        ctx.strokeStyle = accent;
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.moveTo(bx + 4, by - 2);
        ctx.lineTo(lx, ly);
        ctx.stroke();
        drawReadablePill(ctx, lx, ly, `Bounce: ${callTitle}`, callSub, accent, "left");
      }
      ctx.restore();
    }
    ctx.restore();
  }

  // CRISP, DELICATE BALL ARC & PRECISION MARKER (NEVER smears, NEVER bunches up!)
  function drawCleanBallAndSpeed(ctx, vx, vy, vw, vh, t, reveal, visW, visH) {
    if (!H_mat || reveal <= 0.1) return;
    const legs = clip.ballLegs || [];
    const curLeg = legs.find((l) => t >= l.t0 && t <= l.t1);

    if (curLeg) {
      const dist = Math.hypot(curLeg.x1 - curLeg.x0, curLeg.y1 - curLeg.y0);
      if (dist > 1.2) {
        const pts = [];
        const trailSpan = 0.21; // Short, crisp 0.21s optical arc — zero comet smear!
        const steps = 14;
        for (let k = steps; k >= 0; k--) {
          const tk = t - (k / steps) * trailSpan;
          if (tk < curLeg.t0) continue;
          const b3 = legBallAt(curLeg, tk);
          const uv = projNorm(b3.x, b3.y, b3.z);
          if (uv) {
            const px = vx + uv[0] * vw;
            const py = vy + uv[1] * vh;
            // Skip stagnant points so the arc never clumps or bunches up
            if (pts.length > 0 && Math.hypot(px - pts[pts.length - 1].x, py - pts[pts.length - 1].y) < 1.2) continue;
            pts.push({ x: px, y: py, frac: 1 - k / steps });
          }
        }

        const isOut = curLeg.dir === "out";
        const rgb = isOut ? "216, 255, 42" : "125, 211, 252";
        ctx.save();
        ctx.lineCap = "round";
        ctx.lineJoin = "round";
        for (let i = 1; i < pts.length; i++) {
          const a = pts[i - 1], b = pts[i];
          ctx.strokeStyle = `rgba(${rgb}, ${(0.08 + 0.78 * b.frac * b.frac).toFixed(3)})`;
          ctx.lineWidth = 0.9 + 1.5 * b.frac; // Crisp 1–2.4px optical line, NO 12px blur blob!
          ctx.beginPath();
          ctx.moveTo(a.x, a.y);
          ctx.lineTo(b.x, b.y);
          ctx.stroke();
        }

        // Precision optical ball target ring at current ball position
        const head = pts[pts.length - 1];
        if (head) {
          ctx.strokeStyle = `rgba(${rgb}, 0.96)`;
          ctx.lineWidth = 1.75;
          ctx.beginPath();
          ctx.arc(head.x, head.y, 6.2, 0, Math.PI * 2);
          ctx.stroke();

          ctx.fillStyle = "#ffffff";
          ctx.beginPath();
          ctx.arc(head.x, head.y, 2.2, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      }
    }

    // Plain-English shot speed & stroke callout pill near strike point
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
      for (const ev of (clip.rallyEvents || [])) {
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
    ctx.arc(ax, ay, 3.2, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(ax + (onRight ? 3 : -3), ay - 2);
    ctx.lineTo(lx, ly);
    ctx.stroke();
    drawReadablePill(ctx, lx, ly, active.title, active.sub, accent, onRight ? "left" : "right");
    ctx.restore();
  }

  function drawGlassMiniCourt(t) {
    if (!miniCanvas || !clip || !showMap) return;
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

    const legs = clip.ballLegs || [];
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

  // =========================================================================
  // 5. SYNCED PLAIN-ENGLISH LIVE MOMENT CARD & CLICKABLE SHOT LOG
  // =========================================================================
  function formatClock(sec) {
    const s = Math.max(0, Math.floor(sec));
    const m = Math.floor(s / 60);
    const r = s % 60;
    return `${m}:${r < 10 ? "0" : ""}${r}`;
  }

  function buildShotLogForClip(c) {
    timelineShots = [];
    const reps = c.reps || [];
    for (const ev of (c.rallyEvents || [])) {
      if (ev.kind === "far_bounce" || ev.kind === "near_bounce") {
        const margin = singlesMarginMeters(ev.x, ev.y);
        const isIn = margin >= -0.05;
        const distCm = Math.abs(Math.round(margin * 100));
        timelineShots.push({
          t: ev.t,
          title: isIn ? "Bounce called In" : "Bounce called Out",
          badge: isIn ? "IN" : "OUT",
          kicker: "LINE CALL",
          detail: isIn
            ? `Landed ${distCm < 150 ? `${distCm} cm inside the line` : "cleanly inside the singles court"}.`
            : `Landed ${distCm} cm outside the line.`,
        });
      } else if (ev.kind === "near_hit" || ev.kind === "far_hit" || ev.kind === "far_serve") {
        const rep = reps.find((r) => Math.abs(r.hit - ev.t) < 0.25);
        const rawStroke = (rep && rep.stroke) || ev.stroke || (ev.kind === "far_serve" ? "serve" : (ev.kind === "far_hit" ? "return" : "forehand"));
        const stroke = rawStroke.charAt(0).toUpperCase() + rawStroke.slice(1);
        const mph = typeof ev.speed_mph === "number" ? Math.round(ev.speed_mph)
          : (rep && typeof rep.speed_mph === "number" ? Math.round(rep.speed_mph) : null);
        const depthDir = rep && rep.depth && rep.direction ? `${rep.depth} ${rep.direction}` : null;
        timelineShots.push({
          t: ev.t,
          title: mph ? `${stroke} · ${mph} mph` : (depthDir ? `${stroke} (${depthDir})` : stroke),
          badge: mph ? `${mph} mph` : (depthDir ? "Deep" : "Shot"),
          kicker: ev.kind === "near_hit" ? "NEAR PLAYER" : "FAR PLAYER",
          detail: mph
            ? `Kinema measured this ${stroke.toLowerCase()} at ${mph} mph from a single phone behind the baseline.`
            : `Detected ${depthDir ? `${depthDir} ` : ""}${stroke.toLowerCase()} and plotted landing spot on the 2D court.`,
        });
      }
    }

    // Keep clean top 5 distinct rally moments for scannability
    timelineShots = timelineShots.slice(0, 6);
    activeShotIndex = -1;

    if (shotLogEl) {
      shotLogEl.textContent = "";
      timelineShots.forEach((s, idx) => {
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "shot-row";
        btn.dataset.shotIdx = String(idx);
        btn.innerHTML = `<span class="shot-time"></span><span class="shot-title"></span><span class="shot-badge"></span>`;
        btn.querySelector(".shot-time").textContent = formatClock(s.t);
        btn.querySelector(".shot-title").textContent = s.title;
        btn.querySelector(".shot-badge").textContent = s.badge;
        btn.addEventListener("click", () => {
          arVideo.currentTime = Math.max(0, s.t - 0.08);
          if (arVideo.paused) {
            arVideo.play().then(() => setPlayButtonState(true)).catch(() => {});
          }
        });
        shotLogEl.appendChild(btn);
      });
    }

    if (playerMarkers) {
      playerMarkers.textContent = "";
      const dur = c.duration || 8.6;
      timelineShots.forEach((s) => {
        const dot = document.createElement("span");
        dot.className = "player-marker-dot";
        dot.style.left = `${clamp((s.t / dur) * 100, 2, 98).toFixed(1)}%`;
        playerMarkers.appendChild(dot);
      });
    }
  }

  function updateCompanionReadout(t) {
    if (!clip) return;
    if (hudStatusDot) hudStatusDot.classList.toggle("locked", scanSweep > 0.35);

    let idx = -1;
    for (let i = 0; i < timelineShots.length; i++) {
      if (t >= timelineShots[i].t - 0.08) idx = i;
    }

    if (idx !== activeShotIndex) {
      activeShotIndex = idx;
      if (shotLogEl) {
        shotLogEl.querySelectorAll(".shot-row").forEach((row, rIdx) => {
          row.classList.toggle("active", rIdx === idx);
        });
      }
      if (idx >= 0) {
        const cur = timelineShots[idx];
        if (nowKicker) nowKicker.textContent = cur.kicker;
        if (nowHeadline) nowHeadline.textContent = cur.title;
        if (nowDetail) nowDetail.textContent = cur.detail;
        if (demoLiveStatus) demoLiveStatus.textContent = `${cur.title} — tracked on-device`;
      } else {
        if (nowKicker) nowKicker.textContent = "MATCH VISION READY";
        if (nowHeadline) nowHeadline.textContent = clip.id === "stanford" ? "Outdoor College Rally" : "Indoor Club Rally";
        if (nowDetail) nowDetail.textContent = "Watch Kinema lock onto the court lines, measure serve speed, and call each bounce automatically.";
        if (demoLiveStatus) demoLiveStatus.textContent = "Recorded on one iPhone behind the baseline";
      }
    }
  }

  function drawArStage() {
    if (!clip || !arCanvas || !arOverlay || !arOverlay.classList.contains("open")) return;

    const t = arVideo.currentTime || 0;
    const dur = arVideo.duration || clip.duration || 8.6;
    updateCompanionReadout(t);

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
    if (arScrub && !arScrub.matches(":active")) {
      arScrub.max = dur.toFixed(2);
      arScrub.value = t.toFixed(2);
    }
    if (arTime) {
      arTime.textContent = `${formatClock(t)} / ${formatClock(dur)}`;
    }

    ctx.fillStyle = "#0a0c0e";
    ctx.fillRect(0, 0, W, H);

    const srcW = arVideo.videoWidth || (posterImg && posterImg.naturalWidth) || 1280;
    const srcH = arVideo.videoHeight || (posterImg && posterImg.naturalHeight) || 720;

    // 100% steady camera cover framing — ZERO VR shake!
    const scale = Math.max(W / srcW, H / srcH);
    const vw = srcW * scale;
    const vh = srcH * scale;
    const vx = (W - vw) * 0.5;
    const vy = (H - vh) * 0.5;

    drawVideoSource(ctx, vx, vy, vw, vh);

    if (showLines) {
      drawCourtLinesAndBounces(ctx, vx, vy, vw, vh, t, scanSweep, W, H);
    }
    if (showBall) {
      drawCleanBallAndSpeed(ctx, vx, vy, vw, vh, t, Math.max(0.55, scanSweep), W, H);
    }

    drawGlassMiniCourt(t);
  }

  // =========================================================================
  // 6. CONTROLS, FEATURE TOGGLES, TABS & CLIP LOADING
  // =========================================================================
  function loadClip(id, autoplay = false, triggerScan = false) {
    const next = clips.find((c) => c.id === id) || clips[0];
    if (!next) return;
    clip = next;
    H_mat = solveHomography(clip.corners);
    frameCacheValid = false;
    posterImg = new Image();
    if (clip.poster) posterImg.src = clip.poster;
    if (triggerScan && !reduced) scanAnimStart = performance.now();

    buildShotLogForClip(clip);
    updateCompanionReadout(0);

    clipButtons.forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.arClip === clip.id)));
    arVideo.src = clip.video;
    arVideo.playbackRate = slowmo ? 0.5 : 1.0;
    arVideo.load();
    if (autoplay && !reduced) {
      arVideo.play().then(() => setPlayButtonState(true)).catch(() => setPlayButtonState(false));
    } else {
      setPlayButtonState(false);
    }
  }

  clipButtons.forEach((b) => b.addEventListener("click", () => {
    loadClip(b.dataset.arClip, true, true);
  }));

  if (toggleBall) toggleBall.addEventListener("change", () => { showBall = toggleBall.checked; });
  if (toggleLines) toggleLines.addEventListener("change", () => { showLines = toggleLines.checked; });
  if (toggleMap) {
    toggleMap.addEventListener("change", () => {
      showMap = toggleMap.checked;
      if (courtMapCard) courtMapCard.classList.toggle("hidden", !showMap);
    });
  }

  // Live Match vs Voice Coaching iPhone App tabs
  appTabs.forEach((tab) => {
    tab.addEventListener("click", () => {
      const target = tab.dataset.appTab;
      appTabs.forEach((t) => t.setAttribute("aria-selected", String(t === tab)));
      if (panelMatch) panelMatch.hidden = target !== "match";
      if (panelCoaching) panelCoaching.hidden = target !== "coaching";
      if (target === "coaching" && !coachingPlayedOnce) {
        coachingPlayedOnce = true;
        const replay = panelCoaching && panelCoaching.querySelector("[data-replay]");
        if (replay) setTimeout(() => replay.click(), 180);
      }
    });
  });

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
  if (arScrub) arScrub.addEventListener("input", () => { arVideo.currentTime = parseFloat(arScrub.value); });

  if (slowBtn) {
    slowBtn.addEventListener("click", () => {
      slowmo = !slowmo;
      slowBtn.setAttribute("aria-pressed", String(slowmo));
      slowBtn.textContent = slowmo ? "Slow Motion: On" : "Slow Motion";
      arVideo.playbackRate = slowmo ? 0.5 : 1.0;
    });
  }

  fetch("assets/video/ar-telemetry.json")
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
