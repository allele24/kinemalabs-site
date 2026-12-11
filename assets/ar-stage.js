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
  const arPlayBtn = document.getElementById("arPlayBtn");
  const arPlayIcon = document.getElementById("arPlayIcon");
  const arPlayLabel = document.getElementById("arPlayLabel");
  const arSpeedBtn = document.getElementById("arSpeedBtn");
  const storySpeedBadge = document.getElementById("storySpeedBadge");
  const storyCallBadge = document.getElementById("storyCallBadge");
  const storyScoreBadge = document.getElementById("storyScoreBadge");
  const stageMetaPill = document.getElementById("stageMetaPill");
  const scoreNearRow = document.getElementById("scoreNearRow");
  const scoreFarRow = document.getElementById("scoreFarRow");
  const scoreNearDot = document.getElementById("scoreNearDot");
  const scoreFarDot = document.getElementById("scoreFarDot");
  const scoreNearName = document.getElementById("scoreNearName");
  const scoreFarName = document.getElementById("scoreFarName");
  const scoreNearSet = document.getElementById("scoreNearSet");
  const scoreNearGame = document.getElementById("scoreNearGame");
  const scoreNearPts = document.getElementById("scoreNearPts");
  const scoreFarSet = document.getElementById("scoreFarSet");
  const scoreFarGame = document.getElementById("scoreFarGame");
  const scoreFarPts = document.getElementById("scoreFarPts");
  const scoreRallyMeta = document.getElementById("scoreRallyMeta");
  const scoreSpeedMeta = document.getElementById("scoreSpeedMeta");

  // Mode 1: Player Mode (Click-to-play AR Match Replay + sleek speed & AR switch)
  const demoVideoFrame = document.getElementById("demoVideoFrame");
  const arCenterPlayBtn = document.getElementById("arCenterPlayBtn");
  const arSpeedSlowBtn = document.getElementById("arSpeedSlowBtn");
  const arSpeedNormBtn = document.getElementById("arSpeedNormBtn");
  const arOverlayToggle = document.getElementById("arOverlayToggle");
  const scoreBug = document.getElementById("scoreBug");
  const demoFooterBackBtn = document.getElementById("demoFooterBackBtn");
  const demoFooterMenuBtn = document.getElementById("demoFooterMenuBtn");

  // Section 2: Unified Coaching Mode animated iPhone scenes
  const appGalleryItems = [...document.querySelectorAll(".app-gallery-item")];
  const iosScenes = [...document.querySelectorAll("[data-ios-panel]")];
  const iosRoutineProgress = document.getElementById("iosRoutineProgress");
  const iosRoutineStatus = document.getElementById("iosRoutineStatus");
  const iosPackChips = [...document.querySelectorAll("[data-pack-sw]")];
  const iosFlagBadge = document.getElementById("iosFlagBadge");
  const iosFullRecSwitch = document.getElementById("iosFullRecSwitch");
  const iosAthleteTyped = document.getElementById("iosAthleteTyped");
  const iosAthleteSendBtn = document.getElementById("iosAthleteSendBtn");
  const iosInboxCount = document.getElementById("iosInboxCount");
  const iosInboxBadge = document.getElementById("iosInboxBadge");
  const iosInboxNewRow = document.getElementById("iosInboxNewRow");
  const iosSwingVideo = document.getElementById("iosSwingVideo");
  const iosSwingTag = document.getElementById("iosSwingTag");
  const iosStepNext = document.getElementById("iosStepNext");
  const iosSwingStudentNote = document.getElementById("iosSwingStudentNote");
  const iosSwingChips = [...document.querySelectorAll("[data-ios-sw]")];
  const iosReplyMic = document.getElementById("iosReplyMic");
  const iosReplyMicText = document.getElementById("iosReplyMicText");
  const iosCoachTyped = document.getElementById("iosCoachTyped");
  const iosLinkedSwings = document.getElementById("iosLinkedSwings");
  const iosCoachSendBtn = document.getElementById("iosCoachSendBtn");

  // Section 2: Coach Mode Routine Bundle Workbench (Independent Player <-> Coach)
  const storyStepper = document.getElementById("storyStepper");
  const stepperSlider = document.getElementById("stepperSlider");
  const pvFilterBtns = [];
  const pvShotRows = [];
  const studioVideo = document.getElementById("studioVideo");
  const studioShotTag = document.getElementById("studioShotTag");
  const studioMetricTag = document.getElementById("studioMetricTag");
  const studioPlayBtn = document.getElementById("studioPlayBtn");
  const studioPlayIcon = document.getElementById("studioPlayIcon");
  const studioPlayLabel = document.getElementById("studioPlayLabel");
  const studioSlowBtn = document.getElementById("studioSlowBtn");
  const scrubTimeReadout = document.getElementById("scrubTimeReadout");
  const swingScrubWell = document.getElementById("swingScrubWell");
  const swingWaveWindows = document.getElementById("swingWaveWindows");
  const swingScrubFill = document.getElementById("swingScrubFill");
  const swingWaveBars = document.getElementById("swingWaveBars");
  const swingPlayhead = document.getElementById("swingPlayhead");
  const swingFluidTrack = document.getElementById("swingFluidTrack");
  const swingFluidPill = document.getElementById("swingFluidPill");
  const swingChips = [...document.querySelectorAll(".swing-chip")];
  const studioModeDrawer = document.getElementById("studioModeDrawer");
  const studioModeTabs = document.getElementById("studioModeTabs");
  const studioModeSlider = document.getElementById("studioModeSlider");
  const studioModeBtns = [...document.querySelectorAll("[data-studio-mode]")];
  const studioBundleStatus = document.getElementById("studioBundleStatus");
  const studioPlayerPanel = document.getElementById("studioPlayerPanel");
  const studioCoachPanel = document.getElementById("studioCoachPanel");
  const playerNoteLabel = document.getElementById("playerNoteLabel");
  const playerSwingNoteInput = document.getElementById("playerSwingNoteInput");
  const playerMicBtn = document.getElementById("playerMicBtn");
  const bundleCountTag = document.getElementById("bundleCountTag");
  const includeFullRecCheck = document.getElementById("includeFullRecCheck");
  const sendBundleBtn = document.getElementById("sendBundleBtn");
  const openCoachViewBtn = document.getElementById("openCoachViewBtn");
  const coachReceivedWho = document.getElementById("coachReceivedWho");
  const coachBundleMeta = document.getElementById("coachBundleMeta");
  const coachReceivedNote = document.getElementById("coachReceivedNote");
  const coachFeedbackInput = document.getElementById("coachFeedbackInput");
  const coachMicBtn = document.getElementById("coachMicBtn");
  const studioSendBtn = document.getElementById("studioSendBtn");
  const modeTileBtns = [...document.querySelectorAll("[data-set-studio-mode]")];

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
  let arOverlayEnabled = true; // toggleable AR overlay over the real match footage
  let exactMediaTime = null;  // synced from requestVideoFrameCallback for pixel-exact ball lock
  let overlayDirty = true;    // avoid redundant 60fps vector redraws while paused
  let lastDrawnT = -1;

  // Keep infinite-resolution vector clipboard sheet locked pixel-for-pixel to either the 16:9 desktop rig (1920) or 9:16 portrait rig (756)
  const planeRigEl = document.getElementById("planeRig");
  const portraitMq = window.matchMedia("(max-aspect-ratio: 3/4)");
  const syncRigScale = () => {
    if (!planeRigEl) return;
    const isPortrait = portraitMq.matches;
    const baseW = isPortrait ? 756 : 1920;
    const fallbackW = isPortrait
      ? Math.max(window.innerWidth, window.innerHeight * 9 / 16)
      : Math.max(window.innerWidth, window.innerHeight * 16 / 9);
    const w = planeRigEl.clientWidth || fallbackW;
    planeRigEl.style.setProperty("--rig-scale", String(w / baseW));
  };
  syncRigScale();
  if (planeRigEl && typeof ResizeObserver !== "undefined") {
    new ResizeObserver(syncRigScale).observe(planeRigEl);
  }
  if (portraitMq.addEventListener) portraitMq.addEventListener("change", syncRigScale);
  window.addEventListener("resize", syncRigScale, { passive: true });

  // Graceful unified homepage reveal (decodes ONLY the active orientation's hero art)
  (() => {
    const isPortrait = portraitMq.matches;
    const imgs = isPortrait
      ? [document.getElementById("heroMobileImg")].filter(Boolean)
      : [document.getElementById("heroFarImg"), document.getElementById("heroMidImg")].filter(Boolean);
    const reveal = () => document.documentElement.classList.add("scene-ready");
    if (!imgs.length) { reveal(); return; }
    const waitImg = (img) => {
      if (img.complete && img.naturalWidth > 0) {
        return typeof img.decode === "function" ? img.decode().catch(() => {}) : Promise.resolve();
      }
      return new Promise((res) => {
        const done = () => (typeof img.decode === "function" ? img.decode().catch(() => {}).finally(res) : res());
        img.addEventListener("load", done, { once: true });
        img.addEventListener("error", res, { once: true });
      });
    };
    const safety = setTimeout(reveal, 1200);
    Promise.all(imgs.map(waitImg)).then(() => { clearTimeout(safety); reveal(); });
  })();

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

    // 6. Bridge ONLY short, direction-consistent mid-flight dropouts (<= 0.20s).
    // NEVER fabricate long synthetic arcs across player swings/occlusions so the trail
    // never separates from the real tennis ball near the far player.
    const out = [];
    for (let sIdx = 0; sIdx < smoothedSegs.length; sIdx++) {
      const seg = smoothedSegs[sIdx];
      for (const p of seg) out.push(p);

      if (sIdx + 1 < smoothedSegs.length) {
        const nextSeg = smoothedSegs[sIdx + 1];
        const a = seg[seg.length - 1];
        const b = nextSeg[0];
        const gap = b[0] - a[0];
        const chord = Math.hypot(b[1] - a[1], b[2] - a[2]);
        if (gap > 0.045 && gap <= 0.20 && chord <= 0.14) {
          const aPrev = seg[Math.max(0, seg.length - 2)];
          const bNext = nextSeg[Math.min(nextSeg.length - 1, 1)];
          const dtA = Math.max(0.025, a[0] - aPrev[0]);
          const dtB = Math.max(0.025, bNext[0] - b[0]);
          const vAx = (a[1] - aPrev[1]) / dtA, vAy = (a[2] - aPrev[2]) / dtA;
          const vBx = (bNext[1] - b[1]) / dtB, vBy = (bNext[2] - b[2]) / dtB;
          const spdA = Math.hypot(vAx, vAy), spdB = Math.hypot(vBx, vBy);
          const dirDot = (spdA > 1e-4 && spdB > 1e-4) ? (vAx * vBx + vAy * vBy) / (spdA * spdB) : 0;

          // Only bridge if entry & exit velocities point along the same flight path (no hit/reversal)
          if (dirDot > 0.35) {
            const steps = Math.max(2, Math.round(gap / 0.0333));
            const maxSpd = Math.max(0.18, chord / gap * 1.35);
            const v0u = clamp(vAx, -maxSpd, maxSpd);
            const v0v = clamp(vAy, -maxSpd, maxSpd);
            const v1u = clamp(vBx, -maxSpd, maxSpd);
            const v1v = clamp(vBy, -maxSpd, maxSpd);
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
          }
        }
      }
    }
    return out;
  }

  function invertMat3(M) {
    if (!M) return null;
    const [[a, b, c], [d, e, f], [g, h, i]] = M;
    const A = e * i - f * h, B = -(d * i - f * g), C = d * h - e * g;
    const D = -(b * i - c * h), E = a * i - c * g, F = -(a * h - b * g);
    const G = b * f - c * e, H = -(a * f - c * d), I = a * e - b * d;
    const det = a * A + b * B + c * C;
    if (Math.abs(det) < 1e-10) return null;
    return [
      [A / det, D / det, G / det],
      [B / det, E / det, H / det],
      [C / det, F / det, I / det],
    ];
  }

  function unprojCourt(u, v, Hinv) {
    if (!Hinv) return null;
    const w = Hinv[2][0] * u + Hinv[2][1] * v + Hinv[2][2];
    if (Math.abs(w) < 1e-7) return null;
    return [
      (Hinv[0][0] * u + Hinv[0][1] * v + Hinv[0][2]) / w,
      (Hinv[1][0] * u + Hinv[1][1] * v + Hinv[1][2]) / w,
    ];
  }

  function sanitizeRallyEvents(rawEvents, rawLegs, ballPx = [], Hinv = null) {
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

    let filteredLegs = (rawLegs || []).filter((l) => {
      // Drop micro-rebound artifact legs (< 0.18s behind far baseline)
      if (l.phase === "rebound" && (l.t1 - l.t0) <= 0.18 && l.y0 > 23.77) return false;
      return true;
    }).map((l) => ({ ...l }));

    // General physics-based near-side bounce detection from sanitized ballPx + inverse homography:
    // Whenever a shot travels from far_hit/far_serve -> near_hit without an intervening near_bounce,
    // detect the vertical-velocity impulse (downward flight rebounding off the near court) and
    // inverse-project onto z=0 so both sides of the net register bounces accurately.
    if (ballPx.length >= 6 && Hinv) {
      const detectedNear = [];
      for (let idx = 0; idx < filteredEvents.length - 1; idx++) {
        const eA = filteredEvents[idx];
        const eB = filteredEvents[idx + 1];
        if ((eA.kind === "far_hit" || eA.kind === "far_serve") && eB.kind === "near_hit") {
          let best = null;
          for (let i = 2; i < ballPx.length - 2; i++) {
            const p = ballPx[i];
            if (p[0] < eA.t + 0.14 || p[0] > eB.t - 0.08) continue;
            const dt1 = p[0] - ballPx[i - 2][0];
            const dt2 = ballPx[i + 2][0] - p[0];
            if (dt1 <= 0.02 || dt2 <= 0.02 || dt1 > 0.16 || dt2 > 0.16) continue;
            const vy1 = (p[2] - ballPx[i - 2][2]) / dt1;
            const vy2 = (ballPx[i + 2][2] - p[2]) / dt2;
            const impulse = vy1 - vy2;
            if (vy1 > 0.15 && impulse > 0.25) {
              const xy = unprojCourt(p[1], p[2], Hinv);
              if (xy && Math.abs(xy[0]) <= 5.6 && xy[1] >= -2.5 && xy[1] <= 11.8) {
                if (!best || impulse > best.impulse) {
                  best = { impulse, t: p[0], x: xy[0], y: xy[1], tA: eA.t, tB: eB.t };
                }
              }
            }
          }
          if (best) {
            detectedNear.push(best);
          }
        }
      }

      if (detectedNear.length) {
        for (const nb of detectedNear) {
          filteredEvents.push({ t: nb.t, kind: "near_bounce", x: nb.x, y: nb.y, inferred: 0 });
          // Split the matching far_hit -> near_hit flight leg into flight (to bounce) + rebound (to hit)
          const nextLegs = [];
          for (const leg of filteredLegs) {
            if (Math.abs(leg.t0 - nb.tA) < 0.08 && Math.abs(leg.t1 - nb.tB) < 0.08 && leg.phase === "flight") {
              nextLegs.push({
                ...leg,
                t1: nb.t,
                x1: nb.x,
                y1: nb.y,
                kind1: "near_bounce",
                phase: "flight",
              });
              nextLegs.push({
                ...leg,
                t0: nb.t,
                x0: nb.x,
                y0: nb.y,
                kind0: "near_bounce",
                phase: "rebound",
                v0: Math.max(8, (leg.v0 || 24) * 0.45),
              });
            } else {
              nextLegs.push(leg);
            }
          }
          filteredLegs = nextLegs;
        }
        filteredEvents.sort((a, b) => a.t - b.t);
      }
    }

    // General physics-based serve-impact refinement & ITF aerodynamic drag speed solver:
    // If a serve event was stamped early during the ball toss, advance it to the true racket-contact
    // frame (where horizontal/courtward pixel velocity jumps sharply) and recompute launch speed
    // using the exact sphere drag equation v0 = (exp(k*d) - 1) / (k*dt) for a 57g tennis ball.
    const K_DRAG = 0.0202; // 0.5 * rho(1.225) * Cd(0.55) * A(0.00342) / m(0.057)
    if (ballPx && ballPx.length >= 6) {
      for (let idx = 0; idx < filteredEvents.length; idx++) {
        const ev = filteredEvents[idx];
        const isServe = ev.kind === "far_serve" || ev.stroke === "serve";
        if (!isServe) continue;
        const expectBounce = ev.kind === "far_serve" ? "near_bounce" : "far_bounce";
        const bounce = filteredEvents.find((o, j) => j > idx && o.kind === expectBounce && o.t - ev.t >= 0.3 && o.t - ev.t <= 1.45);
        if (!bounce) continue;

        // Scan ballPx forward from ev.t using 2-frame windows (immune to 3-point sub-pixel smoothing)
        // to locate the true racket-launch frame where horizontal speed jumps sharply out of the toss.
        let trueImpactT = ev.t;
        const winPx = ballPx.filter((p) => p[0] >= ev.t - 0.12 && p[0] <= Math.min(bounce.t - 0.12, ev.t + 0.45));
        for (let k = 2; k < winPx.length - 2; k++) {
          const prevDt = Math.max(0.03, winPx[k][0] - winPx[k - 2][0]);
          const nextDt = Math.max(0.03, winPx[k + 2][0] - winPx[k][0]);
          const prevVx = Math.abs(winPx[k][1] - winPx[k - 2][1]) / prevDt;
          const nextVx = Math.abs(winPx[k + 2][1] - winPx[k][1]) / nextDt;
          if (winPx[k][0] > ev.t + 0.04 && nextVx >= 0.22 && nextVx >= Math.max(0.14, prevVx * 2.5)) {
            trueImpactT = winPx[k][0];
            break;
          }
        }

        const flightDt = bounce.t - trueImpactT;
        if (flightDt >= 0.30 && flightDt <= 1.25 && Number.isFinite(ev.x) && Number.isFinite(bounce.x)) {
          const d3 = Math.hypot(bounce.x - ev.x, bounce.y - ev.y, 2.55);
          if (d3 >= 12.0 && d3 <= 26.0) {
            const v0 = (Math.exp(K_DRAG * d3) - 1) / (K_DRAG * flightDt);
            const mph = v0 * 2.23694;
            if (mph >= 55 && mph <= 145) {
              ev.t = trueImpactT;
              ev.speed_mph = Number(mph.toFixed(1));
            }
          }
        }
      }
      filteredEvents.sort((a, b) => a.t - b.t);
    }

    // Mark bounce events with a general continuation-hit awareness: if a player on that side
    // immediately strikes a valid return (< 1.4s), allow a 0.25m homography/airborne tolerance
    // so mid-rally balls clearly played in-bounds never flash false OUT calls.
    for (let idx = 0; idx < filteredEvents.length; idx++) {
      const ev = filteredEvents[idx];
      if (ev.kind !== "far_bounce" && ev.kind !== "near_bounce") continue;
      const expectHit = ev.kind === "far_bounce" ? "far_hit" : "near_hit";
      const nextSameHit = filteredEvents.find((o, j) => j > idx && o.kind === expectHit && o.t - ev.t > 0 && o.t - ev.t <= 1.4);
      const margin = singlesMarginMeters(ev.x, ev.y);
      ev._margin = margin;
      ev._isIn = nextSameHit ? (margin >= -0.25) : (margin >= -0.05);
    }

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
  // 2. CLIPBOARD MAIN MENU, BROWSER BACK-BUTTON HISTORY & SKIP-HOMEPAGE PREF
  // =========================================================================
  const BASE_URL = window.location.pathname + window.location.search;

  function openClipboardOverlay(fromPopState = false) {
    if (!clipboardOverlay) return;
    if (closetStage) closetStage.classList.remove("hover-clipboard");
    clipboardOverlay.classList.add("open");
    clipboardOverlay.setAttribute("aria-hidden", "false");
    if (!fromPopState && window.location.hash !== "#menu") {
      try { history.pushState({ view: "menu" }, "", "#menu"); } catch (_) {}
    }
  }

  function closeClipboardOverlay() {
    if (!clipboardOverlay) return;
    document.documentElement.classList.remove("skip-intro");
    clipboardOverlay.classList.remove("open");
    clipboardOverlay.setAttribute("aria-hidden", "true");
  }

  function requestCloseClipboard() {
    if (history.state && history.state.view === "menu") {
      history.back();
      return;
    }
    closeClipboardOverlay();
    if (window.location.hash === "#menu") {
      try { history.replaceState(null, "", BASE_URL); } catch (_) {}
    }
  }

  openClipboardTriggers.forEach((el) => {
    el.addEventListener("mouseenter", () => { if (closetStage) closetStage.classList.add("hover-clipboard"); });
    el.addEventListener("mouseleave", () => { if (closetStage) closetStage.classList.remove("hover-clipboard"); });
    el.addEventListener("click", (e) => {
      e.preventDefault();
      clearTutorials();
      openClipboardOverlay(false);
    });
  });

  closeClipboardTriggers.forEach((el) => {
    el.addEventListener("click", (e) => {
      e.preventDefault();
      requestCloseClipboard();
    });
  });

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

  if (window.location.hash === "#menu") {
    openClipboardOverlay(true);
    document.documentElement.classList.remove("skip-intro");
  } else if (skipIntroEnabled && window.location.hash !== "#demo") {
    openClipboardOverlay(false);
    requestAnimationFrame(() => {
      requestAnimationFrame(() => document.documentElement.classList.remove("skip-intro"));
    });
  } else {
    document.documentElement.classList.remove("skip-intro");
  }

  // =========================================================================
  // 3. 3-STEP GUIDED STORY NAVIGATION
  // =========================================================================
  const ICON_PLAY_SVG = '<svg viewBox="0 0 16 16" width="14" height="14" fill="currentColor"><path d="M4.2 2.6L13.2 8l-9 5.4V2.6z"/></svg>';
  const ICON_PAUSE_SVG = '<svg viewBox="0 0 16 16" width="14" height="14" fill="currentColor"><rect x="3.5" y="2.6" width="3.2" height="10.8" rx="1"/><rect x="9.3" y="2.6" width="3.2" height="10.8" rx="1"/></svg>';
  const ICON_REPLAY_SVG = '<svg viewBox="0 0 16 16" width="14" height="14" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M3.2 7.8a4.8 4.8 0 1 1 1.4 3.5"/><path d="M3.2 3.8v4h4"/></svg>';

  function setPlayButtonState(state) {
    // state: true/"playing" | false/"paused" | "ended"
    const isPlaying = state === true || state === "playing";
    const isEnded = state === "ended";
    if (arPlayIcon) arPlayIcon.innerHTML = isPlaying ? ICON_PAUSE_SVG : (isEnded ? ICON_REPLAY_SVG : ICON_PLAY_SVG);
    if (arPlayBtn) arPlayBtn.setAttribute("aria-label", isPlaying ? "Pause match replay" : (isEnded ? "Replay match" : "Play match replay"));
    if (demoVideoFrame) demoVideoFrame.classList.toggle("is-playing", isPlaying);
    if (arCenterPlayBtn) {
      arCenterPlayBtn.hidden = isPlaying;
      const lbl = arCenterPlayBtn.querySelector("span:last-child");
      if (lbl) lbl.textContent = isEnded ? "Replay Match" : "Play Match Replay";
    }
  }

  function positionSlider(track, slider, activeEl, instant = false) {
    if (!track || !slider || !activeEl) return;
    const tRect = track.getBoundingClientRect();
    const aRect = activeEl.getBoundingClientRect();
    if (aRect.width < 2 || tRect.width < 2) return;
    const padLeft = parseFloat(getComputedStyle(track).paddingLeft) || 0;
    const x = aRect.left - tRect.left - padLeft;
    if (instant) {
      const prev = slider.style.transition;
      slider.style.transition = "none";
      slider.style.width = `${aRect.width}px`;
      slider.style.transform = `translate3d(${x}px, 0, 0)`;
      void slider.offsetWidth;
      slider.style.transition = prev;
    } else {
      slider.style.width = `${aRect.width}px`;
      slider.style.transform = `translate3d(${x}px, 0, 0)`;
    }
  }

  function syncAllSliders(instant = false) {
    const activeStep = stepPills.find((p) => p.getAttribute("aria-selected") === "true") || stepPills[0];
    positionSlider(storyStepper, stepperSlider, activeStep, instant);
    const activeSwing = swingChips.find((c) => c.getAttribute("aria-pressed") === "true") || swingChips[0];
    positionSlider(swingFluidTrack, swingFluidPill, activeSwing, instant);
    const activeStudioMode = studioModeBtns.find((b) => b.getAttribute("aria-selected") === "true") || studioModeBtns[0];
    positionSlider(studioModeTabs, studioModeSlider, activeStudioMode, instant);
  }

  // Mode 1 (Player Mode — SwingVision+): Filter windows on the live AR rally
  const PV_FILTER_WINDOWS = {
    all: null,
    serve: [0.35, 1.55],
    forehand: [1.15, 2.70],
    backhand: [3.65, 5.25],
    winner: [9.05, 11.20]
  };
  let activeShotFilter = "all";

  function applyShotFilter(filterKey) {
    activeShotFilter = PV_FILTER_WINDOWS[filterKey] !== undefined ? filterKey : "all";
    pvFilterBtns.forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.shotFilter === activeShotFilter)));
    const win = PV_FILTER_WINDOWS[activeShotFilter];
    if (arVideo && clip) {
      const targetT = win ? win[0] : rallyLoopStart;
      try { arVideo.currentTime = targetT; exactMediaTime = targetT; } catch (_) {}
      if (arVideo.paused && !reduced) {
        arVideo.playbackRate = comfortablePace ? 0.65 : 1.0;
        arVideo.play().then(() => setPlayButtonState(true)).catch(() => setPlayButtonState(false));
      }
    }
  }

  pvFilterBtns.forEach((btn) => {
    btn.addEventListener("click", () => applyShotFilter(btn.dataset.shotFilter));
  });

  pvShotRows.forEach((row) => {
    row.addEventListener("click", () => {
      activeShotFilter = "all";
      pvFilterBtns.forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.shotFilter === "all")));
      const t = Number(row.dataset.seekT);
      if (arVideo && Number.isFinite(t)) {
        try { arVideo.currentTime = t; exactMediaTime = t; } catch (_) {}
        if (arVideo.paused && !reduced) {
          arVideo.playbackRate = comfortablePace ? 0.65 : 1.0;
          arVideo.play().then(() => setPlayButtonState(true)).catch(() => setPlayButtonState(false));
        }
      }
    });
  });

  // Mode 2 (Coach Mode): Real sliced swings from assets/video/ar-cal.mp4 sharing live Player <-> Coach bundle state
  const STUDIO_DURATION = 11.6;
  const STUDIO_SWINGS = [
    {
      num: 1,
      label: "Swing 1 of 4 · Forehand Return",
      shortName: "Forehand",
      start: 1.05,
      end: 2.55,
      hit: 1.57,
      metric: "74 mph · 0:01.6",
      defaultPlayerNote: "Hey, this one I think I was a bit too fast. Can you help me fix that?",
      playerDictate: "Hey, this one I think I was a bit too fast on the swing. Can you help me slow down my prep?",
      defaultCoachNote: "You rushed the unit turn on Swing 1. Split-step half a beat earlier and let it drop into your strike zone.",
      coachDictate: "You rushed the unit turn on Swing 1. Take a slightly earlier split-step and stay relaxed through contact."
    },
    {
      num: 2,
      label: "Swing 2 of 4 · Backhand Drive",
      shortName: "Backhand",
      start: 3.60,
      end: 5.20,
      hit: 4.30,
      metric: "84 mph · 0:04.3",
      defaultPlayerNote: "Backhand felt solid here — is my contact point far enough out in front?",
      playerDictate: "This backhand felt much cleaner. Let me know if my contact point is far enough out in front.",
      defaultCoachNote: "Contact point looks great here. Keep that same full shoulder turn and finish high.",
      coachDictate: "Great contact point on Swing 2. Keep driving your shoulders through the ball just like this."
    },
    {
      num: 3,
      label: "Swing 3 of 4 · Inside-Out Forehand",
      shortName: "Inside-Out",
      start: 6.25,
      end: 8.20,
      hit: 6.87,
      metric: "56 mph · 0:06.9",
      defaultPlayerNote: "Felt a bit jammed on this high ball.",
      playerDictate: "I felt jammed on this higher bounce and lost depth on the forehand.",
      defaultCoachNote: "Give yourself one extra adjustment step back so you can swing over your opposite shoulder.",
      coachDictate: "Take one quick adjustment step back on high balls so your arm has room to finish over your shoulder."
    },
    {
      num: 4,
      label: "Swing 4 of 4 · Forehand Winner",
      shortName: "Winner",
      start: 9.00,
      end: 11.15,
      hit: 9.63,
      metric: "67 mph · 0:09.6",
      defaultPlayerNote: "",
      playerDictate: "Stepped into the short ball here — felt much more balanced through the finish.",
      defaultCoachNote: "Clean spacing stepping into the short ball. Repeat this exact rhythm in your next set.",
      coachDictate: "Love the spacing on Swing 4. That calm step-in rhythm is exactly what we want on short balls."
    }
  ];

  const playerNotes = STUDIO_SWINGS.map((s) => s.defaultPlayerNote);
  const coachFeedbacks = STUDIO_SWINGS.map((s) => s.defaultCoachNote);
  let bundleSent = false;
  let coachReplySent = false;
  let activeSwingIdx = 0;
  let studioMode = "player"; // "player" | "coach"
  let studioSlowMo = true;
  let studioScrubbing = false;
  let dictateTimer = null;
  const waveWinEls = [];

  function fmtStudioTime(sec) {
    const s = clamp(sec || 0, 0, STUDIO_DURATION);
    const whole = Math.floor(s);
    const tenths = Math.floor((s - whole) * 10);
    return `0:${String(whole).padStart(2, "0")}.${tenths}`;
  }

  function setStudioPlayUI(state) {
    // state: "playing" | "paused" | "ended"
    if (studioPlayIcon) {
      studioPlayIcon.innerHTML = state === "playing" ? "&#10074;&#10074;" : (state === "ended" ? "&#8635;" : "&#9654;");
    }
    if (studioPlayLabel) {
      studioPlayLabel.textContent = state === "playing" ? "Pause" : (state === "ended" ? "Replay" : "Play");
    }
  }

  function renderStudioTimelineAt(t) {
    const pct = clamp((t / STUDIO_DURATION) * 100, 1.5, 98.5);
    if (swingScrubFill) swingScrubFill.style.width = `${pct}%`;
    if (swingPlayhead) swingPlayhead.style.left = `${pct}%`;
    if (scrubTimeReadout) scrubTimeReadout.textContent = `${fmtStudioTime(t)} / 0:11.6`;
    waveBars.forEach((bar, i) => {
      const barPct = ((i + 0.5) / WAVE_BAR_COUNT) * 100;
      bar.classList.toggle("is-played", barPct <= pct);
    });
  }

  function syncBundleUI() {
    const sw = STUDIO_SWINGS[activeSwingIdx] || STUDIO_SWINGS[0];
    if (studioShotTag) studioShotTag.textContent = `${sw.label.replace(" of 4", "")} · ${sw.metric.split(" · ")[0]}`;

    // Update note-indicator dots & bundle note count
    let notedCount = 0;
    swingChips.forEach((c, i) => {
      const hasNote = Boolean(playerNotes[i] && playerNotes[i].trim().length > 0);
      if (hasNote) notedCount++;
      c.classList.toggle("has-note", hasNote);
    });
    if (bundleCountTag) {
      bundleCountTag.textContent = `${STUDIO_SWINGS.length} swings · ${notedCount} ${notedCount === 1 ? "note" : "notes"}`;
    }

    // Player Perspective fields
    if (playerNoteLabel) playerNoteLabel.textContent = `Ask your coach about Swing ${sw.num} (${sw.shortName})`;
    if (playerSwingNoteInput && document.activeElement !== playerSwingNoteInput) {
      playerSwingNoteInput.value = playerNotes[activeSwingIdx] || "";
      playerSwingNoteInput.placeholder = `Add a note or question on Swing ${sw.num}...`;
    }
    if (sendBundleBtn) {
      sendBundleBtn.setAttribute("aria-pressed", String(bundleSent));
      sendBundleBtn.textContent = bundleSent ? "✓ Sent to Coach" : "Send Routine to Coach";
    }
    if (openCoachViewBtn) openCoachViewBtn.hidden = !bundleSent;

    // Coach Perspective fields (reflects live player notes + full recording toggle!)
    if (coachReceivedWho) coachReceivedWho.textContent = `Alex asked on Swing ${sw.num} (${sw.shortName})`;
    const fullAttached = Boolean(includeFullRecCheck && includeFullRecCheck.checked);
    if (coachBundleMeta) {
      coachBundleMeta.textContent = fullAttached
        ? "Full recording attached"
        : "4 swings in routine";
    }
    if (coachReceivedNote) {
      const pText = (playerNotes[activeSwingIdx] || "").trim();
      coachReceivedNote.textContent = pText
        ? `“${pText}”`
        : "No question on this swing.";
    }
    if (coachFeedbackInput && document.activeElement !== coachFeedbackInput) {
      coachFeedbackInput.value = coachFeedbacks[activeSwingIdx] || "";
    }
    if (studioSendBtn) {
      studioSendBtn.setAttribute("aria-pressed", String(coachReplySent));
      studioSendBtn.textContent = coachReplySent ? "✓ Sent to Alex" : "Send Reply";
    }
    if (studioBundleStatus) {
      studioBundleStatus.textContent = studioMode === "coach"
        ? (bundleSent ? "New from Alex · Baseline Rally Drill" : "From Alex · Baseline Rally Drill")
        : "Baseline Rally Drill";
    }
  }

  function setStudioMode(mode) {
    studioMode = mode === "coach" ? "coach" : "player";
    if (studioModeDrawer) studioModeDrawer.dataset.mode = studioMode;
    studioModeBtns.forEach((btn) => {
      btn.setAttribute("aria-selected", String(btn.dataset.studioMode === studioMode));
    });
    if (studioPlayerPanel) studioPlayerPanel.hidden = studioMode !== "player";
    if (studioCoachPanel) studioCoachPanel.hidden = studioMode !== "coach";
    modeTileBtns.forEach((tile) => {
      const active = tile.dataset.setStudioMode === studioMode;
      tile.classList.toggle("wm-feature-tile-active", active);
      tile.setAttribute("aria-pressed", String(active));
    });
    syncBundleUI();
    const activeBtn = studioModeBtns.find((b) => b.dataset.studioMode === studioMode);
    positionSlider(studioModeTabs, studioModeSlider, activeBtn, false);
  }

  function selectStudioSwing(idx, seekVideo = true, autoPlay = false) {
    activeSwingIdx = clamp(Number(idx) || 0, 0, STUDIO_SWINGS.length - 1);
    const sw = STUDIO_SWINGS[activeSwingIdx];

    swingChips.forEach((c, i) => c.setAttribute("aria-pressed", String(i === activeSwingIdx)));
    positionSlider(swingFluidTrack, swingFluidPill, swingChips[activeSwingIdx], false);
    waveWinEls.forEach((w, i) => w.classList.toggle("is-active", i === activeSwingIdx));
    if (swingScrubWell) swingScrubWell.setAttribute("aria-valuenow", String(sw.num));

    syncBundleUI();

    if (seekVideo && studioVideo) {
      try { studioVideo.currentTime = sw.start; } catch (_) {}
      renderStudioTimelineAt(sw.start);
      if (autoPlay && !reduced) {
        if (!arVideo.paused) { arVideo.pause(); setPlayButtonState("paused"); }
        studioVideo.playbackRate = studioSlowMo ? 0.5 : 1.0;
        studioVideo.play().then(() => setStudioPlayUI("playing")).catch(() => setStudioPlayUI("paused"));
      } else {
        setStudioPlayUI("paused");
      }
    }
  }

  function triggerAncillaryDictation(side) {
    if (dictateTimer) clearTimeout(dictateTimer);
    const sw = STUDIO_SWINGS[activeSwingIdx];
    const btn = side === "coach" ? coachMicBtn : playerMicBtn;
    const input = side === "coach" ? coachFeedbackInput : playerSwingNoteInput;
    const text = side === "coach" ? sw.coachDictate : sw.playerDictate;
    if (!btn || !input) return;

    btn.classList.add("is-listening");
    input.value = "Listening...";

    dictateTimer = setTimeout(() => {
      btn.classList.remove("is-listening");
      if (side === "coach") {
        coachFeedbacks[activeSwingIdx] = text;
        coachReplySent = false;
      } else {
        playerNotes[activeSwingIdx] = text;
        bundleSent = false;
      }
      input.value = text;
      syncBundleUI();
      dictateTimer = null;
    }, reduced ? 180 : 850);
  }

  function goToStep(stepNum) {
    const next = clamp(Number(stepNum) || 1, 1, 2);
    currentStep = next;

    stepPills.forEach((pill) => {
      pill.setAttribute("aria-selected", String(Number(pill.dataset.storyStep) === currentStep));
    });
    stepPanels.forEach((panel) => {
      panel.hidden = Number(panel.dataset.stepPanel) !== currentStep;
    });

    const isOpen = Boolean(arOverlay && arOverlay.classList.contains("open"));

    if (currentStep === 1) {
      if (studioVideo) {
        studioVideo.pause();
        setStudioPlayUI("paused");
      }
      if (clip && isOpen && !reduced) {
        arVideo.playbackRate = comfortablePace ? 0.65 : 1.0;
        arVideo.play().then(() => setPlayButtonState(true)).catch(() => setPlayButtonState(false));
      }
    } else if (currentStep === 2) {
      arVideo.pause();
      setPlayButtonState(false);
      if (studioVideo && isOpen) {
        const sw = STUDIO_SWINGS[activeSwingIdx];
        try { studioVideo.currentTime = sw.start; } catch (_) {}
        renderStudioTimelineAt(sw.start);
        if (!reduced) {
          studioVideo.playbackRate = studioSlowMo ? 0.5 : 1.0;
          studioVideo.play().then(() => setStudioPlayUI("playing")).catch(() => setStudioPlayUI("paused"));
        } else {
          setStudioPlayUI("paused");
        }
      }
    }

    requestAnimationFrame(() => syncAllSliders(false));
  }

  stepPills.forEach((pill) => {
    pill.addEventListener("click", () => goToStep(pill.dataset.storyStep));
  });
  goStepButtons.forEach((btn) => {
    btn.addEventListener("click", () => goToStep(btn.dataset.goStep));
  });

  // Build 44-bar Watermelon Waveform Scrub showing the 4 sliced swings vs trimmed dead time
  const WAVE_BAR_COUNT = 44;
  const waveBars = [];
  if (swingWaveWindows) {
    STUDIO_SWINGS.forEach((sw, idx) => {
      const win = document.createElement("span");
      win.className = "wm-wave-win" + (idx === 0 ? " is-active" : "");
      win.style.left = `${(sw.start / STUDIO_DURATION) * 100}%`;
      win.style.width = `${((sw.end - sw.start) / STUDIO_DURATION) * 100}%`;
      swingWaveWindows.appendChild(win);
      waveWinEls.push(win);
    });
  }
  if (swingWaveBars) {
    for (let i = 0; i < WAVE_BAR_COUNT; i++) {
      const barT = ((i + 0.5) / WAVE_BAR_COUNT) * STUDIO_DURATION;
      let inSwing = false;
      let peakFactor = 0;
      for (const sw of STUDIO_SWINGS) {
        if (barT >= sw.start && barT <= sw.end) {
          inSwing = true;
          const dist = Math.abs(barT - sw.hit);
          peakFactor = Math.max(peakFactor, clamp(1 - dist / 0.85, 0.25, 1));
        }
      }
      const heightPct = inSwing
        ? Math.round(32 + peakFactor * 52)
        : (14 + ((i * 7) % 10));
      const bar = document.createElement("i");
      bar.style.height = `${heightPct}%`;
      if (inSwing) bar.classList.add("is-swing");
      swingWaveBars.appendChild(bar);
      waveBars.push(bar);
    }
  }

  swingChips.forEach((chip) => {
    chip.addEventListener("click", () => {
      selectStudioSwing(Number(chip.dataset.swingIdx), true, true);
    });
  });

  studioModeBtns.forEach((btn) => {
    btn.addEventListener("click", () => setStudioMode(btn.dataset.studioMode));
  });
  modeTileBtns.forEach((tile) => {
    tile.addEventListener("click", () => setStudioMode(tile.dataset.setStudioMode));
  });

  if (playerSwingNoteInput) {
    playerSwingNoteInput.addEventListener("input", () => {
      playerNotes[activeSwingIdx] = playerSwingNoteInput.value;
      bundleSent = false;
      syncBundleUI();
    });
  }
  if (coachFeedbackInput) {
    coachFeedbackInput.addEventListener("input", () => {
      coachFeedbacks[activeSwingIdx] = coachFeedbackInput.value;
      coachReplySent = false;
      syncBundleUI();
    });
  }
  if (includeFullRecCheck) {
    includeFullRecCheck.addEventListener("change", () => syncBundleUI());
  }
  if (playerMicBtn) playerMicBtn.addEventListener("click", () => triggerAncillaryDictation("player"));
  if (coachMicBtn) coachMicBtn.addEventListener("click", () => triggerAncillaryDictation("coach"));

  if (sendBundleBtn) {
    sendBundleBtn.addEventListener("click", () => {
      bundleSent = true;
      syncBundleUI();
    });
  }
  if (openCoachViewBtn) {
    openCoachViewBtn.addEventListener("click", () => setStudioMode("coach"));
  }
  if (studioSendBtn) {
    studioSendBtn.addEventListener("click", () => {
      coachReplySent = !coachReplySent;
      syncBundleUI();
    });
  }

  const toggleStudioPlay = () => {
    if (!studioVideo) return;
    const sw = STUDIO_SWINGS[activeSwingIdx];
    if (studioVideo.paused) {
      if (studioVideo.currentTime >= sw.end - 0.05 || studioVideo.currentTime < sw.start - 0.1) {
        try { studioVideo.currentTime = sw.start; } catch (_) {}
        renderStudioTimelineAt(sw.start);
      }
      studioVideo.playbackRate = studioSlowMo ? 0.5 : 1.0;
      studioVideo.play().then(() => setStudioPlayUI("playing")).catch(() => setStudioPlayUI("paused"));
    } else {
      studioVideo.pause();
      setStudioPlayUI("paused");
    }
  };
  if (studioPlayBtn) studioPlayBtn.addEventListener("click", toggleStudioPlay);
  if (studioVideo) studioVideo.addEventListener("click", toggleStudioPlay);

  if (studioSlowBtn) {
    studioSlowBtn.addEventListener("click", () => {
      studioSlowMo = !studioSlowMo;
      studioSlowBtn.setAttribute("aria-pressed", String(studioSlowMo));
      studioSlowBtn.textContent = studioSlowMo ? "0.5x" : "1x";
      if (studioVideo) studioVideo.playbackRate = studioSlowMo ? 0.5 : 1.0;
    });
  }

  // Interactive pointer drag & click scrubbing directly on real video timeline
  if (swingScrubWell) {
    const scrubAtClientX = (clientX) => {
      const rect = swingScrubWell.getBoundingClientRect();
      if (rect.width < 10) return;
      const frac = clamp((clientX - rect.left) / rect.width, 0.01, 0.99);
      const targetT = frac * STUDIO_DURATION;
      if (studioVideo) {
        try { studioVideo.currentTime = targetT; } catch (_) {}
      }
      renderStudioTimelineAt(targetT);
      let nearest = 0;
      let bestDist = Infinity;
      STUDIO_SWINGS.forEach((sw, i) => {
        const d = targetT >= sw.start && targetT <= sw.end ? 0 : Math.min(Math.abs(targetT - sw.start), Math.abs(targetT - sw.end));
        if (d < bestDist) { bestDist = d; nearest = i; }
      });
      if (nearest !== activeSwingIdx) {
        selectStudioSwing(nearest, false, false);
      }
    };
    swingScrubWell.addEventListener("pointerdown", (e) => {
      studioScrubbing = true;
      swingScrubWell.setPointerCapture?.(e.pointerId);
      scrubAtClientX(e.clientX);
    });
    swingScrubWell.addEventListener("pointermove", (e) => {
      if (studioScrubbing) scrubAtClientX(e.clientX);
    });
    swingScrubWell.addEventListener("pointerup", () => { studioScrubbing = false; });
    swingScrubWell.addEventListener("pointercancel", () => { studioScrubbing = false; });
  }

  function tickStudioPlayback() {
    if (!studioVideo || !arOverlay || !arOverlay.classList.contains("open")) return;
    if (studioScrubbing) return;
    const sw = STUDIO_SWINGS[activeSwingIdx];
    const t = studioVideo.currentTime || 0;
    // Play each selected swing ONCE cleanly and pause at the finish (no obnoxious endless looping)
    if (!studioVideo.paused && t >= sw.end) {
      studioVideo.pause();
      try { studioVideo.currentTime = sw.end; } catch (_) {}
      renderStudioTimelineAt(sw.end);
      setStudioPlayUI("ended");
      return;
    }
    renderStudioTimelineAt(t);
  }

  // Section 2: Unified Coaching Mode animated iPhone director
  let activeIosScene = 0;
  let iosTimers = [];

  function clearIosTimers() {
    iosTimers.forEach((id) => clearTimeout(id));
    iosTimers = [];
    if (iosSwingVideo && !iosSwingVideo.paused) {
      iosSwingVideo.pause();
    }
  }

  function scheduleIos(fn, ms) {
    const id = setTimeout(fn, ms);
    iosTimers.push(id);
    return id;
  }

  function typeTextInto(el, fullText, msPerChar, onDone) {
    if (!el) return;
    if (reduced) {
      el.textContent = fullText;
      if (onDone) onDone();
      return;
    }
    el.textContent = "";
    let i = 0;
    const step = () => {
      i += 2;
      el.textContent = fullText.slice(0, i);
      if (i < fullText.length) {
        scheduleIos(step, msPerChar);
      } else if (onDone) {
        onDone();
      }
    };
    scheduleIos(step, msPerChar);
  }

  function runIosScene0() {
    // Athlete: Isolate 4 swings -> flag Swing 1 & type note -> toggle full recording -> Send routine!
    if (iosRoutineProgress) iosRoutineProgress.style.width = "16%";
    if (iosRoutineStatus) iosRoutineStatus.textContent = "Isolating swings from practice...";
    iosPackChips.forEach((c) => c.classList.remove("is-ready", "is-selected", "has-note"));
    if (iosFlagBadge) iosFlagBadge.classList.remove("is-shown");
    if (iosFullRecSwitch) iosFullRecSwitch.classList.remove("is-on");
    if (iosAthleteTyped) iosAthleteTyped.textContent = "";
    if (iosAthleteSendBtn) {
      iosAthleteSendBtn.classList.remove("is-pressed", "is-sent");
      iosAthleteSendBtn.textContent = "Send routine to Coach Sam";
    }

    // Step 1: Light up S1..S4 as Kinema isolates each swing
    iosPackChips.forEach((chip, i) => {
      scheduleIos(() => {
        chip.classList.add("is-ready");
        if (iosRoutineProgress) iosRoutineProgress.style.width = `${25 * (i + 1)}%`;
        if (i === iosPackChips.length - 1 && iosRoutineStatus) {
          iosRoutineStatus.textContent = "4 swings bundled · tap a swing to note";
        }
      }, 240 + i * 220);
    });

    // Step 2: Select S1, flag it, and type the athlete's question
    scheduleIos(() => {
      if (iosPackChips[0]) iosPackChips[0].classList.add("is-selected");
      if (iosFlagBadge) iosFlagBadge.classList.add("is-shown");
      typeTextInto(iosAthleteTyped, "Felt a bit too fast on Swing 1 — check my prep?", 32, () => {
        if (iosPackChips[0]) iosPackChips[0].classList.add("has-note");
        // Step 3: Toggle "Include full recording" on, then press Send
        scheduleIos(() => {
          if (iosFullRecSwitch) iosFullRecSwitch.classList.add("is-on");
          scheduleIos(() => {
            if (iosAthleteSendBtn) iosAthleteSendBtn.classList.add("is-pressed");
            scheduleIos(() => {
              if (iosAthleteSendBtn) {
                iosAthleteSendBtn.classList.remove("is-pressed");
                iosAthleteSendBtn.classList.add("is-sent");
                iosAthleteSendBtn.textContent = "✓ Sent to Coach Sam (4 swings)";
              }
              scheduleIos(() => {
                if (activeIosScene === 0 && arOverlay && arOverlay.classList.contains("open")) runIosScene0();
              }, 2400);
            }, 180);
          }, 420);
        }, 360);
      });
    }, 1250);
  }

  function runIosScene1() {
    // Coach: Inbox receives new routine bundle -> badge increments -> tap highlight
    if (iosInboxNewRow) iosInboxNewRow.classList.remove("is-arrived", "is-tapped");
    if (iosInboxCount) iosInboxCount.textContent = "1 waiting · newest first";
    if (iosInboxBadge) iosInboxBadge.textContent = "1";

    scheduleIos(() => {
      if (iosInboxNewRow) iosInboxNewRow.classList.add("is-arrived");
      if (iosInboxCount) iosInboxCount.textContent = "2 waiting · newest first";
      if (iosInboxBadge) iosInboxBadge.textContent = "2";
      scheduleIos(() => {
        if (iosInboxNewRow) iosInboxNewRow.classList.add("is-tapped");
        scheduleIos(() => {
          if (iosInboxNewRow) iosInboxNewRow.classList.remove("is-tapped");
          scheduleIos(() => {
            if (activeIosScene === 1 && arOverlay && arOverlay.classList.contains("open")) runIosScene1();
          }, 2200);
        }, 240);
      }, 1450);
    }, 550);
  }

  const IOS_SWING_STEPS = [
    { idx: 0, start: 1.15, tag: "Swing 1 · 0:01.6", note: "“Felt a bit too fast on Swing 1.”" },
    { idx: 1, start: 3.85, tag: "Swing 2 · 0:04.3", note: "“Backhand felt much cleaner here.”" },
    { idx: 2, start: 6.45, tag: "Swing 3 · 0:06.9", note: "“Jammed slightly on this high bounce.”" },
    { idx: 3, start: 9.15, tag: "Swing 4 · 0:09.6", note: "“Stepped into the short ball cleanly.”" }
  ];

  function runIosScene2(stepNum = 0) {
    // Coach: Real slow-mo swing video stepping through swings with student notes
    const st = IOS_SWING_STEPS[stepNum % IOS_SWING_STEPS.length];
    iosSwingChips.forEach((c) => c.classList.toggle("is-active", Number(c.dataset.iosSw) === st.idx));
    if (iosSwingTag) iosSwingTag.textContent = st.tag;
    if (iosSwingStudentNote) iosSwingStudentNote.textContent = st.note;

    if (iosSwingVideo) {
      if (iosSwingVideo.preload === "none") iosSwingVideo.preload = "auto";
      try { iosSwingVideo.currentTime = st.start; } catch (_) {}
      iosSwingVideo.playbackRate = 0.4;
      if (!reduced && arOverlay && arOverlay.classList.contains("open")) {
        iosSwingVideo.play().catch(() => {});
      }
    }

    scheduleIos(() => {
      if (iosStepNext) iosStepNext.classList.add("is-flash");
      scheduleIos(() => {
        if (iosStepNext) iosStepNext.classList.remove("is-flash");
        if (activeIosScene === 2 && arOverlay && arOverlay.classList.contains("open")) {
          runIosScene2(stepNum + 1);
        }
      }, 220);
    }, 2400);
  }

  function runIosScene3() {
    // Coach: Compose/dictate cue -> link swings -> Send reply to Alex
    if (iosCoachTyped) iosCoachTyped.textContent = "";
    if (iosLinkedSwings) iosLinkedSwings.classList.remove("is-shown");
    if (iosReplyMic) iosReplyMic.classList.remove("is-live");
    if (iosReplyMicText) iosReplyMicText.textContent = "Mic";
    if (iosCoachSendBtn) {
      iosCoachSendBtn.classList.remove("is-pressed", "is-sent");
      iosCoachSendBtn.textContent = "Send reply to Alex";
    }

    scheduleIos(() => {
      if (iosReplyMic) iosReplyMic.classList.add("is-live");
      if (iosReplyMicText) iosReplyMicText.textContent = "Listening";
      typeTextInto(iosCoachTyped, "Split-step half a beat earlier on Swing 1 and finish high on Swing 3.", 34, () => {
        if (iosReplyMic) iosReplyMic.classList.remove("is-live");
        if (iosReplyMicText) iosReplyMicText.textContent = "Mic";
        if (iosLinkedSwings) iosLinkedSwings.classList.add("is-shown");
        scheduleIos(() => {
          if (iosCoachSendBtn) iosCoachSendBtn.classList.add("is-pressed");
          scheduleIos(() => {
            if (iosCoachSendBtn) {
              iosCoachSendBtn.classList.remove("is-pressed");
              iosCoachSendBtn.classList.add("is-sent");
              iosCoachSendBtn.textContent = "✓ Sent to Alex";
            }
            scheduleIos(() => {
              if (activeIosScene === 3 && arOverlay && arOverlay.classList.contains("open")) runIosScene3();
            }, 2400);
          }, 180);
        }, 550);
      });
    }, 450);
  }

  function activateIosScene(idx) {
    activeIosScene = clamp(Number(idx) || 0, 0, 3);
    clearIosTimers();
    appGalleryItems.forEach((b) => b.setAttribute("aria-selected", String(Number(b.dataset.iosScene) === activeIosScene)));
    iosScenes.forEach((p) => { p.hidden = Number(p.dataset.iosPanel) !== activeIosScene; });
    if (!arOverlay || !arOverlay.classList.contains("open")) return;
    if (activeIosScene === 0) runIosScene0();
    else if (activeIosScene === 1) runIosScene1();
    else if (activeIosScene === 2) runIosScene2(0);
    else runIosScene3();
  }

  appGalleryItems.forEach((item) => {
    item.addEventListener("click", () => activateIosScene(item.dataset.iosScene));
  });

  // Smooth-scroll demo nav anchor links without polluting browser Back history
  document.querySelectorAll(".demo-nav-link[href^='#']").forEach((link) => {
    link.addEventListener("click", (e) => {
      const target = document.querySelector(link.getAttribute("href"));
      if (target) {
        e.preventDefault();
        target.scrollIntoView({ behavior: reduced ? "auto" : "smooth", block: "start" });
      }
    });
  });

  if (demoFooterBackBtn) {
    demoFooterBackBtn.addEventListener("click", requestExitDemo);
  }
  if (demoFooterMenuBtn) {
    demoFooterMenuBtn.addEventListener("click", () => {
      exitArGlasses();
      openClipboardOverlay(true);
      try { history.replaceState({ view: "menu" }, "", "#menu"); } catch (_) {}
    });
  }

  selectStudioSwing(0, false, false);
  setStudioMode("player");
  renderStudioTimelineAt(STUDIO_SWINGS[0].start);

  window.addEventListener("resize", () => {
    syncAllSliders(true);
    overlayDirty = true;
  });

  // =========================================================================
  // 4. CLICK-TRIGGERED "ENTER DEMO" ZOOM, REVERSE EXIT & POPSTATE BACK-BUTTON
  // =========================================================================
  putOnTriggers.forEach((el) => {
    el.addEventListener("mouseenter", () => { if (closetStage) closetStage.classList.add("hover-glasses"); });
    el.addEventListener("mouseleave", () => { if (closetStage) closetStage.classList.remove("hover-glasses"); });
    el.addEventListener("click", (e) => {
      e.preventDefault();
      clearTutorials();
      closeClipboardOverlay();
      enterArGlasses(false);
    });
  });

  function enterArGlasses(fromPopState = false) {
    if (putOnState === "entering" || putOnState === "open") return;
    step2Played = false;
    goToStep(1);
    if (!fromPopState && window.location.hash !== "#demo") {
      try { history.pushState({ view: "demo" }, "", "#demo"); } catch (_) {}
    }
    if (arVideo && arVideo.preload === "none") {
      arVideo.preload = "auto";
    }
    if (reduced || fromPopState) {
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
    arOverlay.scrollTop = 0;
    arOverlay.classList.add("open");
    arOverlay.setAttribute("aria-hidden", "false");
    document.body.classList.add("ar-active");
    scanAnimStart = performance.now();
    scanSweep = 1;
    overlayDirty = true;
    requestAnimationFrame(() => syncAllSliders(true));
    // Start Player Mode cleanly paused on opening frame (click-to-play, no frantic auto-looping)
    if (clip && arVideo) {
      arVideo.pause();
      arVideo.playbackRate = comfortablePace ? 0.65 : 1.0;
      if (arVideo.readyState >= 1) {
        try { arVideo.currentTime = rallyLoopStart; exactMediaTime = rallyLoopStart; } catch (_) {}
      }
      setPlayButtonState("paused");
    }
    // Start active Coaching Mode iPhone animation cleanly
    activateIosScene(activeIosScene);
  }

  function exitArGlasses() {
    if (putOnState === "idle" || putOnState === "exiting") return;
    arVideo.pause();
    setPlayButtonState(false);
    clearIosTimers();
    if (studioVideo) {
      studioVideo.pause();
      setStudioPlayUI("paused");
    }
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

  function requestExitDemo() {
    if (history.state && history.state.view === "demo") {
      history.back();
      return;
    }
    exitArGlasses();
    if (window.location.hash === "#demo") {
      try { history.replaceState(null, "", BASE_URL); } catch (_) {}
    }
  }

  window.addEventListener("popstate", (e) => {
    const view = (e.state && e.state.view) || window.location.hash.replace(/^#/, "");
    if (view === "menu") {
      if (putOnState === "open" || putOnState === "entering") exitArGlasses();
      openClipboardOverlay(true);
    } else if (view === "demo") {
      closeClipboardOverlay();
      enterArGlasses(true);
    } else {
      closeClipboardOverlay();
      if (putOnState === "open" || putOnState === "entering") exitArGlasses();
    }
  });

  if (window.location.hash === "#demo") {
    enterArGlasses(true);
  }

  if (takeOffBtn) takeOffBtn.addEventListener("click", requestExitDemo);
  window.addEventListener("keydown", (e) => {
    if (e.key === "Escape") {
      if (putOnState === "open" || putOnState === "entering") {
        requestExitDemo();
      } else if (clipboardOverlay && clipboardOverlay.classList.contains("open")) {
        requestCloseClipboard();
      }
      return;
    }
  });

  function applyClubhousePlanes(p) {
    const isPortrait = portraitMq.matches;
    const easeP = smoothstep(0, 1, p);
    const rushP = smoothstep(0.16, 1.0, p);

    const uiOp = (1 - smoothstep(0.0, 0.24, p)).toFixed(3);
    const uiPointer = p > 0.04 ? "none" : "";
    for (const pin of counterPins) {
      pin.style.opacity = uiOp;
      pin.style.pointerEvents = uiPointer;
    }

    if (p <= 0.0005) {
      if (planeFar) planeFar.style.transform = "none";
      if (planeMid) {
        planeMid.style.transform = "none";
        planeMid.style.filter = "none";
      }
      return;
    }

    if (isPortrait) {
      if (planeMid) {
        const blurPx = rushP > 0.24 ? (rushP - 0.24) * 10 : 0;
        planeMid.style.transform = `scale(${lerp(1.0, 3.6, rushP).toFixed(4)})`;
        planeMid.style.filter = blurPx > 0.3 ? `blur(${blurPx.toFixed(1)}px)` : "none";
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
    const primary = `rgba(255, 255, 255, ${(0.22 * reveal).toFixed(3)})`;
    const secondary = `rgba(216, 255, 42, ${(0.22 * reveal).toFixed(3)})`;

    seg(-5.485, 0, 5.485, 0, 1.0, primary);
    seg(-5.485, 23.77, 5.485, 23.77, 0.85, primary);
    seg(-5.485, 0, -5.485, 23.77, 0.8, primary);
    seg(5.485, 0, 5.485, 23.77, 0.8, primary);
    seg(-4.115, 0, -4.115, 23.77, 1.0, secondary);
    seg(4.115, 0, 4.115, 23.77, 1.0, secondary);
    seg(-4.115, 5.485, 4.115, 5.485, 0.85, primary);
    seg(-4.115, 18.285, 4.115, 18.285, 0.85, primary);
    seg(0, 5.485, 0, 18.285, 0.85, primary);

    // Subtle on-court impact dot only — zero laser lines or floating text cluttering the court
    for (const ev of cleanRallyEvents) {
      if (ev.kind !== "far_bounce" && ev.kind !== "near_bounce") continue;
      const age = t - ev.t;
      if (age < 0 || age > 1.25) continue;
      const uv = projNorm(ev.x, ev.y, 0);
      if (!uv) continue;
      const bx = vx + uv[0] * vw, by = vy + uv[1] * vh;
      const fade = clamp(1 - Math.max(0, age - 0.75) / 0.5, 0, 1);
      const isIn = typeof ev._isIn === "boolean" ? ev._isIn : (singlesMarginMeters(ev.x, ev.y) >= -0.05);
      const accent = isIn ? "#d8ff2a" : "#fb7185";
      const isFar = ev.kind === "far_bounce" || ev.y > 11.885;

      ctx.save();
      ctx.globalAlpha = fade;
      ctx.fillStyle = "rgba(10, 14, 12, 0.55)";
      ctx.beginPath();
      ctx.ellipse(bx, by, isFar ? 4.2 : 5.0, isFar ? 2.1 : 2.5, 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = accent;
      ctx.beginPath();
      ctx.ellipse(bx, by, isFar ? 3.0 : 3.6, isFar ? 1.5 : 1.8, 0, 0, Math.PI * 2);
      ctx.fill();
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

    // Quiet broadcast ticker tucked in the top-left corner — never covers players, net, or court
    let shotText = null;
    let shotAccent = "#d8ff2a";
    let latestShotT = -1;
    for (const r of (clip.reps || [])) {
      if (t >= r.hit && t <= r.hit + 1.55) {
        const strokeName = (r.stroke || "Shot").replace(/^\w/, (c) => c.toUpperCase());
        shotText = typeof r.speed_mph === "number"
          ? `${strokeName} · ${Math.round(r.speed_mph)} mph`
          : (r.direction && r.depth ? `${strokeName} · ${r.depth} ${r.direction}` : strokeName);
        shotAccent = "#d8ff2a";
        latestShotT = r.hit;
      }
    }
    for (const ev of cleanRallyEvents) {
      if (ev.kind !== "far_serve" && ev.kind !== "near_hit" && ev.kind !== "far_hit") continue;
      if (t >= ev.t && t <= ev.t + 1.45 && ev.t >= latestShotT) {
        const label = ev.kind === "far_serve" || ev.stroke === "serve"
          ? "Serve"
          : (ev.kind === "near_hit" ? (clip.players?.[0] || "Near") : (clip.players?.[1] || "Far"));
        if (typeof ev.speed_mph === "number" && ev.speed_mph >= 30) {
          shotText = `${label} · ${Math.round(ev.speed_mph)} mph`;
          shotAccent = ev.kind === "near_hit" ? "#d8ff2a" : "#7dd3fc";
          latestShotT = ev.t;
        }
      }
    }

    let bounceText = null;
    let bounceAccent = "#d8ff2a";
    for (let i = cleanRallyEvents.length - 1; i >= 0; i--) {
      const ev = cleanRallyEvents[i];
      if (ev.kind !== "far_bounce" && ev.kind !== "near_bounce") continue;
      const age = t - ev.t;
      if (age >= 0 && age <= 1.05 && ev.t >= latestShotT - 0.05) {
        const margin = typeof ev._margin === "number" ? ev._margin : singlesMarginMeters(ev.x, ev.y);
        const isIn = typeof ev._isIn === "boolean" ? ev._isIn : (margin >= -0.05);
        const distCm = Math.abs(Math.round(margin * 100));
        bounceText = isIn
          ? (distCm > 0 && distCm < 120 ? `IN · ${distCm} cm` : "IN")
          : `OUT · ${distCm} cm`;
        bounceAccent = isIn ? "#d8ff2a" : "#fb7185";
        break;
      }
    }

    if (visW >= 420 && (shotText || bounceText)) {
      const topY = 24;
      let curX = 14;
      if (shotText) {
        ctx.save();
        ctx.font = '600 10.5px "Geist", system-ui, sans-serif';
        const sw = ctx.measureText(shotText).width + 22;
        ctx.restore();
        drawCompactTag(ctx, curX, topY, shotText, shotAccent, "left");
        curX += sw + 8;
      }
      if (bounceText) {
        drawCompactTag(ctx, curX, topY, bounceText, bounceAccent, "left");
      }
    }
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

  if (arVideo) {
    arVideo.addEventListener("loadedmetadata", () => {
      if (arVideo.paused && clip) {
        try { arVideo.currentTime = rallyLoopStart; exactMediaTime = rallyLoopStart; } catch (_) {}
      }
      overlayDirty = true;
    });
    arVideo.addEventListener("seeked", () => { overlayDirty = true; });
  }

  const PTS_LADDER = ["0", "15", "30", "40", "G"];

  function updateStep1Badges(t) {
    if (!clip) return;
    let latestMph = null;
    let latestCall = null;
    let shots = 0;
    let pointWinner = null;

    // Derive point end & winner generally from clip.autoPoints (Modal auto-scorer) or final out-bounce
    const ap = (clip.autoPoints && clip.autoPoints[0]) || null;
    const lastEv = cleanRallyEvents[cleanRallyEvents.length - 1];
    let pointEndT = Infinity;
    let resolvedWinner = null;
    if (ap && typeof ap.t1 === "number" && ap.auto_winner) {
      pointEndT = ap.t1;
      resolvedWinner = ap.auto_winner === "opponent" ? "far" : "near";
    } else if (lastEv && (lastEv.kind === "far_bounce" || lastEv.kind === "near_bounce") && lastEv._isIn === false) {
      pointEndT = lastEv.t;
      resolvedWinner = lastEv.kind === "far_bounce" ? "far" : "near";
    }

    for (const ev of cleanRallyEvents) {
      if (ev.t > t) break;
      if (typeof ev.speed_mph === "number" && ev.speed_mph >= 30) latestMph = Math.round(ev.speed_mph);
      if (ev.kind === "far_bounce" || ev.kind === "near_bounce") {
        latestCall = ev._isIn === false ? "Out" : "In";
      }
      if (ev.kind === "far_serve" || ev.kind === "near_hit" || ev.kind === "far_hit") shots++;
    }

    if (t >= pointEndT && resolvedWinner) {
      pointWinner = resolvedWinner;
    }

    const bs = clip.baseScore || { sN: 0, gN: 0, pN: 0, sF: 0, gF: 0, pF: 0 };
    const pNIdx = Math.min(PTS_LADDER.length - 1, (bs.pN || 0) + (pointWinner === "near" ? 1 : 0));
    const pFIdx = Math.min(PTS_LADDER.length - 1, (bs.pF || 0) + (pointWinner === "far" ? 1 : 0));
    const nearPts = PTS_LADDER[pNIdx];
    const farPts = PTS_LADDER[pFIdx];

    if (storySpeedBadge) storySpeedBadge.textContent = latestMph != null ? `${latestMph} mph` : "—";
    if (storyCallBadge) storyCallBadge.textContent = latestCall || "—";
    if (storyScoreBadge) storyScoreBadge.textContent = `${nearPts}–${farPts}`;
    if (scoreNearPts) {
      scoreNearPts.textContent = nearPts;
      scoreNearPts.classList.toggle("score-updated", pointWinner === "near");
    }
    if (scoreFarPts) {
      scoreFarPts.textContent = farPts;
      scoreFarPts.classList.toggle("score-updated", pointWinner === "far");
    }
    if (scoreRallyMeta) {
      if (shots === 0) {
        scoreRallyMeta.textContent = "Serve ready";
      } else if (pointWinner) {
        const winName = pointWinner === "near" ? (clip.players?.[0] || "Near") : (clip.players?.[1] || "Far");
        scoreRallyMeta.textContent = `Point · ${winName}`;
      } else {
        scoreRallyMeta.textContent = `Rally · ${shots} ${shots === 1 ? "shot" : "shots"}`;
      }
    }
    if (scoreSpeedMeta) scoreSpeedMeta.textContent = latestMph != null ? `${latestMph} mph` : "—";

    // Highlight active row in Player Mode's SwingVision-style Shot Log
    if (pvShotRows.length) {
      let activeRowIdx = -1;
      for (let i = 0; i < pvShotRows.length; i++) {
        const st = Number(pvShotRows[i].dataset.seekT);
        if (t >= st - 0.15) activeRowIdx = i;
      }
      pvShotRows.forEach((row, i) => row.setAttribute("aria-current", String(i === activeRowIdx)));
    }
  }

  function drawArStage() {
    if (!clip || !arCanvas || !arOverlay || !arOverlay.classList.contains("open")) return;

    // Play the full match rally cleanly ONCE and pause at Replay (no obnoxious background looping)
    if (!arVideo.paused && arVideo.currentTime >= rallyLoopEnd) {
      arVideo.pause();
      try { arVideo.currentTime = rallyLoopEnd; exactMediaTime = rallyLoopEnd; } catch (_) {}
      setPlayButtonState("ended");
      overlayDirty = true;
    }

    const t = exactMediaTime != null && Math.abs(exactMediaTime - (arVideo.currentTime || 0)) < 0.2
      ? exactMediaTime
      : (arVideo.currentTime || 0);

    // Zero wasted GPU/CPU redraws when paused and overlay state hasn't changed
    if (arVideo.paused && !overlayDirty && Math.abs(t - lastDrawnT) < 1e-4) return;
    lastDrawnT = t;
    overlayDirty = false;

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

    // Pure transparent vector overlay on top of the native GPU-composited <video> element!
    const W = rect.width, H = rect.height;
    ctx.clearRect(0, 0, W, H);

    if (!arOverlayEnabled) return;

    const srcW = arVideo.videoWidth || 1280;
    const srcH = arVideo.videoHeight || 720;
    const scale = Math.min(W / srcW, H / srcH);
    const vw = srcW * scale, vh = srcH * scale;
    const vx = (W - vw) * 0.5, vy = (H - vh) * 0.5;

    drawCourtLinesAndBounces(ctx, vx, vy, vw, vh, t, scanSweep, W, H);
    drawCleanBallAndSpeed(ctx, vx, vy, vw, vh, t, Math.max(0.55, scanSweep), W, H);
  }

  // =========================================================================
  // 6. CLIP LOADING, COMFORTABLE 0.65X PACE & SIMPLE PLAY/PAUSE
  // =========================================================================
  function loadClip(id, autoplay = false, triggerScan = false) {
    const next = clips.find((c) => c.id === id) || clips[0];
    if (!next) return;
    clip = next;
    H_mat = solveHomography(clip.corners);
    const H_inv = invertMat3(H_mat);
    // Run general clip-agnostic sanitizer directly on raw WASB output (strict mid-flight bridging only)
    cleanBallPx = sanitizeBallTrack(clip.ballPx || []);
    const sanitized = sanitizeRallyEvents(clip.rallyEvents || [], clip.ballLegs || [], cleanBallPx, H_inv);
    cleanRallyEvents = sanitized.events;
    cleanBallLegs = sanitized.legs;

    // Populate broadcast scoreboard headers & sets/games from clip telemetry
    const [pNear, pFar] = clip.players || ["NEAR", "FAR"];
    const bs = clip.baseScore || { sN: 0, gN: 0, pN: 0, sF: 0, gF: 0, pF: 0 };
    const farServing = clip.server === "far";
    if (scoreNearName) scoreNearName.textContent = pNear;
    if (scoreFarName) scoreFarName.textContent = pFar;
    if (scoreNearSet) scoreNearSet.textContent = String(bs.sN || 0);
    if (scoreNearGame) scoreNearGame.textContent = String(bs.gN || 0);
    if (scoreFarSet) scoreFarSet.textContent = String(bs.sF || 0);
    if (scoreFarGame) scoreFarGame.textContent = String(bs.gF || 0);
    if (scoreNearRow) scoreNearRow.classList.toggle("score-row-serving", !farServing);
    if (scoreFarRow) scoreFarRow.classList.toggle("score-row-serving", farServing);
    if (scoreNearDot) scoreNearDot.classList.toggle("score-serve-off", farServing);
    if (scoreFarDot) scoreFarDot.classList.toggle("score-serve-off", !farServing);
    if (stageMetaPill && clip.subtitle) stageMetaPill.textContent = clip.subtitle;

    const lastEvT = cleanRallyEvents.length ? cleanRallyEvents[cleanRallyEvents.length - 1].t : 0;
    const lastPxT = cleanBallPx.length ? cleanBallPx[cleanBallPx.length - 1][0] : 0;
    rallyLoopStart = cleanBallPx.length ? Math.max(0, cleanBallPx[0][0] - 0.15) : 0;
    rallyLoopEnd = Math.min(clip.duration || 8.0, Math.max(lastEvT + 0.72, lastPxT + 0.45));
    exactMediaTime = null;
    overlayDirty = true;
    if (triggerScan && !reduced) scanAnimStart = performance.now();

    if (arVideo.getAttribute("src") !== clip.video) {
      arVideo.src = clip.video;
    }
    arVideo.playbackRate = comfortablePace ? 0.65 : 1.0;
    setPlayButtonState("paused");
  }

  const setPace = (slow) => {
    comfortablePace = Boolean(slow);
    if (arSpeedSlowBtn) arSpeedSlowBtn.setAttribute("aria-pressed", String(comfortablePace));
    if (arSpeedNormBtn) arSpeedNormBtn.setAttribute("aria-pressed", String(!comfortablePace));
    if (arVideo) arVideo.playbackRate = comfortablePace ? 0.65 : 1.0;
  };
  if (arSpeedSlowBtn) arSpeedSlowBtn.addEventListener("click", () => setPace(true));
  if (arSpeedNormBtn) arSpeedNormBtn.addEventListener("click", () => setPace(false));

  if (arOverlayToggle) {
    arOverlayToggle.addEventListener("click", () => {
      arOverlayEnabled = !arOverlayEnabled;
      arOverlayToggle.setAttribute("aria-checked", String(arOverlayEnabled));
      if (scoreBug) scoreBug.hidden = !arOverlayEnabled;
      overlayDirty = true;
    });
  }

  const togglePlay = () => {
    if (arVideo.paused) {
      if (studioVideo && !studioVideo.paused) {
        studioVideo.pause();
        setStudioPlayUI("paused");
      }
      if (arVideo.preload === "none") arVideo.preload = "auto";
      if (arVideo.readyState >= 1 && (arVideo.currentTime >= rallyLoopEnd - 0.1 || arVideo.currentTime < rallyLoopStart - 0.1)) {
        try { arVideo.currentTime = rallyLoopStart; exactMediaTime = rallyLoopStart; } catch (_) {}
      }
      arVideo.playbackRate = comfortablePace ? 0.65 : 1.0;
      arVideo.play().then(() => {
        overlayDirty = true;
        setPlayButtonState("playing");
      }).catch(() => setPlayButtonState("paused"));
    } else {
      arVideo.pause();
      setPlayButtonState("paused");
    }
  };
  if (arPlayBtn) arPlayBtn.addEventListener("click", togglePlay);
  if (arCenterPlayBtn) arCenterPlayBtn.addEventListener("click", togglePlay);
  if (arVideo) arVideo.addEventListener("click", togglePlay);

  fetch("assets/video/ar-telemetry.json?v=6")
    .then((r) => r.json())
    .then((data) => {
      clips = data;
      loadClip(clips[0]?.id, false, false);
    })
    .catch(() => {});

  function frame(now) {
    updateAnimation(now);
    drawArStage();
    tickStudioPlayback();
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
})();
