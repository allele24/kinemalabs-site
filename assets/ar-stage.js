// Kinema Scene-Integrated Clubhouse + Click-Triggered AR Glasses Engine:
// - Main page: calm 3-plane sunlit Hamptons clubhouse storage room with subtle 2.5D pointer depth
//   (shelves shift gently through the transparent lenses of the AR glasses; ZERO scroll-hijack).
// - Click "Put on the AR glasses" (or click the physical glasses on the shelf): runs the smooth
//   3-plane forward animation (shutters part, walnut counter & glasses glide into optical focus blur)
//   and opens the full-screen Open-Periphery Waveguide AR Match Demo over clean real tennis footage.
// - Click "Take off glasses" or press Escape: reverses smoothly back onto the clubhouse shelf.
(() => {
  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const finePointer = window.matchMedia("(pointer: fine)").matches;

  const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
  const lerp = (a, b, u) => a + (b - a) * u;
  const smoothstep = (a, b, x) => {
    const t = clamp((x - a) / Math.max(1e-5, b - a), 0, 1);
    return t * t * (3 - 2 * t);
  };

  // DOM references
  const closetStage = document.getElementById("closetStage");
  const counterPins = [...document.querySelectorAll(".counter-pin")];
  const mobileClipboard = document.querySelector(".mobile-clipboard-wrap");
  const clipboardOverlay = document.getElementById("clipboardOverlay");
  const openClipboardTriggers = [...document.querySelectorAll("[data-open-clipboard]")];
  const closeClipboardTriggers = [...document.querySelectorAll("[data-close-clipboard]")];
  const planeFar = document.getElementById("planeFar");
  const planeMid = document.getElementById("planeMid");
  const planeNear = document.getElementById("planeNear");
  const putOnTriggers = [...document.querySelectorAll("[data-put-on]")];

  const arOverlay = document.getElementById("arOverlay");
  const takeOffBtn = document.getElementById("takeOffBtn");
  const visorHudLayer = document.getElementById("visorHudLayer");
  const visorDock = document.getElementById("visorDock");

  const arVideo = document.getElementById("arSrcVideo");
  const arCanvas = document.getElementById("arWorldCanvas");
  const miniCanvas = document.getElementById("arMiniCanvas");
  const arScrub = document.getElementById("arScrub");
  const arTime = document.getElementById("arTime");
  const arPlayBtn = document.getElementById("arPlayBtn");
  const slowBtn = document.getElementById("arSlowBtn");
  const formatBtn = document.getElementById("arFormatBtn");
  const fsBtn = document.getElementById("arFsBtn");

  const hudMatch = document.getElementById("hudMatch");
  const hudRally = document.getElementById("hudRally");
  const hudSpeed = document.getElementById("hudSpeed");
  const hudLock = document.getElementById("hudLock");
  const hudStatusDot = document.getElementById("hudStatusDot");

  const clipButtons = [...document.querySelectorAll("[data-ar-clip]")];
  const lensButtons = [...document.querySelectorAll("[data-ar-lens]")];

  // State
  let ptrX = 0, ptrY = 0, curPtrX = 0, curPtrY = 0;
  let putOnState = "idle"; // "idle" | "entering" | "open" | "exiting"
  let animStart = 0;
  let putOnP = 0; // 0 = resting on clubhouse shelf, 1 = wearing AR glasses
  let scanAnimStart = -1;
  let scanSweep = 0;

  let clips = [];
  let clip = null;
  let H_mat = null;
  let posterImg = null;
  const frameCache = document.createElement("canvas");
  let frameCacheValid = false;

  let lensMode = "full";
  let slowmo = false;
  let verticalMode = false;
  let lastSpeedText = "--";

  if (finePointer && !reduced) {
    window.addEventListener("pointermove", (e) => {
      ptrX = (e.clientX / Math.max(1, window.innerWidth) - 0.5) * 2;
      ptrY = (e.clientY / Math.max(1, window.innerHeight) - 0.5) * 2;
    }, { passive: true });
  }

  // =========================================================================
  // 0B. NINTENDO-STYLE PROXIMITY BUBBLE TUTORIAL (HAND CLICK + WHITE RIPPLE)
  //     Fires up to 3 times per counter object, then retires cleanly!
  // =========================================================================
  const TUT_MAX = 3;
  const tutTargets = [
    {
      key: "menu",
      storageKey: "kinema_tut_count_menu",
      pin: document.getElementById("openClipboardBtn"),
      hit: document.querySelector(".clipboard-hit-zone"),
      hoverCls: "hover-clipboard",
      inside: false,
      count: 0,
    },
    {
      key: "demo",
      storageKey: "kinema_tut_count_demo",
      pin: document.getElementById("enterDemoBtn"),
      hit: document.querySelector(".glasses-hit-zone"),
      hoverCls: "hover-glasses",
      inside: false,
      count: 0,
    },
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
    // Bubble center blends the floating label and the physical object hit zone below it
    const hr = target.hit ? target.hit.getBoundingClientRect() : pr;
    const cx = hr.width > 0 ? hr.left + hr.width * 0.5 : pr.left + pr.width * 0.5;
    const cy = hr.height > 0 ? hr.top + hr.height * 0.35 : pr.top + pr.height * 0.5;
    const radius = clamp((window.innerWidth || 1440) * 0.145, 145, 235);
    const inCircle = Math.hypot(mx - cx, my - cy) <= radius;
    const inPinPad = mx >= pr.left - 34 && mx <= pr.right + 34 && my >= pr.top - 30 && my <= pr.bottom + 30;
    return inCircle || inPinPad;
  }

  if (finePointer) {
    window.addEventListener("pointermove", (e) => {
      // Only run proximity tutorial on the resting pro-shop counter
      const overlayOpen =
        (clipboardOverlay && clipboardOverlay.classList.contains("open")) ||
        putOnState !== "idle" ||
        !!document.querySelector("dialog.kinema-modal[open]");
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

  // Hover & click wiring for BOTH counter hero objects (Clipboard & AR Glasses)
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
    clipboardOverlay.classList.remove("open");
    clipboardOverlay.setAttribute("aria-hidden", "true");
  }

  // =========================================================================
  // 1B. INTERACTIVE COURT SIGN-IN SHEET
  // =========================================================================
  const signinLists = [...document.querySelectorAll("[data-signin-list]")];
  const signinForms = [...document.querySelectorAll("[data-signin-form]")];
  const signinConfirms = [...document.querySelectorAll("[data-signin-confirm]")];

  let userEntry = null;
  try {
    const savedEntry = JSON.parse(localStorage.getItem("kinema_signin_entry") || "null");
    if (savedEntry && typeof savedEntry.name === "string" && savedEntry.name.trim()) userEntry = savedEntry;
  } catch (_) {}

  function renderUserSignInRow(entry) {
    if (!entry) return;
    signinLists.forEach((list) => {
      const existing = list.querySelector("[data-user-signed]");
      if (existing) existing.remove();
      const isMobileList = list.classList.contains("sheet-entries");
      const row = document.createElement("div");
      row.setAttribute("data-user-signed", "true");
      if (isMobileList) {
        row.className = "sheet-row";
        row.innerHTML = `<span class="sheet-time sheet-time-now"></span><span class="sheet-copy"><span class="sheet-name"></span><span class="sheet-note">Checked in · Welcome to Kinema</span></span><span class="sheet-link">&#10003;</span>`;
        row.querySelector(".sheet-time").textContent = entry.time;
        row.querySelector(".sheet-name").textContent = entry.name;
      } else {
        row.className = "flatlay-entry flatlay-entry-signed";
        row.innerHTML = `<span class="entry-time entry-time-now"></span><span class="entry-name"></span><span class="entry-activity"><span>Checked in · Welcome to Kinema</span><span class="entry-cta">Signed &#10003;</span></span>`;
        row.querySelector(".entry-time").textContent = entry.time;
        row.querySelector(".entry-name").textContent = entry.name;
      }
      list.appendChild(row);
    });
  }

  if (userEntry) renderUserSignInRow(userEntry);

  signinForms.forEach((form) => {
    form.addEventListener("submit", (e) => {
      e.preventDefault();
      const input = form.querySelector("input[name='signer']");
      const raw = input ? input.value.trim() : "";
      if (!raw) return;
      const now = new Date();
      const hh = String(now.getHours()).padStart(2, "0");
      const mm = String(now.getMinutes()).padStart(2, "0");
      const entry = { name: raw.slice(0, 36), time: `${hh}:${mm}` };
      userEntry = entry;
      try {
        localStorage.setItem("kinema_signin_entry", JSON.stringify(entry));
      } catch (_) {}

      renderUserSignInRow(entry);
      if (input) input.value = "";

      signinConfirms.forEach((box) => {
        box.textContent = "";
        const msg = document.createElement("span");
        msg.textContent = `Checked in — welcome to Kinema, ${entry.name}`;
        const tryBtn = document.createElement("button");
        tryBtn.type = "button";
        tryBtn.textContent = "Enter Demo";
        tryBtn.addEventListener("click", () => {
          closeClipboardOverlay();
          enterArGlasses();
        });
        box.appendChild(msg);
        box.appendChild(tryBtn);
      });
    });
  });

  putOnTriggers.forEach((el) => {
    el.addEventListener("mouseenter", () => { if (closetStage) closetStage.classList.add("hover-glasses"); });
    el.addEventListener("mouseleave", () => { if (closetStage) closetStage.classList.remove("hover-glasses"); });
    el.addEventListener("click", (e) => {
      e.preventDefault();
      closeClipboardOverlay();
      enterArGlasses();
    });
  });

  // =========================================================================
  // 1. CLICK-ONLY "PUT ON THE AR GLASSES" ANIMATION & SMOOTH REVERSE EXIT
  // =========================================================================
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
      arVideo.play().then(() => { if (arPlayBtn) arPlayBtn.textContent = "Pause"; }).catch(() => {});
    }
  }

  function exitArGlasses() {
    if (putOnState === "idle" || putOnState === "exiting") return;
    if (document.fullscreenElement === arOverlay) {
      document.exitFullscreen().catch(() => {});
    }
    arVideo.pause();
    if (arPlayBtn) arPlayBtn.textContent = "Play";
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
      // Only close clipboard overlay if no modal dialog is open above it
      const openDlg = document.querySelector("dialog.kinema-modal[open]");
      if (!openDlg) closeClipboardOverlay();
    }
  });

  // =========================================================================
  // 2. NATIVE <dialog> MODALS (Voice Coaching & Pricing / FAQ)
  // =========================================================================
  document.querySelectorAll("[data-open-modal]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const dlg = document.getElementById(btn.dataset.openModal);
      if (!dlg || typeof dlg.showModal !== "function") return;
      dlg.showModal();
      const replayBtn = dlg.querySelector("[data-replay]");
      if (replayBtn) setTimeout(() => replayBtn.click(), 220);
    });
  });

  document.querySelectorAll("dialog.kinema-modal").forEach((dlg) => {
    dlg.querySelectorAll("[data-close-modal]").forEach((b) => b.addEventListener("click", () => dlg.close()));
    dlg.addEventListener("click", (e) => { if (e.target === dlg) dlg.close(); });
  });

  // =========================================================================
  // 3. 3-PLANE CLUBHOUSE DEPTH & CLICK-ANIMATION UPDATE
  // =========================================================================
  function applyClubhousePlanes(p) {
    const isMobile = (window.innerWidth || 1440) <= 720;
    const easeP = smoothstep(0, 1, p);
    const rushP = smoothstep(0.16, 1.0, p);

    // Fade counter beacons cleanly as you lift the glasses to your eyes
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
      if (planeFar) {
        const fs = lerp(1.0, 1.22, easeP);
        planeFar.style.transform = `scale(${fs.toFixed(4)})`;
      }
      return;
    }

    // Rock-solid calm resting counter (zero annoying mouse-jiggle table shear!); zooms smoothly ONLY when putting on AR glasses!
    if (p <= 0.0005) {
      if (planeFar) planeFar.style.transform = "none";
      if (planeMid) {
        planeMid.style.transform = "none";
        planeMid.style.filter = "none";
      }
      return;
    }

    if (planeFar) {
      const farScale = lerp(1.0, 1.2, easeP);
      const farX = lerp(0, -18, easeP);
      const farY = lerp(0, -10, easeP);
      planeFar.style.transform = `translate3d(${farX.toFixed(1)}px, ${farY.toFixed(1)}px, 0) scale(${farScale.toFixed(4)})`;
    }

    if (planeMid) {
      const midScale = lerp(1.0, 4.7, rushP);
      const midX = lerp(0, -28, easeP);
      const midY = lerp(0, 18, easeP);
      const blurPx = rushP > 0.2 ? (rushP - 0.2) * 13 : 0;
      planeMid.style.transform = `translate3d(${midX.toFixed(1)}px, ${midY.toFixed(1)}px, 0) scale(${midScale.toFixed(4)})`;
      planeMid.style.filter = blurPx > 0.3 ? `blur(${blurPx.toFixed(1)}px)` : "none";
    }
  }

  function updateAnimation(now) {
    if (putOnState === "entering") {
      const elapsed = (now - animStart) / 860;
      putOnP = clamp(elapsed, 0, 1);
      if (putOnP >= 0.48 && arOverlay && !arOverlay.classList.contains("open")) {
        openOverlayDOM();
      }
      if (putOnP >= 1) {
        putOnState = "open";
      }
    } else if (putOnState === "exiting") {
      const elapsed = (now - animStart) / 620;
      putOnP = clamp(1 - elapsed, 0, 1);
      if (putOnP <= 0) {
        putOnState = "idle";
        document.body.classList.remove("ar-active");
      }
    }

    applyClubhousePlanes(putOnP);

    // Optical calibration scan wave inside the open AR glasses demo
    if (putOnState === "open" || (putOnState === "entering" && arOverlay && arOverlay.classList.contains("open"))) {
      if (reduced) {
        scanSweep = 1;
      } else if (scanAnimStart >= 0) {
        scanSweep = smoothstep(0, 1, clamp((now - scanAnimStart) / 960, 0, 1));
      } else {
        scanSweep = 1;
      }

      const tiltX = finePointer && !reduced ? -curPtrY * 2.8 : 0;
      const tiltY = finePointer && !reduced ? curPtrX * 3.4 : 0;
      const shiftX = finePointer && !reduced ? -curPtrX * 14 : 0;
      const shiftY = finePointer && !reduced ? -curPtrY * 8 : 0;

      if (visorHudLayer) {
        visorHudLayer.style.opacity = lensMode === "raw" ? "0" : clamp(scanSweep * 1.4, 0, 1).toFixed(3);
        visorHudLayer.style.transform =
          `perspective(1400px) translate3d(${shiftX.toFixed(1)}px, ${shiftY.toFixed(1)}px, 0) rotateX(${tiltX.toFixed(2)}deg) rotateY(${tiltY.toFixed(2)}deg)`;
      }
      if (visorDock) {
        visorDock.style.transform = `translate3d(${(shiftX * 0.25).toFixed(1)}px, 0, 0)`;
      }
    }
  }

  // =========================================================================
  // 4. COURT HOMOGRAPHY & OPEN-PERIPHERY WAVEGUIDE AR RENDERING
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

  function drawOpticalCourtPlane(ctx, vx, vy, vw, vh, reveal) {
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
    ctx.globalCompositeOperation = "lighter";

    const primary = `rgba(220, 246, 255, ${(0.36 * reveal).toFixed(3)})`;
    const secondary = `rgba(125, 211, 252, ${(0.26 * reveal).toFixed(3)})`;
    const netGlow = `rgba(196, 255, 77, ${(0.32 * reveal).toFixed(3)})`;

    seg(-5.485, 0, 5.485, 0, 1.1, primary);
    seg(-5.485, 23.77, 5.485, 23.77, 1.0, primary);
    seg(-5.485, 0, -5.485, 23.77, 0.9, secondary);
    seg(5.485, 0, 5.485, 23.77, 0.9, secondary);
    seg(-4.115, 0, -4.115, 23.77, 1.05, primary);
    seg(4.115, 0, 4.115, 23.77, 1.05, primary);
    seg(-4.115, 5.485, 4.115, 5.485, 0.9, secondary);
    seg(-4.115, 18.285, 4.115, 18.285, 0.9, secondary);
    seg(0, 5.485, 0, 18.285, 0.9, secondary);

    if (11.885 >= minY) {
      const nL = projNorm(-5.485, 11.885, 0.914), nR = projNorm(5.485, 11.885, 0.914);
      if (nL && nR) {
        ctx.strokeStyle = netGlow;
        ctx.lineWidth = 1.0;
        ctx.setLineDash([4, 4]);
        ctx.beginPath();
        ctx.moveTo(vx + nL[0] * vw, vy + nL[1] * vh);
        ctx.lineTo(vx + nR[0] * vw, vy + nR[1] * vh);
        ctx.stroke();
        ctx.setLineDash([]);
      }
    }

    if (reveal > 0.02 && reveal < 0.98) {
      const scanY = clamp(minY, 0, 23.77);
      const sL = projNorm(-6.2, scanY, 0), sR = projNorm(6.2, scanY, 0);
      if (sL && sR) {
        ctx.shadowColor = "#7dd3fc";
        ctx.shadowBlur = 18;
        ctx.strokeStyle = "rgba(196, 255, 77, 0.92)";
        ctx.lineWidth = 1.9;
        ctx.beginPath();
        ctx.moveTo(vx + sL[0] * vw, vy + sL[1] * vh);
        ctx.lineTo(vx + sR[0] * vw, vy + sR[1] * vh);
        ctx.stroke();
        ctx.shadowBlur = 0;
      }
    }

    const tick = Math.max(4, 6.5 * clamp(vw / 1200, 0.55, 1.05));
    [[-5.485, 0], [5.485, 0], [5.485, 23.77], [-5.485, 23.77]].forEach(([cx, cy]) => {
      if (cy < minY) return;
      const pt = projNorm(cx, cy);
      if (!pt) return;
      const x = vx + pt[0] * vw, y = vy + pt[1] * vh;
      ctx.strokeStyle = "rgba(196, 255, 77, 0.88)";
      ctx.lineWidth = 1.1;
      ctx.beginPath();
      ctx.moveTo(x - tick, y); ctx.lineTo(x + tick, y);
      ctx.moveTo(x, y - tick); ctx.lineTo(x, y + tick);
      ctx.stroke();
    });
    ctx.restore();
  }

  function drawOpticalPlayers(ctx, vx, vy, vw, vh, players, reveal, visW, visH) {
    if (!H_mat || reveal <= 0.15) return;
    const minX = Math.max(vx, 24), maxX = Math.min(vx + vw, visW - 24);
    const minY = Math.max(vy, 24), maxY = Math.min(vy + vh, visH - 28);
    const drawOne = (p, rgb, label) => {
      if (!p) return;
      const uv = projNorm(p.x, p.y, 0);
      if (!uv) return;
      const rawX = vx + uv[0] * vw;
      const rawY = vy + uv[1] * vh;
      const offCam = p.inf || rawX < minX + 16 || rawX > maxX - 16 || rawY > maxY - 12;
      const rx = clamp(rawX, minX + 28, maxX - 28);
      const ry = clamp(rawY, minY + 26, maxY - 24);
      const rW = (p.y < 11.8 ? 25 : 12.5) * clamp(vw / 1100, 0.55, 1.15);
      const rH = rW * 0.31;

      ctx.save();
      ctx.globalAlpha = clamp((reveal - 0.15) / 0.35, 0, 1);
      ctx.globalCompositeOperation = "lighter";

      ctx.strokeStyle = `rgba(${rgb}, ${offCam ? 0.65 : 0.88})`;
      ctx.lineWidth = 1.4;
      if (offCam) ctx.setLineDash([4, 4]);
      ctx.beginPath();
      ctx.ellipse(rx, ry, rW, rH, 0, -Math.PI * 0.15, Math.PI * 1.15);
      ctx.stroke();

      ctx.strokeStyle = `rgba(${rgb}, 0.26)`;
      ctx.lineWidth = 0.95;
      ctx.beginPath();
      ctx.ellipse(rx, ry, rW * 1.32, rH * 1.32, 0, Math.PI * 0.12, Math.PI * 0.88);
      ctx.stroke();
      ctx.setLineDash([]);

      if (offCam && vw >= 480) {
        ctx.globalCompositeOperation = "source-over";
        const fs = Math.max(9.5, Math.round(vw * 0.0092));
        ctx.font = `500 ${fs}px "Geist Mono", ui-monospace, monospace`;
        const txt = `${label} · INFERRED`;
        const tw = ctx.measureText(txt).width;
        const bx = clamp(rx, minX + tw * 0.5 + 18, maxX - tw * 0.5 - 18);
        const by = clamp(ry - 24, minY + 22, maxY - 24);
        roundRect(ctx, bx - tw * 0.5 - 8, by - 9, tw + 16, 18, 4);
        ctx.fillStyle = "rgba(8, 12, 18, 0.58)";
        ctx.fill();
        ctx.strokeStyle = `rgba(${rgb}, 0.48)`;
        ctx.lineWidth = 0.8;
        ctx.stroke();
        ctx.fillStyle = `rgba(${rgb}, 0.96)`;
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText(txt, bx, by + 0.5);
      }
      ctx.restore();
    };
    drawOne(players.near, "196, 255, 77", clip.players[0]);
    drawOne(players.far, "125, 211, 252", clip.players[1]);
  }

  function drawOpticalBallAndBounces(ctx, vx, vy, vw, vh, t, reveal) {
    if (reveal <= 0.05) return;
    const ballPx = clip.ballPx || [];
    const legs = clip.ballLegs || [];
    const curLeg = legs.find((l) => t >= l.t0 && t <= l.t1);

    ctx.save();
    ctx.globalCompositeOperation = "lighter";
    ctx.globalAlpha = clamp(reveal, 0, 1);

    let headPx = null;
    let drewPixel = false;
    if (ballPx.length > 0) {
      let lo = 0, hi = ballPx.length - 1;
      while (lo < hi) {
        const mid = (lo + hi + 1) >> 1;
        if (ballPx[mid][0] <= t) lo = mid; else hi = mid - 1;
      }
      if (ballPx[lo] && t >= ballPx[lo][0] && t - ballPx[lo][0] <= 0.16) {
        const tid = ballPx[lo][3];
        const trail = [];
        for (let i = lo; i >= 0; i--) {
          const p = ballPx[i];
          if (t - p[0] > 0.46) break;
          if (p[3] !== tid && trail.length > 0 && t - p[0] > 0.16) break;
          trail.push(p);
        }
        trail.reverse();
        if (trail.length >= 2) {
          drewPixel = true;
          const baseScale = clamp(vw / 1000, 0.55, 1.25);
          for (let i = 1; i < trail.length; i++) {
            const a = trail[i - 1], b = trail[i];
            if (Math.hypot((b[1] - a[1]) * vw, (b[2] - a[2]) * vh) > vw * 0.16) continue;
            const frac = i / (trail.length - 1);
            ctx.strokeStyle = `rgba(196, 255, 77, ${(0.07 + 0.32 * frac * frac).toFixed(3)})`;
            ctx.lineWidth = (3.6 + 8.4 * frac) * baseScale;
            ctx.lineCap = "round";
            ctx.beginPath();
            ctx.moveTo(vx + a[1] * vw, vy + a[2] * vh);
            ctx.lineTo(vx + b[1] * vw, vy + b[2] * vh);
            ctx.stroke();

            ctx.strokeStyle = `rgba(246, 255, 198, ${(0.14 + 0.85 * frac * frac).toFixed(3)})`;
            ctx.lineWidth = (0.9 + 2.4 * frac) * baseScale;
            ctx.beginPath();
            ctx.moveTo(vx + a[1] * vw, vy + a[2] * vh);
            ctx.lineTo(vx + b[1] * vw, vy + b[2] * vh);
            ctx.stroke();
          }
          const hd = trail[trail.length - 1];
          headPx = [vx + hd[1] * vw, vy + hd[2] * vh];
        }
      }
    }

    const curBall3D = curLeg ? legBallAt(curLeg, t) : null;
    if (!drewPixel && curLeg && H_mat) {
      const pts = [];
      for (let k = 20; k >= 0; k--) {
        const tk = t - (k / 20) * 0.42;
        if (tk < curLeg.t0) continue;
        const b3 = legBallAt(curLeg, tk);
        const uv = projNorm(b3.x, b3.y, b3.z);
        if (uv) pts.push({ u: uv[0], v: uv[1], frac: 1 - k / 20 });
      }
      const rgb = curLeg.dir === "out" ? "196, 255, 77" : "125, 211, 252";
      const baseScale = clamp(vw / 1000, 0.55, 1.25);
      for (let i = 1; i < pts.length; i++) {
        const a = pts[i - 1], b = pts[i];
        ctx.strokeStyle = `rgba(${rgb}, ${(0.07 + 0.30 * b.frac * b.frac).toFixed(3)})`;
        ctx.lineWidth = (3.6 + 8.0 * b.frac) * baseScale;
        ctx.lineCap = "round";
        ctx.beginPath();
        ctx.moveTo(vx + a.u * vw, vy + a.v * vh);
        ctx.lineTo(vx + b.u * vw, vy + b.v * vh);
        ctx.stroke();

        ctx.strokeStyle = `rgba(240, 252, 255, ${(0.14 + 0.85 * b.frac * b.frac).toFixed(3)})`;
        ctx.lineWidth = (0.9 + 2.2 * b.frac) * baseScale;
        ctx.beginPath();
        ctx.moveTo(vx + a.u * vw, vy + a.v * vh);
        ctx.lineTo(vx + b.u * vw, vy + b.v * vh);
        ctx.stroke();
      }
      if (pts.length) {
        const hd = pts[pts.length - 1];
        headPx = [vx + hd.u * vw, vy + hd.v * vh];
      }
    }

    if (curBall3D && curBall3D.z > 0.15 && H_mat) {
      const groundUv = projNorm(curBall3D.x, curBall3D.y, 0);
      const airUv = headPx ? null : projNorm(curBall3D.x, curBall3D.y, curBall3D.z);
      const ax = headPx ? headPx[0] : (airUv ? vx + airUv[0] * vw : null);
      const ay = headPx ? headPx[1] : (airUv ? vy + airUv[1] * vh : null);
      if (groundUv && ax != null) {
        const gx = vx + groundUv[0] * vw, gy = vy + groundUv[1] * vh;
        if (gy > ay + 6 && Math.abs(gx - ax) < vw * 0.12) {
          ctx.strokeStyle = "rgba(220, 244, 255, 0.38)";
          ctx.lineWidth = 0.9;
          ctx.setLineDash([2, 3]);
          ctx.beginPath();
          ctx.moveTo(ax, ay);
          ctx.lineTo(gx, gy);
          ctx.stroke();
          ctx.setLineDash([]);
          ctx.fillStyle = "rgba(125, 211, 252, 0.68)";
          ctx.beginPath();
          ctx.ellipse(gx, gy, 3.5, 1.35, 0, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    }

    if (headPx) {
      ctx.fillStyle = "#ffffff";
      ctx.shadowColor = "#c4ff4d";
      ctx.shadowBlur = 16;
      ctx.beginPath();
      ctx.arc(headPx[0], headPx[1], Math.max(2.5, 3.8 * clamp(vw / 1000, 0.55, 1.15)), 0, Math.PI * 2);
      ctx.fill();
      ctx.shadowBlur = 0;
    }

    if (H_mat) {
      for (const ev of (clip.rallyEvents || [])) {
        if (ev.kind !== "far_bounce" && ev.kind !== "near_bounce") continue;
        const age = t - ev.t;
        if (age < 0 || age > 1.1) continue;
        const uv = projNorm(ev.x, ev.y, 0.01);
        if (!uv) continue;
        const bx = vx + uv[0] * vw, by = vy + uv[1] * vh;
        const f = clamp(age / 0.95, 0, 1);
        const fade = clamp(1 - age / 1.1, 0, 1);
        const margin = singlesMarginMeters(ev.x, ev.y);
        const isIn = margin >= -0.05;
        const rgb = isIn ? "196, 255, 77" : "251, 113, 133";
        const s = clamp(vw / 1000, 0.55, 1.15);

        ctx.strokeStyle = `rgba(${rgb}, ${(fade * 0.92).toFixed(3)})`;
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.ellipse(bx, by, (5 + f * 24) * s, (2 + f * 8.5) * s, 0, 0, Math.PI * 2);
        ctx.stroke();

        ctx.strokeStyle = `rgba(255, 255, 255, ${(fade * 0.45).toFixed(3)})`;
        ctx.lineWidth = 0.8;
        ctx.beginPath();
        ctx.ellipse(bx, by, (2 + f * 12) * s, (0.9 + f * 4.2) * s, 0, 0, Math.PI * 2);
        ctx.stroke();

        if (age > 0.04 && age < 0.92 && vw >= 540) {
          ctx.save();
          ctx.globalCompositeOperation = "source-over";
          ctx.globalAlpha = fade * 0.94;
          const distCm = Math.abs(Math.round(margin * 100));
          const callTxt = isIn ? (distCm < 120 ? `IN · ${distCm} cm` : "IN") : `OUT · ${distCm} cm`;
          const fs = Math.max(9.5, Math.round(vw * 0.0086));
          ctx.font = `500 ${fs}px "Geist Mono", ui-monospace, monospace`;
          const lx = bx + 16 * s, ly = by - 14 * s;
          ctx.strokeStyle = `rgba(${rgb}, 0.65)`;
          ctx.lineWidth = 0.8;
          ctx.beginPath();
          ctx.moveTo(bx + 3, by - 2);
          ctx.lineTo(lx - 2, ly);
          ctx.stroke();
          ctx.fillStyle = `rgba(${rgb}, 0.96)`;
          ctx.textAlign = "left";
          ctx.textBaseline = "middle";
          ctx.fillText(callTxt, lx + 2, ly);
          ctx.restore();
        }
      }
    }
    ctx.restore();
  }

  function drawOpticalSpeedLeader(ctx, vx, vy, vw, vh, t, reveal, visW, visH) {
    if (!H_mat || reveal <= 0.15) return;
    const minX = Math.max(vx, 32), maxX = Math.min(vx + vw, visW - 32);
    const minY = Math.max(vy, 44), maxY = Math.min(vy + vh, visH - 64);
    let active = null;
    for (const r of (clip.reps || [])) {
      if (typeof r.speed_mph === "number" && t >= r.hit && t <= r.hit + 1.65) {
        active = { mph: Math.round(r.speed_mph), label: (r.stroke || "SHOT").toUpperCase(), age: t - r.hit, x: r.court_x, y: r.court_y, isNear: true };
        break;
      }
    }
    if (!active) {
      for (const ev of (clip.rallyEvents || [])) {
        if (typeof ev.speed_mph === "number" && ev.speed_mph >= 38 && t >= ev.t && t <= ev.t + 1.45) {
          const lbl = ev.kind === "far_serve" ? "SERVE" : (ev.kind === "near_hit" ? "STROKE" : "RETURN");
          active = { mph: Math.round(ev.speed_mph), label: lbl, age: t - ev.t, x: ev.x, y: ev.y, isNear: ev.kind === "near_hit" };
          break;
        }
      }
    }
    if (!active) return;

    lastSpeedText = `${active.mph} mph`;
    const a = active.age;
    const alpha = (a < 0.12 ? a / 0.12 : a > 1.1 ? (1.55 - a) / 0.45 : 1) * clamp(reveal, 0, 1);
    if (alpha <= 0.02) return;

    const uv = projNorm(active.x ?? 0, active.y ?? (active.isNear ? 1.5 : 22), 1.9);
    if (!uv) return;
    const ax = clamp(vx + uv[0] * vw, minX + 40, maxX - 40);
    const ay = clamp(vy + uv[1] * vh, minY + 70, maxY - 60);

    const dir = ax > (minX + maxX) * 0.55 ? -1 : 1;
    const leadW = Math.max(22, (maxX - minX) * 0.032);
    const tx = clamp(ax + dir * leadW, minX + 104, maxX - 104);
    const ty = clamp(ay - 26, minY + 64, maxY - 68);
    const accent = active.isNear ? "#c4ff4d" : "#7dd3fc";

    ctx.save();
    ctx.globalAlpha = clamp(alpha, 0, 1);
    ctx.strokeStyle = accent;
    ctx.lineWidth = 1.05;
    ctx.beginPath();
    ctx.arc(ax, ay, 2.8, 0, Math.PI * 2);
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(ax + dir * 3, ay - 2);
    ctx.lineTo(tx, ty);
    ctx.lineTo(tx + dir * 62, ty);
    ctx.stroke();

    const bigFs = Math.max(14, Math.round(vw * 0.0165));
    const smFs = Math.max(9, Math.round(vw * 0.0085));
    ctx.textAlign = dir > 0 ? "left" : "right";
    ctx.shadowColor = "rgba(0, 0, 0, 0.78)";
    ctx.shadowBlur = 10;

    ctx.font = `600 ${bigFs}px "Geist", system-ui, sans-serif`;
    ctx.fillStyle = "#f8fbff";
    ctx.fillText(`${active.mph} MPH`, tx + dir * 4, ty - 7);

    ctx.font = `500 ${smFs}px "Geist Mono", ui-monospace, monospace`;
    ctx.fillStyle = accent;
    ctx.fillText(active.label, tx + dir * 4, ty + smFs + 3);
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

    const padX = W * 0.14, padY = H * 0.11;
    const cw = W - padX * 2, ch = H - padY * 2;
    const mx = (xm) => padX + ((clamp(xm, -6.4, 6.4) + 5.485) / 10.97) * cw;
    const my = (ym) => padY + ((23.77 - clamp(ym, -3.5, 27.5)) / 23.77) * ch;

    ctx.fillStyle = "rgba(125, 211, 252, 0.06)";
    ctx.fillRect(padX, padY, cw, ch);

    ctx.strokeStyle = "rgba(235, 246, 255, 0.44)";
    ctx.lineWidth = 0.9;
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

    ctx.setLineDash([2.5, 2.5]);
    ctx.strokeStyle = "rgba(196, 255, 77, 0.48)";
    ctx.beginPath(); ctx.moveTo(padX - 4, netY); ctx.lineTo(padX + cw + 4, netY); ctx.stroke();
    ctx.setLineDash([]);

    const samples = clip.samples || [];
    const legs = clip.ballLegs || [];

    const drawTrail = (xk, yk, rgb) => {
      let prev = null;
      for (const s of samples) {
        if (s.t > t) break;
        if (t - s.t > 2.5 || s[xk] == null) { prev = null; continue; }
        if (prev && s.t - prev.t <= 1.25) {
          const frac = clamp(1 - (t - s.t) / 2.5, 0, 1);
          ctx.strokeStyle = `rgba(${rgb}, ${(0.10 + 0.55 * frac).toFixed(3)})`;
          ctx.lineWidth = 1.2;
          ctx.beginPath();
          ctx.moveTo(mx(prev[xk]), my(prev[yk]));
          ctx.lineTo(mx(s[xk]), my(s[yk]));
          ctx.stroke();
        }
        prev = s;
      }
    };
    drawTrail("nx", "ny", "196, 255, 77");
    drawTrail("fx", "fy", "125, 211, 252");

    let curLeg = null, lastLeg = null;
    for (const l of legs) {
      if (t >= l.t0 && t <= l.t1) { curLeg = l; break; }
      if (l.t1 <= t) lastLeg = l;
    }
    const refLeg = curLeg || (lastLeg && t - lastLeg.t1 <= 0.8 ? lastLeg : null);
    if (refLeg) {
      const recent = legs.filter((l) => l.rally_id === refLeg.rally_id && l.t0 <= t).slice(-5);
      for (const l of recent) {
        const isCur = l === curLeg;
        const b = isCur ? legBallAt(l, t) : { x: l.x1, y: l.y1 };
        ctx.strokeStyle = l.dir === "out"
          ? (isCur ? "#c4ff4d" : "rgba(196, 255, 77, 0.30)")
          : (isCur ? "#7dd3fc" : "rgba(125, 211, 252, 0.30)");
        ctx.lineWidth = isCur ? 1.8 : 1.0;
        if (l.phase === "rebound") ctx.setLineDash([2.5, 2]);
        ctx.beginPath(); ctx.moveTo(mx(l.x0), my(l.y0)); ctx.lineTo(mx(b.x), my(b.y)); ctx.stroke();
        ctx.setLineDash([]);
        if (l.phase === "flight" && t >= l.t1) {
          ctx.fillStyle = l.dir === "out" ? "#c4ff4d" : "#7dd3fc";
          ctx.beginPath(); ctx.arc(mx(l.x1), my(l.y1), 2.1, 0, Math.PI * 2); ctx.fill();
        }
        if (isCur) {
          ctx.fillStyle = "#ffffff";
          ctx.shadowColor = "#c4ff4d";
          ctx.shadowBlur = 8;
          ctx.beginPath(); ctx.arc(mx(b.x), my(b.y), 2.8, 0, Math.PI * 2); ctx.fill();
          ctx.shadowBlur = 0;
        }
      }
    }

    const { near, far } = getPlayersAt(samples, t);
    if (near) {
      ctx.fillStyle = "#c4ff4d";
      ctx.beginPath(); ctx.arc(mx(near.x), my(near.y), 3.6, 0, Math.PI * 2); ctx.fill();
    }
    if (far) {
      ctx.fillStyle = "#7dd3fc";
      ctx.beginPath(); ctx.arc(mx(far.x), my(far.y), 3.4, 0, Math.PI * 2); ctx.fill();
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

  function updateHudReadouts(t) {
    if (!clip) return;
    let shotIdx = 0;
    for (const ev of (clip.rallyEvents || [])) {
      if (ev.t <= t && (ev.kind === "far_serve" || ev.kind === "near_hit" || ev.kind === "far_hit")) shotIdx++;
    }
    const totalShots = (clip.autoPoints && clip.autoPoints[0] && clip.autoPoints[0].shots) || Math.max(1, shotIdx);
    let spd = null;
    for (const r of (clip.reps || [])) {
      if (typeof r.speed_mph === "number" && r.hit <= t) spd = Math.round(r.speed_mph);
    }
    for (const ev of (clip.rallyEvents || [])) {
      if (typeof ev.speed_mph === "number" && ev.t <= t && ev.speed_mph >= 38) {
        if (!spd || ev.t > 1.0) spd = Math.round(ev.speed_mph);
      }
    }
    const spdStr = spd ? `${spd} mph` : (lastSpeedText || "--");
    if (hudMatch) hudMatch.textContent = `${clip.players[0]} vs ${clip.players[1]}`;
    if (hudRally) hudRally.textContent = `${String(Math.min(shotIdx, totalShots)).padStart(2, "0")} / ${String(totalShots).padStart(2, "0")}`;
    if (hudSpeed) hudSpeed.textContent = spdStr;
    if (hudLock) hudLock.textContent = `${Math.round((clip.courtScore || 0.94) * 1000) / 10}%`;
    if (hudStatusDot) hudStatusDot.classList.toggle("locked", scanSweep > 0.35);
  }

  function drawArStage() {
    if (!clip || !arCanvas || !arOverlay || !arOverlay.classList.contains("open")) return;

    const t = arVideo.currentTime || 0;
    const dur = arVideo.duration || clip.duration || 8.6;
    const players = getPlayersAt(clip.samples, t);
    updateHudReadouts(t);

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
      arTime.textContent = `0:${t < 10 ? "0" : ""}${t.toFixed(1)} / 0:${dur < 10 ? "0" : ""}${dur.toFixed(1)}`;
    }

    ctx.fillStyle = "#080c10";
    ctx.fillRect(0, 0, W, H);

    const srcW = arVideo.videoWidth || (posterImg && posterImg.naturalWidth) || 1280;
    const srcH = arVideo.videoHeight || (posterImg && posterImg.naturalHeight) || 720;
    const va = srcW / Math.max(1, srcH);

    const worldDx = finePointer && !reduced ? curPtrX * 6 : 0;
    const worldDy = finePointer && !reduced ? curPtrY * 4 : 0;

    if (verticalMode) {
      const phH = Math.min(H - 136, 660);
      const phW = Math.min(W - 32, phH * (9 / 16));
      const px = (W - phW) * 0.5, py = (H - phH) * 0.5 - 12;
      ctx.save();
      roundRect(ctx, px, py, phW, phH, 24);
      ctx.clip();
      ctx.fillStyle = "#060a10";
      ctx.fillRect(px, py, phW, phH);

      const vidH = phH * 0.58;
      let vw = phW, vh = phW / va;
      let vx = px, vy = py + (vidH - vh) * 0.5;
      if (vh > vidH) { vh = vidH; vw = vh * va; vx = px + (phW - vw) * 0.5; vy = py; }
      if (drawVideoSource(ctx, vx, vy, vw, vh) && lensMode !== "raw") {
        const rev = Math.max(0.85, scanSweep);
        if (lensMode === "full") {
          drawOpticalCourtPlane(ctx, vx, vy, vw, vh, rev);
          drawOpticalPlayers(ctx, vx, vy, vw, vh, players, rev, px + phW, py + phH);
        }
        drawOpticalBallAndBounces(ctx, vx, vy, vw, vh, t, rev);
        drawOpticalSpeedLeader(ctx, vx, vy, vw, vh, t, rev, px + phW, py + phH);
      }

      ctx.fillStyle = "rgba(242, 246, 255, 0.55)";
      ctx.font = '500 10px "Geist Mono", ui-monospace, monospace';
      ctx.textAlign = "center";
      ctx.fillText("9:16 REELS / SHORTS EXPORT VIEW", px + phW * 0.5, py + phH - 22);
      ctx.restore();

      roundRect(ctx, px, py, phW, phH, 24);
      ctx.strokeStyle = "rgba(255, 255, 255, 0.22)";
      ctx.lineWidth = 1.2;
      ctx.stroke();
      drawGlassMiniCourt(t);
      return;
    }

    const isPortrait = W / H < 0.82;
    let vx, vy, vw, vh;
    if (isPortrait) {
      vw = W * 1.12;
      vh = vw / va;
      vx = (W - vw) * 0.5;
      vy = (H - vh) * 0.43;
    } else {
      const scale = Math.max((W * 1.03) / srcW, (H * 1.03) / srcH);
      vw = srcW * scale;
      vh = srcH * scale;
      vx = (W - vw) * 0.5 + worldDx;
      vy = (H - vh) * 0.52 + worldDy;
    }

    drawVideoSource(ctx, vx, vy, vw, vh);

    if (lensMode !== "raw") {
      const ballRev = Math.max(0.45, scanSweep);
      if (lensMode === "full") {
        drawOpticalCourtPlane(ctx, vx, vy, vw, vh, scanSweep);
        drawOpticalPlayers(ctx, vx, vy, vw, vh, players, scanSweep, W, H);
      }
      drawOpticalBallAndBounces(ctx, vx, vy, vw, vh, t, ballRev);
      drawOpticalSpeedLeader(ctx, vx, vy, vw, vh, t, scanSweep, W, H);
    }

    drawGlassMiniCourt(t);
  }

  // =========================================================================
  // 5. CONTROLS & CLIP LOADING
  // =========================================================================
  function loadClip(id, autoplay = false, triggerScan = false) {
    const next = clips.find((c) => c.id === id) || clips[0];
    if (!next) return;
    clip = next;
    H_mat = solveHomography(clip.corners);
    frameCacheValid = false;
    lastSpeedText = "--";
    posterImg = new Image();
    if (clip.poster) posterImg.src = clip.poster;
    if (triggerScan && !reduced) scanAnimStart = performance.now();

    clipButtons.forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.arClip === clip.id)));
    arVideo.src = clip.video;
    arVideo.playbackRate = slowmo ? 0.5 : 1.0;
    arVideo.load();
    if (autoplay && !reduced) {
      arVideo.play().then(() => { if (arPlayBtn) arPlayBtn.textContent = "Pause"; }).catch(() => {});
    } else if (arPlayBtn) {
      arPlayBtn.textContent = "Play";
    }
  }

  clipButtons.forEach((b) => b.addEventListener("click", (e) => {
    e.stopPropagation();
    loadClip(b.dataset.arClip, true, true);
  }));

  lensButtons.forEach((b) => b.addEventListener("click", (e) => {
    e.stopPropagation();
    lensMode = b.dataset.arLens;
    lensButtons.forEach((x) => x.setAttribute("aria-pressed", String(x.dataset.arLens === lensMode)));
  }));

  const togglePlay = () => {
    if (arVideo.paused) {
      arVideo.play().then(() => { if (arPlayBtn) arPlayBtn.textContent = "Pause"; }).catch(() => {});
    } else {
      arVideo.pause();
      if (arPlayBtn) arPlayBtn.textContent = "Play";
    }
  };
  if (arPlayBtn) arPlayBtn.addEventListener("click", (e) => { e.stopPropagation(); togglePlay(); });
  if (arCanvas) arCanvas.addEventListener("click", () => togglePlay());
  if (arScrub) arScrub.addEventListener("input", () => { arVideo.currentTime = parseFloat(arScrub.value); });

  if (slowBtn) {
    slowBtn.addEventListener("click", (e) => {
      e.stopPropagation();
      slowmo = !slowmo;
      slowBtn.setAttribute("aria-pressed", String(slowmo));
      arVideo.playbackRate = slowmo ? 0.5 : 1.0;
    });
  }
  if (formatBtn) {
    formatBtn.addEventListener("click", (e) => {
      e.stopPropagation();
      verticalMode = !verticalMode;
      formatBtn.setAttribute("aria-pressed", String(verticalMode));
      formatBtn.textContent = verticalMode ? "16:9" : "9:16";
    });
  }
  if (fsBtn && arOverlay) {
    fsBtn.addEventListener("click", (e) => {
      e.stopPropagation();
      if (document.fullscreenElement === arOverlay) {
        document.exitFullscreen().catch(() => {});
      } else if (arOverlay.requestFullscreen) {
        arOverlay.requestFullscreen().catch(() => {});
      }
    });
    document.addEventListener("fullscreenchange", () => {
      const on = document.fullscreenElement === arOverlay;
      fsBtn.setAttribute("aria-pressed", String(on));
      fsBtn.textContent = on ? "Exit AR" : "Fullscreen";
    });
  }

  fetch("assets/video/ar-telemetry.json")
    .then((r) => r.json())
    .then((data) => {
      clips = data;
      clipButtons.forEach((btn, idx) => {
        if (clips[idx]) {
          btn.dataset.arClip = clips[idx].id;
          btn.textContent = clips[idx].buttonLabel || clips[idx].title;
        }
      });
      loadClip(clips[0]?.id, false, false);
    })
    .catch(() => {});

  function frame(now) {
    curPtrX += (ptrX - curPtrX) * 0.08;
    curPtrY += (ptrY - curPtrY) * 0.08;
    updateAnimation(now);
    drawArStage();
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
})();
