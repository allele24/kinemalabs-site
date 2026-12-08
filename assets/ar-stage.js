// Kinema Homepage:
// 1. Scroll-driven 2.5D cinema cover descent (Kazemori / Noon-7 style depth + pointer parallax)
// 2. Real-footage Augmented Reality Match Engine (live 60fps homography + pixel-locked WASB ball comet +
//    radar speed callouts + 2-player floor rings + off-camera inference beam + synced 2D tactical court + scorebug)
// 3. Scroll-linked parallax on the editorial night-action band
(() => {
  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const finePointer = window.matchMedia("(pointer: fine)").matches;
  const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
  const lerp = (a, b, u) => a + (b - a) * u;
  const smoothstep = (a, b, x) => {
    const t = clamp((x - a) / Math.max(1e-5, b - a), 0, 1);
    return t * t * (3 - 2 * t);
  };

  // =========================================================================
  // 1. SCROLL-DRIVEN 2.5D CINEMA COVER & HEADER CHROME REVEAL
  // =========================================================================
  const header = document.getElementById("siteHeader");
  const coverTrack = document.getElementById("coverTrack");
  const coverPlateWrap = document.getElementById("coverPlateWrap");
  const coverTitleLayer = document.getElementById("coverTitleLayer");
  const coverThesis = document.getElementById("coverThesis");
  const coverArCanvas = document.getElementById("coverArCanvas");
  const actionBand = document.getElementById("vision");
  const actionBgWrap = document.getElementById("actionBgWrap");

  let ptrX = 0, ptrY = 0, curPtrX = 0, curPtrY = 0;
  if (finePointer && !reduced) {
    window.addEventListener("pointermove", (e) => {
      ptrX = (e.clientX / Math.max(1, window.innerWidth) - 0.5) * 2;
      ptrY = (e.clientY / Math.max(1, window.innerHeight) - 0.5) * 2;
    }, { passive: true });
  }

  let coverP = 0;

  function updateScrollChoreography() {
    if (reduced) {
      if (header) { header.classList.remove("at-cover"); header.classList.add("scrolled"); }
      return;
    }
    const vh = window.innerHeight || 900;
    const sy = window.scrollY || 0;

    if (coverTrack) {
      const span = Math.max(1, coverTrack.offsetHeight - vh);
      coverP = clamp(sy / span, 0, 1);

      // Header stays completely hidden on frame 1 (p = 0) and reveals smoothly once scrolling begins
      if (header) {
        const showNav = sy > 48;
        header.classList.toggle("at-cover", !showNav);
        header.classList.toggle("scrolled", showNav);
      }

      // Smooth forward stadium descent (Noon-7 inspired continuous zoom + subtle opposing pointer depth)
      const bgScale = lerp(1.03, 1.24, coverP);
      const bgTx = -curPtrX * 14;
      const bgTy = -curPtrY * 9 - coverP * 26;
      if (coverPlateWrap) {
        coverPlateWrap.style.transform = `translate3d(${bgTx.toFixed(1)}px, ${bgTy.toFixed(1)}px, 0) scale(${bgScale.toFixed(4)})`;
      }

      // Monumental opening cover title drifts up and clears cleanly before thesis enters
      const titleFade = 1 - smoothstep(0.06, 0.34, coverP);
      const titleTy = -coverP * 110 + curPtrY * 6;
      const titleTx = curPtrX * 9;
      if (coverTitleLayer) {
        coverTitleLayer.style.opacity = titleFade.toFixed(3);
        coverTitleLayer.style.transform = `translate3d(${titleTx.toFixed(1)}px, ${titleTy.toFixed(1)}px, 0) scale(${lerp(1, 0.94, coverP).toFixed(4)})`;
      }

      // Mid-scroll thesis beat fades in cleanly in the calm upper stadium sky
      const thesisIn = smoothstep(0.28, 0.50, coverP);
      const thesisOut = 1 - smoothstep(0.84, 0.99, coverP);
      const thesisOp = thesisIn * thesisOut;
      const thesisTy = lerp(24, -14, smoothstep(0.28, 0.96, coverP));
      if (coverThesis) {
        coverThesis.style.opacity = thesisOp.toFixed(3);
        coverThesis.style.transform = `translate3d(0, ${thesisTy.toFixed(1)}px, 0)`;
        coverThesis.classList.toggle("interactive", thesisOp > 0.35);
      }
    }

    // Editorial night forehand scroll-linked parallax
    if (actionBand && actionBgWrap) {
      const r = actionBand.getBoundingClientRect();
      const progress = clamp((vh - r.top) / (vh + r.height), 0, 1);
      const yShift = lerp(-36, 36, progress);
      actionBgWrap.style.transform = `translate3d(0, ${yShift.toFixed(1)}px, 0) scale(1.04)`;
    }
  }

  // Subtle living AR kinetic court pulse on the opening cover
  function drawCoverArOverlay(now) {
    if (!coverArCanvas || coverP > 0.98) return;
    const rect = coverArCanvas.getBoundingClientRect();
    if (rect.width < 20 || rect.height < 20) return;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const tw = Math.round(rect.width * dpr), th = Math.round(rect.height * dpr);
    if (coverArCanvas.width !== tw || coverArCanvas.height !== th) {
      coverArCanvas.width = tw;
      coverArCanvas.height = th;
    }
    const ctx = coverArCanvas.getContext("2d");
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, rect.width, rect.height);

    const W = rect.width, H = rect.height;
    const t = (now * 0.001) % 3.6;
    const u = clamp(t / 1.45, 0, 1);
    const fade = t < 1.6 ? 1 : clamp(1 - (t - 1.6) / 0.9, 0, 1);
    if (fade <= 0.01) return;

    // Subtle AR sweep arc echoing the hero serve trajectory with opposing 2.5D pointer depth
    const ox = curPtrX * 18;
    const oy = curPtrY * 10 - coverP * 20;
    const sx = W * 0.455 + ox, sy = H * 0.63 + oy;
    const cx = W * 0.50 + ox, cy = H * 0.455 + oy;
    const ex = W * 0.558 + ox, ey = H * 0.625 + oy;

    ctx.save();
    ctx.globalAlpha = fade * (1 - coverP * 0.55) * 0.85;
    const steps = 28;
    const maxStep = Math.floor(steps * u);
    for (let i = 1; i <= maxStep; i++) {
      const a = (i - 1) / steps, b = i / steps;
      const px0 = (1 - a) * (1 - a) * sx + 2 * (1 - a) * a * cx + a * a * ex;
      const py0 = (1 - a) * (1 - a) * sy + 2 * (1 - a) * a * cy + a * a * ey;
      const px1 = (1 - b) * (1 - b) * sx + 2 * (1 - b) * b * cx + b * b * ex;
      const py1 = (1 - b) * (1 - b) * sy + 2 * (1 - b) * b * cy + b * b * ey;
      const frac = i / Math.max(1, maxStep);
      ctx.strokeStyle = `rgba(192,255,56,${0.08 + 0.72 * frac * frac})`;
      ctx.lineWidth = 1.2 + 3.2 * frac;
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.moveTo(px0, py0);
      ctx.lineTo(px1, py1);
      ctx.stroke();
    }
    if (u >= 0.96) {
      const ringAge = clamp((t - 1.4) / 0.8, 0, 1);
      ctx.strokeStyle = `rgba(56,189,248,${(1 - ringAge) * 0.85})`;
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.ellipse(ex, ey, 8 + ringAge * 26, 3 + ringAge * 9, 0, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.restore();
  }

  // =========================================================================
  // 2. FAITHFUL REAL-FOOTAGE AUGMENTED REALITY MATCH STAGE (#ar-demo)
  // =========================================================================
  const arVideo = document.getElementById("arSrcVideo");
  const arCanvas = document.getElementById("arCanvas");
  const arViewport = document.getElementById("arViewport");
  const arScrub = document.getElementById("arScrub");
  const arTime = document.getElementById("arTime");
  const arPlayBtn = document.getElementById("arPlayBtn");
  const clipButtons = [...document.querySelectorAll("[data-ar-clip]")];
  const modeButtons = [...document.querySelectorAll("[data-ar-mode]")];
  const switchEls = [...document.querySelectorAll("[data-ar-layer]")];

  let clips = [];
  let clip = null;
  let H_mat = null;
  let arMode = "broadcast"; // "broadcast" (16:9) | "vertical" (9:16 Reels preview)
  let posterImg = null;
  const frameCache = document.createElement("canvas");
  let frameCacheValid = false;
  const layers = {
    grid: true,
    comet: true,
    speed: true,
    players: true,
    court2d: true,
    scoreboard: true,
    slowmo: false,
  };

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
      ? (1 - u) * (leg.kind0 === "far_serve" ? 2.4 : 1.05) + Math.sin(Math.PI * u) * 1.45
      : Math.sin(Math.PI * u) * 1.15;
    return { x, y, z };
  }

  function scoreForTime(c, t) {
    const base = c.baseScore || { gY: 0, gO: 0, pY: 0, pO: 0 };
    let pY = base.pY, pO = base.pO, gY = base.gY, gO = base.gO;
    let curPt = null;
    for (const ap of (c.autoPoints || [])) {
      if (t >= ap.start && t <= ap.end) curPt = ap;
      if (t >= ap.t1 && ap.auto_winner !== "fault") {
        if (ap.auto_winner === "you") pY++;
        else if (ap.auto_winner === "opponent") pO++;
      }
    }
    const lbl = (a, b) => {
      const n = ["0", "15", "30", "40"];
      if (a >= 3 && b >= 3) return a === b ? ["40", "40"] : a > b ? ["AD", "40"] : ["40", "AD"];
      return [n[Math.min(3, a)], n[Math.min(3, b)]];
    };
    const [lY, lO] = lbl(pY, pO);
    return { gY, gO, lY, lO, curPt };
  }

  function drawArCourtMesh(ctx, vx, vy, vw, vh) {
    if (!H_mat) return;
    const seg = (x1, y1, x2, y2, lw, col) => {
      const a = projNorm(x1, y1), b = projNorm(x2, y2);
      if (!a || !b) return;
      ctx.strokeStyle = col;
      ctx.lineWidth = lw;
      ctx.beginPath();
      ctx.moveTo(vx + a[0] * vw, vy + a[1] * vh);
      ctx.lineTo(vx + b[0] * vw, vy + b[1] * vh);
      ctx.stroke();
    };
    ctx.save();
    // Subtle translucent AR singles court floor tint
    const p1 = projNorm(-4.115, 0), p2 = projNorm(4.115, 0), p3 = projNorm(4.115, 23.77), p4 = projNorm(-4.115, 23.77);
    if (p1 && p2 && p3 && p4) {
      ctx.fillStyle = "rgba(56, 189, 248, 0.06)";
      ctx.beginPath();
      ctx.moveTo(vx + p1[0] * vw, vy + p1[1] * vh);
      ctx.lineTo(vx + p2[0] * vw, vy + p2[1] * vh);
      ctx.lineTo(vx + p3[0] * vw, vy + p3[1] * vh);
      ctx.lineTo(vx + p4[0] * vw, vy + p4[1] * vh);
      ctx.closePath();
      ctx.fill();
    }
    const lineCol = "rgba(192, 255, 56, 0.52)";
    const subCol = "rgba(56, 189, 248, 0.42)";
    seg(-5.485, 0, 5.485, 0, 1.5, lineCol);
    seg(-5.485, 23.77, 5.485, 23.77, 1.2, lineCol);
    seg(-5.485, 0, -5.485, 23.77, 1.2, subCol);
    seg(5.485, 0, 5.485, 23.77, 1.2, subCol);
    seg(-4.115, 0, -4.115, 23.77, 1.4, lineCol);
    seg(4.115, 0, 4.115, 23.77, 1.4, lineCol);
    seg(-4.115, 5.485, 4.115, 5.485, 1.2, subCol);
    seg(-4.115, 18.285, 4.115, 18.285, 1.2, subCol);
    seg(0, 5.485, 0, 18.285, 1.2, subCol);

    // 4 glowing calibration corner brackets
    const cornerR = Math.max(2.6, 4.5 * clamp(vw / 960, 0.55, 1.1));
    [[-5.485, 0], [5.485, 0], [5.485, 23.77], [-5.485, 23.77]].forEach(([cx, cy]) => {
      const pt = projNorm(cx, cy);
      if (!pt) return;
      const x = vx + pt[0] * vw, y = vy + pt[1] * vh;
      ctx.strokeStyle = "#c0ff38";
      ctx.lineWidth = Math.max(1.4, 2 * clamp(vw / 960, 0.65, 1.0));
      ctx.beginPath();
      ctx.arc(x, y, cornerR, 0, Math.PI * 2);
      ctx.stroke();
    });
    ctx.restore();
  }

  function drawArPlayerRings(ctx, vx, vy, vw, vh, players) {
    if (!H_mat) return;
    const drawOne = (p, color, label) => {
      if (!p) return;
      const uv = projNorm(p.x, p.y, 0);
      if (!uv) return;
      const rawX = vx + uv[0] * vw;
      const rawY = vy + uv[1] * vh;
      const offCam = p.inf || rawX < vx + 12 || rawX > vx + vw - 12 || rawY > vy + vh - 8;
      const rx = clamp(rawX, vx + 26, vx + vw - 26);
      const ry = clamp(rawY, vy + 24, vy + vh - 22);
      const rW = (p.y < 11.8 ? 22 : 11) * (vw / 960);
      const rH = rW * 0.34;
      ctx.save();
      if (offCam) ctx.setLineDash([4, 3]);
      ctx.strokeStyle = color;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.ellipse(rx, ry, rW, rH, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
      if (offCam) {
        const bfs = Math.max(9.5, Math.round(vw * 0.013));
        ctx.font = `600 ${bfs}px "Geist", system-ui, sans-serif`;
        const txt = `${label} · inferred`;
        const tw = ctx.measureText(txt).width;
        const bw = tw + 16, bh = 20;
        const bx = clamp(rx, vx + bw * 0.5 + 8, vx + vw - bw * 0.5 - 8);
        const by = clamp(ry - 26, vy + 8, vy + vh - bh - 6);
        roundRect(ctx, bx - bw * 0.5, by, bw, bh, 999);
        ctx.fillStyle = "rgba(6, 9, 15, 0.86)";
        ctx.fill();
        ctx.strokeStyle = color;
        ctx.lineWidth = 1.2;
        ctx.stroke();
        ctx.fillStyle = color;
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText(txt, bx, by + bh * 0.5 + 0.5);
      }
      ctx.restore();
    };
    drawOne(players.near, "#c0ff38", clip.players[0]);
    drawOne(players.far, "#fb7185", clip.players[1]);
  }

  function drawArBallComet(ctx, vx, vy, vw, vh, t) {
    const ballPx = clip.ballPx || [];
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
          if (t - p[0] > 0.44) break;
          if (p[3] !== tid && trail.length > 0 && t - p[0] > 0.16) break;
          trail.push(p);
        }
        trail.reverse();
        if (trail.length >= 2) {
          drewPixel = true;
          for (let i = 1; i < trail.length; i++) {
            const a = trail[i - 1], b = trail[i];
            if (Math.hypot((b[1] - a[1]) * vw, (b[2] - a[2]) * vh) > vw * 0.16) continue;
            const frac = i / (trail.length - 1);
            ctx.strokeStyle = `rgba(192,255,56,${0.12 + 0.86 * frac * frac})`;
            ctx.lineWidth = Math.max(1.6, (1.6 + 6.0 * frac) * (vw / 800));
            ctx.lineCap = "round";
            ctx.beginPath();
            ctx.moveTo(vx + a[1] * vw, vy + a[2] * vh);
            ctx.lineTo(vx + b[1] * vw, vy + b[2] * vh);
            ctx.stroke();
          }
          const head = trail[trail.length - 1];
          ctx.fillStyle = "#ecff70";
          ctx.shadowColor = "#c0ff38";
          ctx.shadowBlur = 14;
          ctx.beginPath();
          ctx.arc(vx + head[1] * vw, vy + head[2] * vh, Math.max(3.2, 4.8 * (vw / 800)), 0, Math.PI * 2);
          ctx.fill();
          ctx.shadowBlur = 0;
        }
      }
    }
    // Exact 3D homography-projected flight arc fallback (for clips without cached raw pixels, e.g., Jodar)
    const legs = clip.ballLegs || [];
    if (!drewPixel && H_mat) {
      const curLeg = legs.find((l) => t >= l.t0 && t <= l.t1);
      if (curLeg) {
        const pts = [];
        for (let k = 18; k >= 0; k--) {
          const tk = t - (k / 18) * 0.38;
          if (tk < curLeg.t0) continue;
          const b3 = legBallAt(curLeg, tk);
          const uv = projNorm(b3.x, b3.y, b3.z);
          if (uv) pts.push({ u: uv[0], v: uv[1], frac: 1 - k / 18 });
        }
        const rgb = curLeg.dir === "out" ? "192,255,56" : "56,189,248";
        for (let i = 1; i < pts.length; i++) {
          const a = pts[i - 1], b = pts[i];
          ctx.strokeStyle = `rgba(${rgb},${0.1 + 0.86 * b.frac * b.frac})`;
          ctx.lineWidth = Math.max(1.6, (1.6 + 5.8 * b.frac) * (vw / 800));
          ctx.lineCap = "round";
          ctx.beginPath();
          ctx.moveTo(vx + a.u * vw, vy + a.v * vh);
          ctx.lineTo(vx + b.u * vw, vy + b.v * vh);
          ctx.stroke();
        }
        if (pts.length) {
          const hd = pts[pts.length - 1];
          ctx.fillStyle = curLeg.dir === "out" ? "#ecff70" : "#7dd3fc";
          ctx.shadowColor = curLeg.dir === "out" ? "#c0ff38" : "#38bdf8";
          ctx.shadowBlur = 14;
          ctx.beginPath();
          ctx.arc(vx + hd.u * vw, vy + hd.v * vh, Math.max(3.2, 4.8 * (vw / 800)), 0, Math.PI * 2);
          ctx.fill();
          ctx.shadowBlur = 0;
        }
      }
    }

    // Ground-projected 3D bounce impact shockwave rings + IN/OUT check
    if (H_mat) {
      for (const ev of (clip.rallyEvents || [])) {
        if (ev.kind !== "far_bounce" && ev.kind !== "near_bounce") continue;
        const age = t - ev.t;
        if (age < 0 || age > 0.72) continue;
        const uv = projNorm(ev.x, ev.y, 0.02);
        if (!uv) continue;
        const bx = vx + uv[0] * vw, by = vy + uv[1] * vh;
        const f = age / 0.72;
        const isIn = Math.abs(ev.x) <= 4.30 && ev.y >= -0.18 && ev.y <= 23.95;
        const col = isIn ? (ev.kind === "far_bounce" ? "192,255,56" : "56,189,248") : "251,113,133";
        ctx.strokeStyle = `rgba(${col},${1 - f})`;
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.ellipse(bx, by, (6 + f * 24) * (vw / 800), (2.4 + f * 9) * (vw / 800), 0, 0, Math.PI * 2);
        ctx.stroke();
      }
    }
  }

  function drawArSpeedCallout(ctx, vx, vy, vw, vh, t, score) {
    let active = null;
    for (const r of (clip.reps || [])) {
      if (typeof r.speed_mph === "number" && t >= r.hit && t <= r.hit + 1.55) {
        active = { mph: Math.round(r.speed_mph), label: (r.stroke || "Shot"), age: t - r.hit, x: r.court_x, y: r.court_y, by: "you" };
        break;
      }
    }
    if (!active && score.curPt && score.curPt.opp_serve_mph && t >= score.curPt.t0 && t <= score.curPt.t0 + 1.55) {
      active = { mph: score.curPt.opp_serve_mph, label: "Serve", age: t - score.curPt.t0, x: 0, y: 23.7, by: "opp" };
    }
    if (!active) return;
    const a = active.age;
    const alpha = a < 0.14 ? a / 0.14 : a > 1.2 ? (1.55 - a) / 0.35 : 1;
    const name = active.label.charAt(0).toUpperCase() + active.label.slice(1);
    const txt = `${active.mph} mph ${name}`;
    const fs = Math.max(12, Math.round(vw * 0.021));
    ctx.save();
    ctx.globalAlpha = clamp(alpha, 0, 1);
    ctx.font = `700 ${fs}px "Geist", system-ui, sans-serif`;
    const tw = ctx.measureText(txt).width;
    const pw = tw + 22, ph = fs + 14;
    let px = vx + vw * 0.5, py = vy + vh * (active.by === "you" ? 0.65 : 0.28);
    if (H_mat && active.x != null && active.y != null) {
      const uv = projNorm(active.x, active.y, 2.2);
      if (uv) {
        px = clamp(vx + uv[0] * vw, vx + pw * 0.58, vx + vw - pw * 0.58);
        py = clamp(vy + uv[1] * vh - 16, vy + ph, vy + vh - ph * 1.4);
      }
    }
    roundRect(ctx, px - pw / 2, py - ph / 2, pw, ph, 999);
    ctx.fillStyle = "rgba(6, 9, 15, 0.88)";
    ctx.fill();
    ctx.strokeStyle = active.by === "you" ? "#c0ff38" : "#38bdf8";
    ctx.lineWidth = 1.6;
    ctx.stroke();
    ctx.fillStyle = active.by === "you" ? "#d9ff7a" : "#7dd3fc";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(txt, px, py + 0.5);
    ctx.restore();
  }

  function drawScorebug(ctx, x, y, sc, score) {
    const w = 212 * sc, h = 56 * sc;
    ctx.save();
    roundRect(ctx, x, y, w, h, 10 * sc);
    ctx.fillStyle = "rgba(6, 9, 15, 0.86)";
    ctx.fill();
    ctx.strokeStyle = "rgba(255, 255, 255, 0.16)";
    ctx.lineWidth = 1;
    ctx.stroke();

    ctx.fillStyle = "rgba(192, 255, 56, 0.14)";
    roundRect(ctx, x, y, w, 16 * sc, 10 * sc);
    ctx.fill();
    ctx.font = `700 ${Math.round(9 * sc)}px "Geist", system-ui, sans-serif`;
    ctx.fillStyle = "#c0ff38";
    ctx.textAlign = "left";
    ctx.textBaseline = "middle";
    ctx.fillText("Kinema Match Vision", x + 10 * sc, y + 8.5 * sc);
    ctx.fillStyle = "rgba(242, 245, 249, 0.72)";
    ctx.textAlign = "right";
    ctx.fillText(score.curPt ? `${score.curPt.shots} shots` : "Set 1", x + w - 10 * sc, y + 8.5 * sc);

    const rowH = (h - 17 * sc) / 2;
    const srv = score.curPt?.server;
    const rows = [
      { name: clip.players[0], g: score.gY, p: score.lY, serve: srv === "you", accent: "#c0ff38" },
      { name: clip.players[1], g: score.gO, p: score.lO, serve: srv === "opponent", accent: "#ffffff" },
    ];
    rows.forEach((r, idx) => {
      const ry = y + 17 * sc + idx * rowH + rowH * 0.5;
      if (r.serve) {
        ctx.fillStyle = "#c0ff38";
        ctx.beginPath();
        ctx.arc(x + 10 * sc, ry, 2.5 * sc, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.font = `700 ${Math.round(10.5 * sc)}px "Geist", system-ui, sans-serif`;
      ctx.fillStyle = "#f2f5f9";
      ctx.textAlign = "left";
      ctx.fillText(r.name, x + 17 * sc, ry);
      ctx.fillStyle = "#9aa7b8";
      ctx.textAlign = "right";
      ctx.fillText(String(r.g), x + w - 36 * sc, ry);
      ctx.fillStyle = r.accent;
      ctx.fillText(r.p, x + w - 10 * sc, ry);
    });
    ctx.restore();
  }

  function drawMiniCourt2D(ctx, x, y, w, h, t, alpha = 0.90) {
    ctx.save();
    ctx.globalAlpha = alpha;
    roundRect(ctx, x, y, w, h, 10);
    ctx.fillStyle = "#0e241b";
    ctx.fill();
    ctx.strokeStyle = "rgba(255, 255, 255, 0.2)";
    ctx.lineWidth = 1.2;
    ctx.stroke();

    const padX = w * 0.14, padY = h * 0.12;
    const cw = w - padX * 2, ch = h - padY * 2;
    const mx = (xm) => x + padX + ((clamp(xm, -6.4, 6.4) + 5.485) / 10.97) * cw;
    const my = (ym) => y + padY + ((23.77 - clamp(ym, -3.5, 27.5)) / 23.77) * ch;

    ctx.fillStyle = "#1c4a82";
    ctx.fillRect(x + padX, y + padY, cw, ch);
    ctx.strokeStyle = "rgba(240, 246, 255, 0.88)";
    ctx.lineWidth = 1;
    ctx.strokeRect(x + padX, y + padY, cw, ch);

    const sl = mx(-4.115), sr = mx(4.115), mid = mx(0);
    const ny1 = my(5.485), ny2 = my(18.285), netY = my(11.885);
    ctx.beginPath();
    ctx.moveTo(sl, y + padY); ctx.lineTo(sl, y + padY + ch);
    ctx.moveTo(sr, y + padY); ctx.lineTo(sr, y + padY + ch);
    ctx.moveTo(sl, ny1); ctx.lineTo(sr, ny1);
    ctx.moveTo(sl, ny2); ctx.lineTo(sr, ny2);
    ctx.moveTo(mid, ny1); ctx.lineTo(mid, ny2);
    ctx.stroke();
    ctx.setLineDash([3, 2]);
    ctx.strokeStyle = "#93c5fd";
    ctx.beginPath(); ctx.moveTo(x + padX - 4, netY); ctx.lineTo(x + padX + cw + 4, netY); ctx.stroke();
    ctx.setLineDash([]);

    const samples = clip.samples || [];
    const legs = clip.ballLegs || [];

    // 2.5s live player trails
    const drawTrail = (xk, yk, rgb) => {
      let prev = null;
      for (const s of samples) {
        if (s.t > t) break;
        if (t - s.t > 2.5 || s[xk] == null) { prev = null; continue; }
        if (prev && s.t - prev.t <= 1.25) {
          const frac = clamp(1 - (t - s.t) / 2.5, 0, 1);
          ctx.strokeStyle = `rgba(${rgb},${0.12 + 0.62 * frac})`;
          ctx.lineWidth = 1.5;
          ctx.beginPath();
          ctx.moveTo(mx(prev[xk]), my(prev[yk]));
          ctx.lineTo(mx(s[xk]), my(s[yk]));
          ctx.stroke();
        }
        prev = s;
      }
    };
    drawTrail("nx", "ny", "192,255,56");
    drawTrail("fx", "fy", "251,113,133");

    // Live extending two-way ball trajectories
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
          ? (isCur ? "#c0ff38" : "rgba(192,255,56,0.36)")
          : (isCur ? "#38bdf8" : "rgba(56,189,248,0.36)");
        ctx.lineWidth = isCur ? 2.2 : 1.2;
        if (l.phase === "rebound") ctx.setLineDash([3, 2]);
        ctx.beginPath(); ctx.moveTo(mx(l.x0), my(l.y0)); ctx.lineTo(mx(b.x), my(b.y)); ctx.stroke();
        ctx.setLineDash([]);
        if (l.phase === "flight" && t >= l.t1) {
          ctx.fillStyle = l.dir === "out" ? "#facc15" : "#38bdf8";
          ctx.beginPath(); ctx.arc(mx(l.x1), my(l.y1), 2.7, 0, Math.PI * 2); ctx.fill();
        }
        if (isCur) {
          ctx.fillStyle = "#ecff70";
          ctx.beginPath(); ctx.arc(mx(b.x), my(b.y), 3.3, 0, Math.PI * 2); ctx.fill();
        }
      }
    }

    const { near, far } = getPlayersAt(samples, t);
    if (near) {
      ctx.fillStyle = "#c0ff38"; ctx.strokeStyle = near.inf ? "#ffffff" : "#0a1204"; ctx.lineWidth = 1.5;
      if (near.inf) ctx.setLineDash([2, 2]);
      ctx.beginPath(); ctx.arc(mx(near.x), my(near.y), 4.4, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.setLineDash([]);
    }
    if (far) {
      ctx.fillStyle = "#fb7185"; ctx.strokeStyle = "#0a1204"; ctx.lineWidth = 1.3;
      ctx.beginPath(); ctx.arc(mx(far.x), my(far.y), 4.0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    }
    ctx.restore();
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

  function drawArStage() {
    if (!arCanvas || !clip) return;
    const rect = arCanvas.getBoundingClientRect();
    if (rect.width < 20 || rect.height < 20) return;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const tw = Math.round(rect.width * dpr), th = Math.round(rect.height * dpr);
    if (arCanvas.width !== tw || arCanvas.height !== th) { arCanvas.width = tw; arCanvas.height = th; }
    const ctx = arCanvas.getContext("2d");
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const W = rect.width, H = rect.height;
    const t = arVideo.currentTime || 0;
    const dur = arVideo.duration || clip.duration || 12;
    if (arScrub && !arScrub.matches(":active")) {
      arScrub.max = dur.toFixed(2);
      arScrub.value = t.toFixed(2);
    }
    if (arTime) {
      arTime.textContent = `0:${t < 10 ? "0" : ""}${t.toFixed(1)} / 0:${dur < 10 ? "0" : ""}${dur.toFixed(1)}`;
    }

    ctx.fillStyle = "#04070b";
    ctx.fillRect(0, 0, W, H);
    const score = scoreForTime(clip, t);
    const players = getPlayersAt(clip.samples, t);
    const srcW = arVideo.videoWidth || (posterImg && posterImg.naturalWidth) || 1280;
    const srcH = arVideo.videoHeight || (posterImg && posterImg.naturalHeight) || 720;
    const va = srcW / Math.max(1, srcH);

    if (arMode === "vertical") {
      // 9:16 Reels / Shorts Split Preview centered inside the 16:9 stage
      const phH = H - 24;
      const phW = Math.min(W - 24, phH * (9 / 16));
      const px = (W - phW) * 0.5, py = (H - phH) * 0.5;
      ctx.save();
      roundRect(ctx, px, py, phW, phH, 22);
      ctx.clip();
      ctx.fillStyle = "#070c12";
      ctx.fillRect(px, py, phW, phH);

      const vidH = phH * 0.55;
      let vw = phW, vh = phW / va;
      let vx = px, vy = py + (vidH - vh) * 0.5;
      if (vh > vidH) { vh = vidH; vw = vh * va; vx = px + (phW - vw) * 0.5; vy = py; }
      if (drawVideoSource(ctx, vx, vy, vw, vh)) {
        if (layers.grid) drawArCourtMesh(ctx, vx, vy, vw, vh);
        if (layers.players) drawArPlayerRings(ctx, vx, vy, vw, vh, players);
        if (layers.comet) drawArBallComet(ctx, vx, vy, vw, vh, t);
        if (layers.speed) drawArSpeedCallout(ctx, vx, vy, vw, vh, t, score);
      }

      // Dedicated middle 30% Broadcast HUD Dock
      const dockY = py + vidH, dockH = phH * 0.31;
      ctx.fillStyle = "#0b1420";
      ctx.fillRect(px, dockY, phW, dockH);
      ctx.strokeStyle = "rgba(192,255,56,0.28)";
      ctx.beginPath(); ctx.moveTo(px, dockY); ctx.lineTo(px + phW, dockY); ctx.stroke();

      const pad = 10;
      const cw = layers.court2d ? phW * 0.36 : 0;
      if (layers.court2d) drawMiniCourt2D(ctx, px + pad, dockY + pad, cw, dockH - pad * 2, t, 1.0);
      const rx = px + pad + (layers.court2d ? cw + 8 : 0);
      const rw = phW - (rx - px) - pad;
      if (layers.scoreboard) drawScorebug(ctx, rx, dockY + pad, clamp(rw / 212, 0.62, 0.95), score);

      // Bottom 14% IG / TikTok safe zone
      const safeY = dockY + dockH;
      ctx.fillStyle = "#060a0f";
      ctx.fillRect(px, safeY, phW, phH - (safeY - py));
      ctx.fillStyle = "rgba(242,245,249,0.55)";
      ctx.font = '600 10px "Geist", system-ui, sans-serif';
      ctx.textAlign = "left";
      ctx.fillText("9:16 Reels / TikTok safe zone", px + 12, safeY + 20);
      ctx.restore();

      roundRect(ctx, px, py, phW, phH, 22);
      ctx.strokeStyle = "rgba(255,255,255,0.22)";
      ctx.lineWidth = 2;
      ctx.stroke();
      return;
    }

    // Standard 16:9 Real-Footage AR Broadcast View
    let vx = 0, vy = 0, vw = W, vh = H;
    const ca = W / H;
    if (va > ca) { vh = W / va; vy = (H - vh) * 0.5; }
    else { vw = H * va; vx = (W - vw) * 0.5; }
    drawVideoSource(ctx, vx, vy, vw, vh);

    if (layers.grid) drawArCourtMesh(ctx, vx, vy, vw, vh);
    if (layers.players) drawArPlayerRings(ctx, vx, vy, vw, vh, players);
    if (layers.comet) drawArBallComet(ctx, vx, vy, vw, vh, t);
    if (layers.speed) drawArSpeedCallout(ctx, vx, vy, vw, vh, t, score);

    // Subtle 2.5D HUD depth float with fine pointer
    const hudDx = finePointer && !reduced ? curPtrX * 5 : 0;
    const hudDy = finePointer && !reduced ? curPtrY * 3 : 0;
    const compact = vw < 540;
    const sc = clamp(vw / 780, compact ? 0.54 : 0.68, 1.12);
    const inset = compact ? 10 : 16;
    if (layers.scoreboard) drawScorebug(ctx, vx + inset + hudDx, vy + inset + hudDy, sc, score);
    if (layers.court2d) {
      const cw = vw * (compact ? 0.16 : 0.175), ch = vh * (compact ? 0.39 : 0.42);
      drawMiniCourt2D(ctx, vx + vw - cw - inset - hudDx, vy + vh - ch - inset - hudDy, cw, ch, t, 0.90);
    }
  }

  function loadClip(id, autoplay = true) {
    const next = clips.find((c) => c.id === id) || clips[0];
    if (!next) return;
    clip = next;
    H_mat = solveHomography(clip.corners);
    frameCacheValid = false;
    posterImg = new Image();
    if (clip.poster) posterImg.src = clip.poster;
    clipButtons.forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.arClip === clip.id)));
    arVideo.src = clip.video;
    arVideo.playbackRate = layers.slowmo ? 0.5 : 1.0;
    arVideo.load();
    if (autoplay && !reduced) {
      arVideo.play().then(() => { if (arPlayBtn) arPlayBtn.textContent = "Pause"; }).catch(() => {});
    } else if (arPlayBtn) {
      arPlayBtn.textContent = "Play";
    }
  }

  clipButtons.forEach((b) => b.addEventListener("click", () => loadClip(b.dataset.arClip, true)));
  modeButtons.forEach((b) => b.addEventListener("click", () => {
    arMode = b.dataset.arMode;
    modeButtons.forEach((x) => x.setAttribute("aria-pressed", String(x.dataset.arMode === arMode)));
    if (arViewport) arViewport.classList.toggle("mode-vertical", arMode === "vertical");
  }));
  switchEls.forEach((el) => {
    el.addEventListener("change", () => {
      const k = el.dataset.arLayer;
      layers[k] = el.checked;
      if (k === "slowmo") arVideo.playbackRate = layers.slowmo ? 0.5 : 1.0;
    });
  });

  const togglePlay = () => {
    if (arVideo.paused) {
      arVideo.play().then(() => { if (arPlayBtn) arPlayBtn.textContent = "Pause"; }).catch(() => {});
    } else {
      arVideo.pause();
      if (arPlayBtn) arPlayBtn.textContent = "Play";
    }
  };
  if (arPlayBtn) arPlayBtn.addEventListener("click", togglePlay);
  if (arViewport) arViewport.addEventListener("click", togglePlay);
  if (arScrub) arScrub.addEventListener("input", () => { arVideo.currentTime = parseFloat(arScrub.value); });

  // Auto-play real footage muted when scrolled into view, pause when scrolled away
  const arSection = document.getElementById("ar-demo");
  if (arSection && !reduced) {
    new IntersectionObserver(([e]) => {
      if (!clip) return;
      if (e.isIntersecting) {
        arVideo.play().then(() => { if (arPlayBtn) arPlayBtn.textContent = "Pause"; }).catch(() => {});
      } else {
        arVideo.pause();
        if (arPlayBtn) arPlayBtn.textContent = "Play";
      }
    }, { threshold: 0.25 }).observe(arSection);
  }

  fetch("assets/video/ar-telemetry.json")
    .then((r) => r.json())
    .then((data) => {
      clips = data;
      loadClip(clips[0]?.id, false);
    })
    .catch(() => {});

  // Unified 60fps loop
  function frame(now) {
    curPtrX += (ptrX - curPtrX) * 0.08;
    curPtrY += (ptrY - curPtrY) * 0.08;
    updateScrollChoreography();
    drawCoverArOverlay(now);
    drawArStage();
    requestAnimationFrame(frame);
  }
  updateScrollChoreography();
  requestAnimationFrame(frame);
})();
